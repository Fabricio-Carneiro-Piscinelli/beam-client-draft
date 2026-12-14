/** Studio flow: create the draft from the template and run the agent on every message. */
import { existsSync } from 'node:fs';
import path from 'node:path';
import type {
  AttachmentUpload,
  Brief,
  CreateDraftRequest,
  DraftPhase,
  Message,
  MessageRole,
  SketchUpload,
} from '@beam/contracts';
import type { Settings } from '../../config/env.ts';
import { ConflictError, NotFoundError } from '../../shared/errors.ts';
import { nowIso, shortId } from '../../shared/ids.ts';
import type { Logger } from '../../shared/logger.ts';
import { AgentError, type AgentRunner, type Emit } from '../agent/agent.types.ts';
import { draftContext, fixPrompt } from '../agent/agent.prompts.ts';
import { attachmentsPrompt, decodeAttachments, saveAttachments } from '../attachments/attachments.ts';
import { failingFiles, type DraftVerifier, type Verification } from '../checks/checks.ts';
import type { PreviewStore } from '../preview/preview.store.ts';
import type { DraftStore } from './drafts.store.ts';
import type { DraftRecord } from './drafts.types.ts';
import { saveSketch, sketchPrompt } from '../sketches/sketches.ts';
import { createWorkspace, isAgentOwned, readBrief, syncManagedFiles } from './workspace.ts';

const BUSY = new Set(['provisioning', 'working']);

export interface DraftStudioDeps {
  settings: Settings;
  store: DraftStore;
  agent: AgentRunner;
  verifier: DraftVerifier;
  previews: PreviewStore;
  logger: Logger;
}

export class DraftStudio {
  private readonly deps: DraftStudioDeps;
  private readonly tasks = new Set<Promise<void>>();
  private readonly shutdownSignal = new AbortController();
  /** Drafts in the middle of a short operation (publishing): messages and rebuilds wait. */
  private readonly locked = new Set<string>();

  constructor(deps: DraftStudioDeps) {
    this.deps = deps;
  }

  /* ---------- lifecycle ---------- */

  /** After a restart: interrupted runs become errors, so the client can send again. */
  async recover(): Promise<void> {
    for (const draft of this.deps.store.list()) {
      if (BUSY.has(draft.status)) {
        await this.deps.store.update(draft.id, {
          status: 'error',
          phase: null,
          errorMessage: 'Run interrupted by a server restart. Send the message again.',
        });
      }
    }
  }

  async shutdown(): Promise<void> {
    this.shutdownSignal.abort();
    await this.idle();
  }

  /** Waits for background tasks (used on shutdown and in tests). */
  async idle(): Promise<void> {
    while (this.tasks.size > 0) await Promise.allSettled([...this.tasks]);
  }

  private spawn(work: () => Promise<void>): void {
    const task = work().catch((error: unknown) => this.deps.logger.error('Background task failed', error));
    this.tasks.add(task);
    void task.finally(() => this.tasks.delete(task));
  }

  /* ---------- API ---------- */

  async createDraft(request: CreateDraftRequest): Promise<DraftRecord> {
    const id = shortId();
    const now = nowIso();
    const record = await this.deps.store.save({
      id,
      name: request.name,
      client: request.client ?? null,
      status: 'provisioning',
      phase: 'workspace',
      checksPassed: null,
      previewVersion: null,
      errorMessage: null,
      publication: null,
      meeting: null,
      createdAt: now,
      updatedAt: now,
      workspace: path.join(this.deps.settings.workspacesDir, id),
      sessionId: null,
    });
    const prompt = request.initialPrompt?.trim();
    // The first message shows up in the chat right away; the agent starts when the workspace is ready.
    if (prompt) await this.deps.store.addMessage(id, 'user', prompt);
    this.spawn(() => this.provision(record, prompt));
    return record;
  }

  async sendMessage(id: string, content: string, uploads: AttachmentUpload[] = [], sketch?: SketchUpload): Promise<Message> {
    const draft = this.requireIdle(id);
    if (!this.deps.settings.agentConfigured) {
      throw new ConflictError('The agent is not configured: set ANTHROPIC_API_KEY in the API .env.');
    }
    const files = decodeAttachments(uploads);
    const attachments = await saveAttachments(draft.workspace, files);
    const drawing = sketch ? await saveSketch(draft.workspace, sketch) : null;
    await this.deps.store.update(id, { status: 'working', phase: 'generating', errorMessage: null });
    const text = content.trim();
    const message = await this.deps.store.addMessage(id, 'user', text, drawing ? [...attachments, drawing] : attachments);
    const prompt = drawing
      ? `${attachmentsPrompt(text || 'Fill in the sketched areas.', attachments)}\n\n${sketchPrompt(drawing)}`
      : attachmentsPrompt(text, attachments);
    this.spawn(() => this.runAgent(id, prompt));
    return message;
  }

