import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Draft, Message, PublishedDraft, SchedulingSlots } from '@beam/contracts';
import { createApp, type ApiApp } from '../src/app.ts';
import type { Settings } from '../src/config/env.ts';
import { WebhookNotifier, type MeetingEvent, type MeetingNotifier } from '../src/features/publication/notifier.ts';
import { silentLogger } from '../src/shared/logger.ts';
import { FakeAgent, FakeVerifier, deferred, tempDir, testSettings } from './helpers.ts';

/** Keeps the notifications instead of sending them. */
class FakeNotifier implements MeetingNotifier {
  readonly events: MeetingEvent[] = [];
  async send(event: MeetingEvent): Promise<void> {
    this.events.push(event);
  }
}

// Monday, 2026-12-14, 09:00 in São Paulo. With 24 h of notice, the first slot is Tuesday 09:00.
const NOW = new Date('2026-12-14T12:00:00Z');
const TUESDAY_9 = '2026-12-15T12:00:00.000Z';
const TUESDAY_10 = '2026-12-15T13:00:00.000Z';
const TUESDAY_NOON = '2026-12-15T15:00:00.000Z';

const CONTACT = { name: 'Ana Souza', email: 'ana@channel9.example', phone: '+55 11 99999-0000' };

let dataDir: string;
let cleanup: () => Promise<void>;
let settings: Settings;
let agent: FakeAgent;
let verifier: FakeVerifier;
let notifier: FakeNotifier;
let api: ApiApp;

async function start(overrides: Record<string, string> = {}) {
  settings = testSettings(dataDir, overrides);
  api = await createApp({ settings, agent, verifier, notifier, logger: silentLogger, clock: () => NOW });
}

async function readyDraft(name = 'Studio bookings'): Promise<Draft> {
  const created = await request(api.app).post('/api/drafts').send({ name, client: 'Channel 9' }).expect(201);
  await api.studio.idle();
  return (await request(api.app).get(`/api/drafts/${created.body.id}`).expect(200)).body as Draft;
}

const publish = (id: string, slot: string, extra: Record<string, unknown> = {}) =>
  request(api.app).post(`/api/drafts/${id}/publication`).send({ slot, contact: CONTACT, ...extra });

const slots = async (query = '') => ((await request(api.app).get(`/api/scheduling/slots${query}`).expect(200)).body as SchedulingSlots).slots;

const lastMessage = async (id: string) =>
  ((await request(api.app).get(`/api/drafts/${id}/messages`).expect(200)).body as Message[]).at(-1)!;

beforeEach(async () => {
  ({ dir: dataDir, cleanup } = await tempDir());
  agent = new FakeAgent();
  verifier = new FakeVerifier();
  notifier = new FakeNotifier();
  await start();
});

afterEach(async () => {
  await api.close();
  await cleanup();
});

