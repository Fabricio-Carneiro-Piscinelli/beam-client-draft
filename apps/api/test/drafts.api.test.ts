import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Draft, Message } from '@beam/contracts';
import { createApp, type ApiApp } from '../src/app.ts';
import type { Settings } from '../src/config/env.ts';
import { AgentError } from '../src/features/agent/agent.types.ts';
import { silentLogger } from '../src/shared/logger.ts';
import { FakeAgent, FakeVerifier, deferred, tempDir, testSettings } from './helpers.ts';

let dataDir: string;
let cleanup: () => Promise<void>;
let settings: Settings;
let agent: FakeAgent;
let verifier: FakeVerifier;
let api: ApiApp;

async function start(overrides: Record<string, string> = {}) {
  settings = testSettings(dataDir, overrides);
  api = await createApp({ settings, agent, verifier, logger: silentLogger });
}

async function createReadyDraft(body: Record<string, unknown> = { name: 'Mobile unit management' }): Promise<Draft> {
  const created = await request(api.app).post('/api/drafts').send(body).expect(201);
  await api.studio.idle();
  return (await request(api.app).get(`/api/drafts/${created.body.id}`).expect(200)).body as Draft;
}

/** A valid 1×1 PNG. */
const TINY_PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const messagesOf = async (id: string) => (await request(api.app).get(`/api/drafts/${id}/messages`).expect(200)).body as Message[];

beforeEach(async () => {
  ({ dir: dataDir, cleanup } = await tempDir());
  agent = new FakeAgent();
  verifier = new FakeVerifier();
  await start();
});

afterEach(async () => {
  await api.close();
  await cleanup();
});