  /**
   * Reruns typecheck, build and preview without calling the agent. For when the error was outside the
   * screens (template or DS) and has been fixed: the Studio files are refreshed first.
   */
  async rebuildPreview(id: string): Promise<DraftRecord> {
    this.requireIdle(id);
    const draft = await this.deps.store.update(id, { status: 'working', phase: 'checks', errorMessage: null });
    this.spawn(() => this.rebuild(id));
    return draft;
  }

  getBrief(id: string): Promise<Brief> {
    return readBrief(this.require(id).workspace);
  }

  /**
   * Runs `work` with the draft at rest: until it finishes, the agent does not start and the preview does
   * not change. Publishing uses this to freeze the version Beam will see.
   */
  async exclusive<T>(id: string, work: (draft: DraftRecord) => Promise<T>): Promise<T> {
    const draft = this.requireIdle(id);
    this.locked.add(id);
    try {
      return await work(draft);
    } finally {
      this.locked.delete(id);
    }
  }

  private requireIdle(id: string): DraftRecord {
    const draft = this.require(id);
    if (BUSY.has(draft.status)) throw new ConflictError('The agent is still working on this draft.');
    if (this.locked.has(id)) throw new ConflictError('The draft is being published. Try again in a moment.');
    if (!existsSync(draft.workspace)) {
      throw new ConflictError('This draft was never set up. Create a new draft.');
    }
    return draft;
  }

  private require(id: string): DraftRecord {
    const draft = this.deps.store.get(id);
    if (!draft) throw new NotFoundError('Draft not found.');
    return draft;
  }

  /* ---------- creation ---------- */

  private async provision(record: DraftRecord, initialPrompt: string | undefined): Promise<void> {
    try {
      await createWorkspace(this.deps.settings, record.workspace);
      // Template preview: the client already sees the welcome screen while describing the request.
      const verification = await this.verify(record.id, record.workspace);
      const previewVersion = await this.publish(record.id, verification);
      await this.deps.store.update(record.id, { status: 'ready', phase: null, previewVersion });
    } catch (error) {
      this.deps.logger.error(`Failed to create draft ${record.id}`, error);
      await this.deps.store.update(record.id, {
        status: 'error',
        phase: null,
        errorMessage: `Could not set up the draft: ${error instanceof Error ? error.message : String(error)}`,
      });
      return;
    }

    if (!initialPrompt) return;
    if (!this.deps.settings.agentConfigured) {
      await this.deps.store.addMessage(
        record.id,
        'activity',
        'The agent is not configured (ANTHROPIC_API_KEY is missing). Configure it and send the message again.',
      );
      return;
    }
    await this.deps.store.update(record.id, { status: 'working', phase: 'generating' });
    await this.runAgent(record.id, initialPrompt);
  }

  /* ---------- agent ---------- */

  private async runAgent(id: string, prompt: string): Promise<void> {
    const draft = this.require(id);
    const emit: Emit = async (role: MessageRole, content: string) => {
      await this.deps.store.addMessage(id, role, content);
    };
    const context = draftContext(draft);
    const { settings } = this.deps;

    try {
      await syncManagedFiles(settings, draft.workspace);
      let sessionId = await this.runOnce(id, draft.workspace, prompt, draft.sessionId, context, emit);
      let verification: Verification = { failures: {}, bundleDir: null };

      for (let attempt = 0; attempt <= settings.agentFixAttempts; attempt += 1) {
        await this.setPhase(id, 'checks');
        if (verification.bundleDir) await this.deps.previews.discard(verification.bundleDir);
        verification = await this.verify(id, draft.workspace);
        await emit('activity', checksSummary(verification));
        if (Object.keys(verification.failures).length === 0) break;
        const outside = this.outsideAgentScope(id, verification);
        if (outside) {
          await emit('activity', outside);
          break;
        }
        if (attempt === settings.agentFixAttempts) {
          await emit(
            'agent',
            'I could not get the typecheck and the build to pass. Tell me how to proceed or ask for a different approach.',
          );
          break;
        }
        sessionId = await this.runOnce(id, draft.workspace, fixPrompt(verification.failures), sessionId, context, emit);
      }

      const checksPassed = Object.keys(verification.failures).length === 0;
      await this.setPhase(id, 'preview');
      // A failing typecheck does not hold back the preview: if the bundle was built, the client sees the new version.
      const previewVersion = await this.publish(id, verification);
      if (previewVersion) await emit('activity', 'Preview updated.');
      await this.deps.store.update(id, {
        status: 'ready',
        phase: null,
        checksPassed,
        ...(previewVersion ? { previewVersion } : {}),
      });
    } catch (error) {
      if (!(error instanceof AgentError)) this.deps.logger.error(`Agent run failed on draft ${id}`, error);
      await this.deps.store.update(id, {
        status: 'error',
        phase: null,
        errorMessage: error instanceof Error ? error.message : String(error),
        ...(error instanceof AgentError ? { sessionId: error.sessionId } : {}),
      });
    }
  }

