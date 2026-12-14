/**
 * Publish the draft to Beam and schedule the call with the team. Publishing freezes the current preview
 * version and the scope (BRIEF.md): the client can keep talking to the agent, and Beam sees what was
 * delivered. Publishing again replaces the delivered version and can reschedule the call.
 */
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Brief, Meeting, MeetingContact, PublishedDraft, SchedulingSlots } from '@beam/contracts';
import type { Settings } from '../../config/env.ts';
import { ConflictError, NotFoundError, UnprocessableError } from '../../shared/errors.ts';
import { Mutex } from '../../shared/json-file.ts';
import type { Logger } from '../../shared/logger.ts';
import type { DraftStudio } from '../drafts/drafts.service.ts';
import type { DraftStore } from '../drafts/drafts.store.ts';
import { toDraft, type DraftRecord } from '../drafts/drafts.types.ts';
import { readBrief } from '../drafts/workspace.ts';
import type { PreviewStore } from '../preview/preview.store.ts';
import { freeSlots, slotEnd, slotStatus, type Busy } from '../scheduling/agenda.ts';
import { describeSlot } from '../scheduling/format.ts';
import { inviteCalendar } from './ics.ts';
import type { MeetingEvent, MeetingEventType, MeetingNotifier } from './notifier.ts';

export interface PublicationDeps {
  settings: Settings;
  store: DraftStore;
  previews: PreviewStore;
  studio: DraftStudio;
  notifier: MeetingNotifier;
  logger: Logger;
  clock: () => Date;
}

export interface PublishInput {
  slot: Date;
  contact: MeetingContact;
  notes: string | null;
}

export class Publications {
  private readonly deps: PublicationDeps;
  /** One booking at a time: two people never get the same slot. */
  private readonly bookings = new Mutex();

  constructor(deps: PublicationDeps) {
    this.deps = deps;
  }

  /**
   * Free slots. With `draftId`, the call that draft already has counts as free and shows up in the list
   * (even within the minimum notice), so the client can keep the slot when publishing again.
   */
  slots(draftId?: string): SchedulingSlots {
    const { scheduling } = this.deps.settings;
    const now = this.deps.clock();
    const slots = freeSlots(scheduling, now, this.busy(draftId)).map((slot) => slot.toISOString());
    const own = draftId ? this.upcoming(this.deps.store.get(draftId)?.meeting ?? null, now) : null;
    if (own && !slots.includes(own.start)) slots.push(own.start);
    return { timeZone: scheduling.timeZone, durationMinutes: scheduling.slotMinutes, slots: slots.sort() };
  }

  async publish(id: string, input: PublishInput): Promise<DraftRecord> {
    const { store, previews, settings } = this.deps;
    return this.deps.studio.exclusive(id, async (draft) => {
      const version = draft.previewVersion;
      if (!version) throw new ConflictError('There are no screens to publish yet. Talk to the agent first.');
      if (!previews.exists(id, version)) {
        throw new ConflictError('The current preview is no longer available. Use "Rebuild the preview" and publish afterwards.');
      }
      const brief = await readBrief(draft.workspace);

      const { record, type, previous } = await this.bookings.run(async () => {
        const now = this.deps.clock();
        const start = input.slot.toISOString();
        // Read again inside the queue: a cancellation may have arrived in between.
        const previous = this.upcoming(store.get(id)?.meeting ?? null, now);
        const keeping = previous?.start === start;
        // Keeping the slot of the existing call skips the minimum notice.
        if (!keeping) {
          const status = slotStatus(settings.scheduling, now, input.slot, this.busy(id));
          if (status === 'outside') {
            throw new UnprocessableError('That slot is not on the Beam schedule. Pick one of the free slots.');
          }
          if (status === 'taken') throw new ConflictError('That slot was just booked. Pick another one.');
        }
        const meeting: Meeting = {
          start,
          end: keeping ? previous.end : slotEnd(settings.scheduling, input.slot).toISOString(),
          timeZone: keeping ? previous.timeZone : settings.scheduling.timeZone,
          contact: input.contact,
          notes: input.notes,
          joinUrl: settings.scheduling.meetingUrl,
          scheduledAt: keeping ? previous.scheduledAt : now.toISOString(),
        };
        const record = await store.update(id, { publication: { version, publishedAt: now.toISOString() }, meeting });
        const type: MeetingEventType = !previous ? 'scheduled' : keeping ? 'republished' : 'rescheduled';
        return { record, type, previous };
      });

      await this.saveBrief(id, brief.content);
      // The previously delivered version, if it is not the current one, stops being served.
      await previews.prune(id, [version]);
      const when = describeSlot(record.meeting!.start, record.meeting!.timeZone);
      await store.addMessage(
        id,
        'activity',
        {
          scheduled: `Published to Beam. Call scheduled for ${when}.`,
          rescheduled: `Published to Beam. Call rescheduled to ${when}.`,
          republished: `Publication updated. The call is still ${when}.`,
        }[type as Exclude<MeetingEventType, 'canceled'>],
      );
      this.notify(type, record, record.meeting!, type === 'rescheduled' ? previous : null);
      return record;
    });
  }

