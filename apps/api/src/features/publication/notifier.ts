/**
 * Lets the Beam team know when a call is scheduled, rescheduled or canceled. With SCHEDULING_WEBHOOK_URL, a
 * JSON POST (the "text" field is the Slack and Teams format); without it, only the API log.
 */
import type { Draft, Meeting } from '@beam/contracts';
import type { Logger } from '../../shared/logger.ts';
import { describeSlot } from '../scheduling/format.ts';

export type MeetingEventType = 'scheduled' | 'rescheduled' | 'republished' | 'canceled';

export interface MeetingEvent {
  type: MeetingEventType;
  draft: Draft;
  /** The scheduled call; on "canceled", the one that was canceled. */
  meeting: Meeting;
  /** On "rescheduled", the previous slot. */
  previous: Meeting | null;
  /** Only with PUBLIC_URL. */
  links: { studio: string; published: string } | null;
}

export interface MeetingNotifier {
  send(event: MeetingEvent): Promise<void>;
}

export function notificationText(event: MeetingEvent): string {
  const { draft, meeting, previous } = event;
  const title = `"${draft.name}"${draft.client ? ` (${draft.client})` : ''}`;
  const when = describeSlot(meeting.start, meeting.timeZone);
  const contact = `${meeting.contact.name} <${meeting.contact.email}>${meeting.contact.phone ? `, ${meeting.contact.phone}` : ''}`;
  const head = {
    scheduled: `Call scheduled: ${title}, ${when}. Contact: ${contact}.`,
    rescheduled: `Call rescheduled: ${title}, from ${previous ? describeSlot(previous.start, previous.timeZone) : '?'} to ${when}. Contact: ${contact}.`,
    republished: `Publication updated: ${title}. The call is still ${when}.`,
    canceled: `Call canceled: ${title}, which was ${when}. Contact: ${contact}.`,
  }[event.type];
  const lines = [head];
  if (meeting.notes && event.type !== 'canceled') lines.push(`Agenda: ${meeting.notes}`);
  if (event.links) lines.push(`Publication: ${event.links.published}`, `Studio: ${event.links.studio}`);
  return lines.join('\n');
}

export class WebhookNotifier implements MeetingNotifier {
  private readonly url: string;

  constructor(url: string) {
    this.url = url;
  }

  async send(event: MeetingEvent): Promise<void> {
    const response = await fetch(this.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: notificationText(event),
        event: event.type,
        draft: { id: event.draft.id, name: event.draft.name, client: event.draft.client },
        meeting: event.meeting,
        previous: event.previous,
        links: event.links,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`The scheduling webhook responded ${response.status}.`);
  }
}

export class LogNotifier implements MeetingNotifier {
  private readonly logger: Logger;

  constructor(logger: Logger) {
    this.logger = logger;
  }

  async send(event: MeetingEvent): Promise<void> {
    this.logger.info(`[agenda] ${notificationText(event).replace(/\n/g, ' | ')}`);
  }
}