  /** Only reruns the checks and the preview (see rebuildPreview). */
  private async rebuild(id: string): Promise<void> {
    const draft = this.require(id);
    try {
      await syncManagedFiles(this.deps.settings, draft.workspace);
      const verification = await this.verify(id, draft.workspace);
      await this.deps.store.addMessage(id, 'activity', checksSummary(verification));
      const outside = this.outsideAgentScope(id, verification);
      if (outside) await this.deps.store.addMessage(id, 'activity', outside);
      await this.setPhase(id, 'preview');
      const previewVersion = await this.publish(id, verification);
      if (previewVersion) await this.deps.store.addMessage(id, 'activity', 'Preview updated.');
      await this.deps.store.update(id, {
        status: 'ready',
        phase: null,
        checksPassed: Object.keys(verification.failures).length === 0,
        ...(previewVersion ? { previewVersion } : {}),
      });
    } catch (error) {
      this.deps.logger.error(`Failed to rebuild the preview of draft ${id}`, error);
      await this.deps.store.update(id, {
        status: 'error',
        phase: null,
        errorMessage: `Could not rebuild the preview: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  /**
   * When every error is in files the agent cannot change (shell, main.tsx, the DS), asking for a fix
   * only wastes runs. Returns the chat notice, or null if the agent can fix it.
   */
  private outsideAgentScope(id: string, verification: Verification): string | null {
    const files = failingFiles(verification.failures);
    if (!files || files.length === 0 || files.some(isAgentOwned)) return null;
    this.deps.logger.error(`Draft ${id}: check failed outside the screens (${files.join(', ')})`, verification.failures);
    return (
      `The error is not in the screens: it is in ${files.join(', ')}, which belongs to the Studio and the agent cannot change. ` +
      'Let the Beam team know. After the fix, use "Rebuild the preview".'
    );
  }

  private async runOnce(
    id: string,
    workspace: string,
    prompt: string,
    sessionId: string | null,
    context: string,
    emit: Emit,
  ): Promise<string | null> {
    await this.setPhase(id, 'generating');
    const next = await this.deps.agent.run({
      workspace,
      prompt,
      sessionId,
      context,
      emit,
      signal: this.shutdownSignal.signal,
    });
    await this.deps.store.update(id, { sessionId: next });
    return next;
  }

  private async verify(id: string, workspace: string): Promise<Verification> {
    const staging = this.deps.previews.stagingDir(id);
    const verification = await this.deps.verifier.verify(workspace, staging);
    if (!verification.bundleDir) await this.deps.previews.discard(staging);
    return verification;
  }

  /** Publishes the check's bundle, if any, without deleting the version delivered to Beam. Returns the new version or null. */
  private async publish(id: string, verification: Verification): Promise<string | null> {
    if (!verification.bundleDir) return null;
    const delivered = this.deps.store.get(id)?.publication?.version;
    return this.deps.previews.publish(id, verification.bundleDir, delivered ? [delivered] : []);
  }

  private async setPhase(id: string, phase: DraftPhase): Promise<void> {
    await this.deps.store.update(id, { phase });
  }
}

function checksSummary(verification: Verification): string {
  const status = (label: string) => `${label} ${label in verification.failures ? 'failed' : 'ok'}`;
  return `Checks: ${status('typecheck')}, ${status('build')}.`;
}