describe('Drafts API', () => {
  it('reports whether the agent is configured', async () => {
    const response = await request(api.app).get('/api/health').expect(200);
    expect(response.body).toEqual({ status: 'ok', agentConfigured: true });
  });

  it('creates the draft, sets up the workspace from the template and publishes the preview', async () => {
    const created = await request(api.app).post('/api/drafts').send({ name: 'Studio bookings', client: 'Channel 9' }).expect(201);
    expect(created.body).toMatchObject({ name: 'Studio bookings', client: 'Channel 9', status: 'provisioning' });
    expect(created.body).not.toHaveProperty('workspace');
    expect(created.body).not.toHaveProperty('sessionId');

    await api.studio.idle();
    const draft = (await request(api.app).get(`/api/drafts/${created.body.id}`).expect(200)).body as Draft;
    expect(draft).toMatchObject({ status: 'ready', phase: null, checksPassed: null });
    expect(draft.previewVersion).toMatch(/^v\d+-/);

    const workspace = path.join(settings.workspacesDir, draft.id);
    expect(existsSync(path.join(workspace, 'AGENTS.md'))).toBe(true);
    expect(existsSync(path.join(workspace, 'docs', 'beam-ds.md'))).toBe(true);
    expect(lstatSync(path.join(workspace, 'node_modules')).isSymbolicLink()).toBe(true);
    expect(agent.calls).toHaveLength(0);

    const list = await request(api.app).get('/api/drafts').expect(200);
    expect(list.body.map((item: Draft) => item.id)).toEqual([draft.id]);
  });

  it('serves the preview sandboxed and the assets with CORS', async () => {
    const draft = await createReadyDraft();
    await request(api.app).get(`/api/drafts/${draft.id}/preview`).expect(301).expect('Location', `/api/drafts/${draft.id}/preview/`);

    const page = await request(api.app).get(`/api/drafts/${draft.id}/preview/`).expect(200);
    expect(page.headers['content-security-policy']).toMatch(/^sandbox allow-scripts/);
    expect(page.text).toContain(`app.js?v=${draft.previewVersion}`);

    const script = await request(api.app).get(`/api/drafts/${draft.id}/preview/app.js`).expect(200);
    expect(script.headers['access-control-allow-origin']).toBe('*');
    await request(api.app).get(`/api/drafts/${draft.id}/preview/assets/font-abc123.woff2`).expect(200);
    await request(api.app).get(`/api/drafts/${draft.id}/preview/assets/../../state.json`).expect(404);
    await request(api.app).get(`/api/drafts/${draft.id}/preview/index.ts`).expect(404);
  });

  it('runs the agent with the initial message and publishes the result', async () => {
    const draft = await createReadyDraft({ name: 'Maintenance', initialPrompt: 'I want to track work orders.' });
    expect(agent.calls).toHaveLength(1);
    expect(agent.calls[0]!.prompt).toBe('I want to track work orders.');
    expect(agent.calls[0]!.context).toContain('Maintenance');
    expect(draft).toMatchObject({ status: 'ready', checksPassed: true });

    const messages = await messagesOf(draft.id);
    expect(messages.map((message) => message.role)).toEqual(['user', 'activity', 'agent', 'activity', 'activity']);
    expect(messages.at(-1)!.content).toBe('Preview updated.');

    // The next message resumes the agent conversation.
    await request(api.app).post(`/api/drafts/${draft.id}/messages`).send({ content: 'Add a filter by technician.' }).expect(201);
    await api.studio.idle();
    expect(agent.calls[1]!.sessionId).toBe('session-1');
  });

  it('sends check failures back to the agent until they pass', async () => {
    const draft = await createReadyDraft();
    verifier.failuresToReturn = [{ typecheck: "src/screens/Assets.tsx(3,7): error TS2322" }, {}];
    await request(api.app).post(`/api/drafts/${draft.id}/messages`).send({ content: 'Assets screen' }).expect(201);
    await api.studio.idle();

    expect(agent.calls).toHaveLength(2);
    expect(agent.calls[1]!.prompt).toContain('error TS2322');
    const updated = (await request(api.app).get(`/api/drafts/${draft.id}`)).body as Draft;
    expect(updated).toMatchObject({ status: 'ready', checksPassed: true });
  });

  it('gives up after the fix attempts and keeps the previous preview if the build fails', async () => {
    const draft = await createReadyDraft();
    verifier.failuresToReturn = [{ build: 'x' }, { build: 'x' }, { build: 'x' }];
    await request(api.app).post(`/api/drafts/${draft.id}/messages`).send({ content: 'Assets screen' }).expect(201);
    await api.studio.idle();

    expect(agent.calls).toHaveLength(3);
    const updated = (await request(api.app).get(`/api/drafts/${draft.id}`)).body as Draft;
    expect(updated).toMatchObject({ status: 'ready', checksPassed: false, previewVersion: draft.previewVersion });
    const messages = await messagesOf(draft.id);
    expect(messages.at(-1)!.content).toMatch(/I could not get the typecheck and the build to pass/);
  });

  it('does not spend fix attempts when the error is outside the screens', async () => {
    const draft = await createReadyDraft();
    verifier.failuresToReturn = [
      {
        typecheck: "src/shell/PreviewShell.tsx(3,19): error TS2305: Module '\"@beam/ds\"' has no exported member 'BeamLogo'.",
        build: 'X [ERROR] No matching export in "node_modules/@beam/ds/src/index.ts" for import "BeamLogo"\n\n    src/shell/PreviewShell.tsx:3:19:\n      3 │ import { BeamLogo } from \'@beam/ds\';',
      },
    ];
    await request(api.app).post(`/api/drafts/${draft.id}/messages`).send({ content: 'Assets screen' }).expect(201);
    await api.studio.idle();

    expect(agent.calls).toHaveLength(1);
    const messages = await messagesOf(draft.id);
    expect(messages.at(-1)!.content).toMatch(/not in the screens: it is in src\/shell\/PreviewShell\.tsx/);
    expect(messages.at(-1)!.content).toContain('Rebuild the preview');
    const updated = (await request(api.app).get(`/api/drafts/${draft.id}`)).body as Draft;
    expect(updated).toMatchObject({ status: 'ready', checksPassed: false, previewVersion: draft.previewVersion });
  });

  it('rebuilds the preview without the agent and refreshes the Studio files', async () => {
    const draft = await createReadyDraft();
    const workspace = path.join(settings.workspacesDir, draft.id);
    const template = (file: string) => readFileSync(path.join(settings.templateDir, file), 'utf8');
    const inWorkspace = (file: string) => path.join(workspace, file);
    // A workspace created from an old template: the shell changed later; the screens and the BRIEF belong to the agent.
    await writeFile(inWorkspace('src/shell/PreviewShell.tsx'), 'export {}; // old version\n');
    await writeFile(inWorkspace('src/screens/Mine.tsx'), 'export const mine = 1;\n');
    await writeFile(inWorkspace('BRIEF.md'), '# My brief\n');

    const started = await request(api.app).post(`/api/drafts/${draft.id}/rebuild`).expect(202);
    expect(started.body).toMatchObject({ id: draft.id, status: 'working', phase: 'checks' });
    await request(api.app).post(`/api/drafts/${draft.id}/rebuild`).expect(409);
    await api.studio.idle();

    const updated = (await request(api.app).get(`/api/drafts/${draft.id}`)).body as Draft;
    expect(updated).toMatchObject({ status: 'ready', phase: null, checksPassed: true });
    expect(updated.previewVersion).not.toBe(draft.previewVersion);
    expect(agent.calls).toHaveLength(0);
    expect(readFileSync(inWorkspace('src/shell/PreviewShell.tsx'), 'utf8')).toBe(template('src/shell/PreviewShell.tsx'));
    expect(readFileSync(inWorkspace('src/screens/Mine.tsx'), 'utf8')).toBe('export const mine = 1;\n');
    expect(readFileSync(inWorkspace('BRIEF.md'), 'utf8')).toBe('# My brief\n');
    expect((await messagesOf(draft.id)).map((message) => message.content)).toContain('Preview updated.');
  });

  it('takes the sketch to the agent with the image, the screen and the areas', async () => {
    const draft = await createReadyDraft();
    const sketch = {
      image: { name: 'sketch.png', contentType: 'image/png', data: TINY_PNG },
      screen: { id: 'asset-list', title: 'Assets' },
      viewport: { width: 1200, height: 800 },
      regions: [
        { number: 1, x: 10, y: 20, width: 30, height: 15, anchors: ['title "Assets"', 'inside the "Summary" block'] },
        { number: 2, x: 70, y: 5, width: 20, height: 8, anchors: [] },
      ],
    };
    const sent = await request(api.app)
      .post(`/api/drafts/${draft.id}/messages`)
      .send({ content: 'In 1, a bookings chart; in 2, an Export button', sketch })
      .expect(201);
    await api.studio.idle();

    const attachment = (sent.body as Message).attachments[0]!;
    expect(attachment).toMatchObject({ name: 'sketch.png', contentType: 'image/png', sketch: { screen: sketch.screen, regions: sketch.regions } });
    expect(attachment.sketch).not.toHaveProperty('image');
    const prompt = agent.calls[0]!.prompt;
    expect(prompt).toContain('In 1, a bookings chart');
    expect(prompt).toContain('on the "Assets" screen (id: asset-list), viewed at 1200×800 px, marking 2 areas');
    expect(prompt).toContain(`The image ${attachment.path}`);
    expect(prompt).toContain('Area 1: from 10% to 40% of the width and from 20% to 35% of the visible height. Under the sketch: title "Assets"; inside the "Summary" block.');
    expect(prompt).toContain('Area 2: from 70% to 90% of the width and from 5% to 13% of the visible height. Under the sketch: empty area.');

    const name = attachment.path.split('/').pop()!;
    const image = await request(api.app).get(`/api/drafts/${draft.id}/uploads/${name}`).expect(200);
    expect(image.headers['content-type']).toBe('image/png');
    expect(image.headers['content-security-policy']).toBe("default-src 'none'");
    expect(image.headers['x-content-type-options']).toBe('nosniff');
    await request(api.app).get(`/api/drafts/${draft.id}/uploads/${encodeURIComponent('../../state.json')}`).expect(404);
    await request(api.app).get(`/api/drafts/${draft.id}/uploads/AGENTS.md`).expect(404);
    await request(api.app).get(`/api/drafts/${draft.id}/uploads/deadbeef-missing.png`).expect(404);
  });

  it('validates the sketch', async () => {
    const draft = await createReadyDraft();
    const base = {
      image: { name: 'sketch.png', contentType: 'image/png', data: TINY_PNG },
      screen: null,
      viewport: { width: 800, height: 600 },
      regions: [{ number: 1, x: 0, y: 0, width: 10, height: 10, anchors: [] }],
    };
    const send = (sketch: unknown) => request(api.app).post(`/api/drafts/${draft.id}/messages`).send({ content: 'here', sketch });
    await send({ ...base, regions: [] }).expect(400);
    await send({ ...base, regions: [{ ...base.regions[0], x: 120 }] }).expect(400);
    const gif = await send({ ...base, image: { ...base.image, contentType: 'image/gif' } }).expect(422);
    expect(gif.body.error).toMatch(/PNG, JPEG or WebP/);
    expect(agent.calls).toHaveLength(0);
  });

  it('refuses messages while the agent works', async () => {
    const draft = await createReadyDraft();
    const gate = deferred();
    agent.behavior = async () => {
      await gate.promise;
      return 'session-2';
    };
    await request(api.app).post(`/api/drafts/${draft.id}/messages`).send({ content: 'First' }).expect(201);
    const busy = await request(api.app).post(`/api/drafts/${draft.id}/messages`).send({ content: 'Second' }).expect(409);
    expect(busy.body.error).toMatch(/still working/);
    expect((await request(api.app).get(`/api/drafts/${draft.id}`)).body.status).toBe('working');
    gate.resolve();
    await api.studio.idle();
  });

  it('validates the body and the attachments', async () => {
    const draft = await createReadyDraft();
    await request(api.app).post('/api/drafts').send({ name: 'x' }).expect(400);
    await request(api.app).post(`/api/drafts/${draft.id}/messages`).send({ content: '   ' }).expect(400);
    await request(api.app).post('/api/drafts/missing/messages').send({ content: 'hi' }).expect(404);
    const rejected = await request(api.app)
      .post(`/api/drafts/${draft.id}/messages`)
      .send({ content: 'look', attachments: [{ name: 'run.sh', contentType: 'application/x-sh', data: 'ZWNobw==' }] })
      .expect(422);
    expect(rejected.body.error).toMatch(/File type not allowed/);
    await request(api.app).post('/api/drafts').set('Content-Type', 'application/json').send('{"name":').expect(400);
  });

  it('passes the attachments to the agent by their workspace path', async () => {
    const draft = await createReadyDraft();
    const data = Buffer.from('png').toString('base64');
    const sent = await request(api.app)
      .post(`/api/drafts/${draft.id}/messages`)
      .send({ content: '', attachments: [{ name: 'mockup.png', contentType: 'image/png', data }] })
      .expect(201);
    await api.studio.idle();
    const attachment = sent.body.attachments[0];
    expect(attachment.path).toMatch(/^\.draft\/uploads\//);
    expect(agent.calls[0]!.prompt).toContain(attachment.path);
  });

  it('marks the agent error and keeps the session to resume', async () => {
    const draft = await createReadyDraft();
    agent.behavior = async () => {
      throw new AgentError('The agent stopped with an error (error_max_turns).', 'session-err');
    };
    await request(api.app).post(`/api/drafts/${draft.id}/messages`).send({ content: 'Screen' }).expect(201);
    await api.studio.idle();
    const failed = (await request(api.app).get(`/api/drafts/${draft.id}`)).body as Draft;
    expect(failed).toMatchObject({ status: 'error', phase: null, errorMessage: 'The agent stopped with an error (error_max_turns).' });

    agent.behavior = async (input) => input.sessionId;
    await request(api.app).post(`/api/drafts/${draft.id}/messages`).send({ content: 'Again' }).expect(201);
    await api.studio.idle();
    expect(agent.calls.at(-1)!.sessionId).toBe('session-err');
  });

  it('serves the draft BRIEF.md', async () => {
    const draft = await createReadyDraft();
    const brief = await request(api.app).get(`/api/drafts/${draft.id}/brief`).expect(200);
    expect(brief.body.content).toContain('## Open questions');
    expect(brief.body.updatedAt).not.toBeNull();
  });

  it('refuses messages when ANTHROPIC_API_KEY is missing', async () => {
    await api.close();
    await start({ ANTHROPIC_API_KEY: '' });
    const draft = await createReadyDraft({ name: 'No key', initialPrompt: 'Contract screens' });
    expect(agent.calls).toHaveLength(0);
    expect((await messagesOf(draft.id)).at(-1)!.content).toMatch(/is not configured/);
    await request(api.app).post(`/api/drafts/${draft.id}/messages`).send({ content: 'hi' }).expect(409);
  });

  it('after a restart, interrupted runs become errors', async () => {
    const draft = await createReadyDraft();
    const gate = deferred();
    agent.behavior = () => gate.promise.then(() => null);
    await request(api.app).post(`/api/drafts/${draft.id}/messages`).send({ content: 'Long' }).expect(201);

    try {
      // Another process opens the same state while this one is still "working".
      const restarted = await createApp({ settings, agent, verifier, logger: silentLogger });
      const recovered = (await request(restarted.app).get(`/api/drafts/${draft.id}`)).body as Draft;
      expect(recovered).toMatchObject({ status: 'error', phase: null });
      expect(recovered.errorMessage).toMatch(/restart/);
      await restarted.close();
    } finally {
      // Release the fake agent even if something above fails, or afterEach waits forever.
      gate.resolve();
      await api.studio.idle();
    }
  });
});