  /** Cancels the call. The publication stays: Beam still sees what was delivered. */
  async cancelMeeting(id: string): Promise<DraftRecord> {
    this.require(id);
    return this.bookings.run(async () => {
      const current = this.require(id);
      const meeting = current.meeting;
      if (!meeting) return current;
      const record = await this.deps.store.update(id, { meeting: null });
      if (this.upcoming(meeting, this.deps.clock())) {
        await this.deps.store.addMessage(id, 'activity', `Call with Beam canceled. It was ${describeSlot(meeting.start, meeting.timeZone)}.`);
        this.notify('canceled', record, meeting, null);
      }
      return record;
    });
  }

  async published(id: string): Promise<PublishedDraft> {
    const record = this.require(id);
    if (!record.publication) throw new NotFoundError('This draft has not been published yet.');
    const content = await readFile(this.briefFile(id), 'utf8').catch(() => '');
    const brief: Brief = { content, updatedAt: record.publication.publishedAt };
    return { draft: toDraft(record), brief };
  }

  /** The .ics invite for the scheduled call. */
  invite(id: string): { filename: string; content: string } {
    const record = this.require(id);
    const meeting = record.meeting;
    if (!meeting) throw new NotFoundError('There is no call scheduled for this draft.');
    const links = this.links(id);
    const description = [
      `Conversation with the Beam team about the draft "${record.name}"${record.client ? ` (${record.client})` : ''}.`,
      meeting.notes ? `Agenda: ${meeting.notes}` : null,
      links ? `Published draft: ${links.published}` : null,
      meeting.joinUrl ? `Room: ${meeting.joinUrl}` : null,
    ].filter(Boolean);
    return {
      filename: `beam-call-${record.id}.ics`,
      content: inviteCalendar({
        uid: `draft-${record.id}@beam-client-draft`,
        stamp: new Date(meeting.scheduledAt),
        start: new Date(meeting.start),
        end: new Date(meeting.end),
        summary: `Beam · ${record.name}`,
        description: description.join('\n\n'),
        location: meeting.joinUrl,
        url: links?.published ?? meeting.joinUrl,
      }),
    };
  }

  /* ---------- internal ---------- */

  /** Calls still to happen, except the one of draft `except`. */
  private busy(except?: string): Busy[] {
    const now = this.deps.clock();
    return this.deps.store
      .list()
      .filter((draft) => draft.id !== except)
      .map((draft) => this.upcoming(draft.meeting, now))
      .filter((meeting): meeting is Meeting => meeting !== null)
      .map((meeting) => ({ start: Date.parse(meeting.start), end: Date.parse(meeting.end) }));
  }

  /** The call, if it has not ended yet. A past call does not hold a slot and is never "rescheduled". */
  private upcoming(meeting: Meeting | null, now: Date): Meeting | null {
    return meeting && Date.parse(meeting.end) > now.getTime() ? meeting : null;
  }

  private notify(type: MeetingEventType, record: DraftRecord, meeting: Meeting, previous: Meeting | null): void {
    const event: MeetingEvent = { type, draft: toDraft(record), meeting, previous, links: this.links(record.id) };
    // The booking is already saved: if the notification fails, it goes to the log and the call stands.
    this.deps.notifier.send(event).catch((error: unknown) => {
      this.deps.logger.error(`Could not notify the Beam team about the call for draft ${record.id}`, error);
    });
  }

  private links(id: string): MeetingEvent['links'] {
    const base = this.deps.settings.publicUrl;
    return base ? { studio: `${base}/drafts/${id}`, published: `${base}/published/${id}` } : null;
  }

  private briefFile(id: string): string {
    return path.join(this.deps.settings.publicationsDir, id, 'BRIEF.md');
  }

  private async saveBrief(id: string, content: string): Promise<void> {
    const file = this.briefFile(id);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(`${file}.tmp`, content);
    await rename(`${file}.tmp`, file);
  }

  private require(id: string): DraftRecord {
    const draft = this.deps.store.get(id);
    if (!draft) throw new NotFoundError('Draft not found.');
    return draft;
  }
}