describe('publication and call with Beam', () => {
  it('lists the free slots of the schedule', async () => {
    const response = await request(api.app).get('/api/scheduling/slots').expect(200);
    expect(response.body).toMatchObject({ timeZone: 'America/Sao_Paulo', durationMinutes: 30 });
    expect(response.body.slots[0]).toBe(TUESDAY_9);
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('publishes the current version with the scope and schedules the call', async () => {
    const draft = await readyDraft();
    await writeFile(path.join(settings.workspacesDir, draft.id, 'BRIEF.md'), '# Scope\n\nBookings per studio.');

    const response = await publish(draft.id, TUESDAY_9, { notes: 'Approval flow' }).expect(200);
    const published = response.body as Draft;
    expect(published.publication).toEqual({ version: draft.previewVersion, publishedAt: NOW.toISOString() });
    expect(published.meeting).toEqual({
      start: TUESDAY_9,
      end: '2026-12-15T12:30:00.000Z',
      timeZone: 'America/Sao_Paulo',
      contact: CONTACT,
      notes: 'Approval flow',
      joinUrl: null,
      scheduledAt: NOW.toISOString(),
    });

    expect((await lastMessage(draft.id)).content).toBe(
      'Published to Beam. Call scheduled for Tuesday, December 15 at 9:00 AM (Brasilia Standard Time).',
    );
    expect(notifier.events.map((event) => event.type)).toEqual(['scheduled']);
    expect(notifier.events[0]!.links).toBeNull();

    // The slot leaves everyone else's schedule, but still shows up for the draft itself.
    expect(await slots()).not.toContain(TUESDAY_9);
    expect(await slots(`?draft=${draft.id}`)).toContain(TUESDAY_9);

    const snapshot = (await request(api.app).get(`/api/drafts/${draft.id}/publication`).expect(200)).body as PublishedDraft;
    expect(snapshot.brief).toEqual({ content: '# Scope\n\nBookings per studio.', updatedAt: NOW.toISOString() });
    expect(snapshot.draft.meeting?.start).toBe(TUESDAY_9);

    const page = await request(api.app).get(`/api/drafts/${draft.id}/published/`).expect(200);
    expect(page.headers['content-security-policy']).toMatch(/^sandbox allow-scripts/);
    expect(page.text).toContain(`app.js?v=${draft.previewVersion}`);
    await request(api.app).get(`/api/drafts/${draft.id}/published`).expect(301);
    await request(api.app).get(`/api/drafts/${draft.id}/published/app.js`).expect(200);
  });

  it('the delivered version stays up while the agent changes the screens', async () => {
    const draft = await readyDraft();
    await publish(draft.id, TUESDAY_9).expect(200);
    await writeFile(path.join(settings.workspacesDir, draft.id, 'BRIEF.md'), 'New scope');

    await request(api.app).post(`/api/drafts/${draft.id}/messages`).send({ content: 'Add a filter.' }).expect(201);
    await api.studio.idle();
    const changed = (await request(api.app).get(`/api/drafts/${draft.id}`).expect(200)).body as Draft;
    expect(changed.previewVersion).not.toBe(draft.previewVersion);
    expect(changed.publication?.version).toBe(draft.previewVersion);
    expect(existsSync(path.join(settings.previewsDir, draft.id, draft.previewVersion!))).toBe(true);
    expect((await request(api.app).get(`/api/drafts/${draft.id}/published/`).expect(200)).text).toContain(draft.previewVersion);
    const snapshot = (await request(api.app).get(`/api/drafts/${draft.id}/publication`).expect(200)).body as PublishedDraft;
    // The delivered scope is the one from publishing time (the template's), not what changed afterwards.
    expect(snapshot.brief.content).toContain('No client request yet.');

    // Publishing again in the same slot delivers the current version and keeps the call.
    const again = (await publish(draft.id, TUESDAY_9).expect(200)).body as Draft;
    expect(again.publication?.version).toBe(changed.previewVersion);
    expect(again.meeting?.scheduledAt).toBe(NOW.toISOString());
    expect(existsSync(path.join(settings.previewsDir, draft.id, draft.previewVersion!))).toBe(false);
    expect((await lastMessage(draft.id)).content).toMatch(/^Publication updated\. The call is still Tuesday/);
    expect(notifier.events.map((event) => event.type)).toEqual(['scheduled', 'republished']);
    expect((await request(api.app).get(`/api/drafts/${draft.id}/publication`).expect(200)).body.brief.content).toBe('New scope');
  });

  it('never books two drafts in the same slot, and reschedules', async () => {
    const first = await readyDraft('First');
    const second = await readyDraft('Second');
    await publish(first.id, TUESDAY_9).expect(200);

    const taken = await publish(second.id, TUESDAY_9).expect(409);
    expect(taken.body.error).toBe('That slot was just booked. Pick another one.');
    await publish(second.id, TUESDAY_10).expect(200);
    await publish(first.id, TUESDAY_10).expect(409);

    const moved = (await publish(first.id, '2026-12-16T12:00:00.000Z').expect(200)).body as Draft;
    expect(moved.meeting?.start).toBe('2026-12-16T12:00:00.000Z');
    expect((await lastMessage(first.id)).content).toMatch(/^Published to Beam\. Call rescheduled to Wednesday, December 16/);
    const rescheduled = notifier.events.at(-1)!;
    expect(rescheduled).toMatchObject({ type: 'rescheduled', previous: { start: TUESDAY_9 }, meeting: { start: '2026-12-16T12:00:00.000Z' } });
    // The old slot goes back to the schedule.
    expect(await slots()).toContain(TUESDAY_9);
  });

  it('refuses slots outside the schedule, invalid data and drafts that cannot publish', async () => {
    const draft = await readyDraft();
    const lunch = await publish(draft.id, TUESDAY_NOON).expect(422);
    expect(lunch.body.error).toBe('That slot is not on the Beam schedule. Pick one of the free slots.');
    await publish(draft.id, NOW.toISOString()).expect(422);
    expect((await publish(draft.id, 'tomorrow').expect(400)).body.error).toBe('Pick a slot from the schedule.');
    const email = await request(api.app)
      .post(`/api/drafts/${draft.id}/publication`)
      .send({ slot: TUESDAY_9, contact: { name: 'Ana', email: 'ana' } })
      .expect(400);
    expect(email.body.error).toBe('Enter a valid email.');
    await request(api.app)
      .post(`/api/drafts/${draft.id}/publication`)
      .send({ slot: TUESDAY_9, contact: { ...CONTACT, phone: 'call in the afternoon' } })
      .expect(400);
    await publish('missing', TUESDAY_9).expect(404);

    // No preview.
    verifier.failuresToReturn = [{ build: 'src/main.tsx: error' }];
    const broken = await readyDraft('No preview');
    expect(broken.previewVersion).toBeNull();
    expect((await publish(broken.id, TUESDAY_9).expect(409)).body.error).toMatch(/^There are no screens to publish yet/);

    // Agent working: the version is still going to change.
    const gate = deferred();
    agent.behavior = async () => {
      await gate.promise;
      return 'session-1';
    };
    await request(api.app).post(`/api/drafts/${draft.id}/messages`).send({ content: 'One more screen' }).expect(201);
    await publish(draft.id, TUESDAY_9).expect(409);
    gate.resolve();
    await api.studio.idle();

    expect(notifier.events).toHaveLength(0);
  });

  it('cancels the call and keeps the publication', async () => {
    const draft = await readyDraft();
    await publish(draft.id, TUESDAY_9).expect(200);

    const canceled = (await request(api.app).delete(`/api/drafts/${draft.id}/meeting`).expect(200)).body as Draft;
    expect(canceled.meeting).toBeNull();
    expect(canceled.publication?.version).toBe(draft.previewVersion);
    expect((await lastMessage(draft.id)).content).toBe(
      'Call with Beam canceled. It was Tuesday, December 15 at 9:00 AM (Brasilia Standard Time).',
    );
    expect(notifier.events.map((event) => event.type)).toEqual(['scheduled', 'canceled']);
    expect(await slots()).toContain(TUESDAY_9);
    await request(api.app).get(`/api/drafts/${draft.id}/meeting.ics`).expect(404);
    await request(api.app).get(`/api/drafts/${draft.id}/published/`).expect(200);

    // Canceling again does nothing.
    await request(api.app).delete(`/api/drafts/${draft.id}/meeting`).expect(200);
    expect(notifier.events).toHaveLength(2);

    // Booking after canceling is a new call.
    await publish(draft.id, TUESDAY_10).expect(200);
    expect(notifier.events.at(-1)!.type).toBe('scheduled');
  });

  it('builds the .ics invite with the Studio links', async () => {
    await api.close();
    await start({ PUBLIC_URL: 'https://studio.beam.example/', SCHEDULING_MEETING_URL: 'https://meet.example.com/beam-room' });
    const draft = await readyDraft();
    await request(api.app).get(`/api/drafts/${draft.id}/meeting.ics`).expect(404);
    await publish(draft.id, TUESDAY_9).expect(200);

    const response = await request(api.app).get(`/api/drafts/${draft.id}/meeting.ics`).expect(200);
    expect(response.headers['content-type']).toBe('text/calendar; charset=utf-8');
    expect(response.headers['content-disposition']).toBe(`attachment; filename=beam-call-${draft.id}.ics`);
    const lines = response.text.replace(/\r\n /g, '').split('\r\n');
    expect(lines).toEqual(
      expect.arrayContaining([
        `UID:draft-${draft.id}@beam-client-draft`,
        'DTSTART:20261215T120000Z',
        'DTEND:20261215T123000Z',
        'SUMMARY:Beam · Studio bookings',
        'LOCATION:https://meet.example.com/beam-room',
        `URL:https://studio.beam.example/published/${draft.id}`,
      ]),
    );
    expect(notifier.events[0]!.links).toEqual({
      studio: `https://studio.beam.example/drafts/${draft.id}`,
      published: `https://studio.beam.example/published/${draft.id}`,
    });
    expect(notifier.events[0]!.meeting.joinUrl).toBe('https://meet.example.com/beam-room');
  });

  it('drafts saved before publishing existed open without it', async () => {
    await api.close();
    const legacy = {
      id: 'abc123abc123',
      name: 'Old',
      client: null,
      status: 'ready',
      phase: null,
      checksPassed: true,
      previewVersion: null,
      errorMessage: null,
      createdAt: NOW.toISOString(),
      updatedAt: NOW.toISOString(),
      workspace: path.join(dataDir, 'workspaces', 'abc123abc123'),
      sessionId: null,
    };
    await writeFile(path.join(dataDir, 'state.json'), JSON.stringify({ drafts: { [legacy.id]: legacy }, messages: {} }));
    await start();
    const list = (await request(api.app).get('/api/drafts').expect(200)).body as Draft[];
    expect(list[0]).toMatchObject({ id: legacy.id, publication: null, meeting: null });
  });
});

describe('webhook notification', () => {
  it('sends the text and the call data as JSON', async () => {
    const received: unknown[] = [];
    const server = createServer((incoming, outgoing) => {
      let body = '';
      incoming.on('data', (chunk) => (body += chunk));
      incoming.on('end', () => {
        received.push({ type: incoming.headers['content-type'], body: JSON.parse(body) });
        outgoing.writeHead(incoming.url === '/fail' ? 500 : 200).end();
      });
    });
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    try {
      const draft = await readyDraft();
      const published = (await publish(draft.id, TUESDAY_9).expect(200)).body as Draft;
      const event: MeetingEvent = { type: 'scheduled', draft: published, meeting: published.meeting!, previous: null, links: null };

      await new WebhookNotifier(`${base}/hook`).send(event);
      expect(received[0]).toMatchObject({
        type: 'application/json',
        body: {
          event: 'scheduled',
          draft: { id: draft.id, name: 'Studio bookings', client: 'Channel 9' },
          meeting: { start: TUESDAY_9 },
        },
      });
      expect((received[0] as { body: { text: string } }).body.text).toBe(
        'Call scheduled: "Studio bookings" (Channel 9), Tuesday, December 15 at 9:00 AM (Brasilia Standard Time). ' +
          'Contact: Ana Souza <ana@channel9.example>, +55 11 99999-0000.',
      );
      await expect(new WebhookNotifier(`${base}/fail`).send(event)).rejects.toThrow('The scheduling webhook responded 500.');
    } finally {
      await new Promise((done) => server.close(done));
    }
  });
});
