/** Builds the API. External dependencies (agent, checks) can be swapped in tests. */
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import cors from 'cors';
import express, { type ErrorRequestHandler, type Express } from 'express';
import { ZodError } from 'zod';
import type { ApiErrorBody } from '@beam/contracts';
import type { Settings } from './config/env.ts';
import { ConflictError, NotFoundError, UnprocessableError } from './shared/errors.ts';
import { consoleLogger, type Logger } from './shared/logger.ts';
import { ClaudeAgentRunner } from './features/agent/agent.runner.ts';
import type { AgentRunner } from './features/agent/agent.types.ts';
import { TypecheckAndBuildVerifier, type DraftVerifier } from './features/checks/checks.ts';
import { DraftStudio } from './features/drafts/drafts.service.ts';
import { DraftStore } from './features/drafts/drafts.store.ts';
import { draftsRouter } from './features/drafts/drafts.routes.ts';
import { healthRouter } from './features/health/health.routes.ts';
import { EsbuildPreviewBuilder } from './features/preview/preview.builder.ts';
import { previewRouter } from './features/preview/preview.routes.ts';
import { PreviewStore } from './features/preview/preview.store.ts';
import { LogNotifier, WebhookNotifier, type MeetingNotifier } from './features/publication/notifier.ts';
import { publicationRouter } from './features/publication/publication.routes.ts';
import { Publications } from './features/publication/publication.service.ts';

export interface AppDeps {
  settings: Settings;
  agent?: AgentRunner;
  verifier?: DraftVerifier;
  logger?: Logger;
  /** Notifies the Beam team about calls. Default: webhook (SCHEDULING_WEBHOOK_URL) or log. */
  notifier?: MeetingNotifier;
  /** Calendar clock; tests pin "now". */
  clock?: () => Date;
}

export interface ApiApp {
  app: Express;
  studio: DraftStudio;
  store: DraftStore;
  publications: Publications;
  close(): Promise<void>;
}

export async function createApp({
  settings,
  agent,
  verifier,
  logger = consoleLogger,
  notifier,
  clock = () => new Date(),
}: AppDeps): Promise<ApiApp> {
  await Promise.all([
    mkdir(settings.workspacesDir, { recursive: true }),
    mkdir(settings.previewsDir, { recursive: true }),
    mkdir(settings.publicationsDir, { recursive: true }),
    mkdir(settings.agentConfigDir, { recursive: true }),
  ]);

  const store = await DraftStore.open(settings.stateFile);
  const previews = new PreviewStore(settings.previewsDir);
  const studio = new DraftStudio({
    settings,
    store,
    previews,
    logger,
    agent: agent ?? new ClaudeAgentRunner(settings),
    verifier: verifier ?? new TypecheckAndBuildVerifier(settings, new EsbuildPreviewBuilder(settings.runtimeNodeModules)),
  });
  await studio.recover();
  const publications = new Publications({
    settings,
    store,
    previews,
    studio,
    logger,
    clock,
    notifier:
      notifier ??
      (settings.scheduling.webhookUrl ? new WebhookNotifier(settings.scheduling.webhookUrl) : new LogNotifier(logger)),
  });

  const app = express();
  app.disable('x-powered-by');
  if (settings.corsOrigins.length > 0) {
    app.use('/api', cors({ origin: settings.corsOrigins, methods: ['GET', 'POST', 'DELETE'] }));
  }
  // Attachments arrive as base64 in the body: up to 5 files of 5 MB.
  app.use('/api', express.json({ limit: '40mb' }));

  app.use('/api/health', healthRouter(settings));
  app.use('/api/drafts', draftsRouter(studio, store));
  app.use('/api', publicationRouter(publications));
  app.use('/api', previewRouter(store, previews));
  app.use('/api', (_request, response) => {
    response.status(404).json({ error: 'Route not found.' } satisfies ApiErrorBody);
  });

  // In production the API also serves the front end (apps/web/dist), with an SPA fallback.
  const indexHtml = path.join(settings.webDistDir, 'index.html');
  if (existsSync(indexHtml)) {
    app.use(express.static(settings.webDistDir, { index: false }));
    app.get('/{*path}', (_request, response) => response.sendFile(indexHtml));
  }

  app.use(errorHandler(logger));

  return {
    app,
    studio,
    store,
    publications,
    close: () => studio.shutdown(),
  };
}

function errorHandler(logger: Logger): ErrorRequestHandler {
  return (error: unknown, _request, response, _next) => {
    const send = (status: number, body: ApiErrorBody) => response.status(status).json(body);
    if (error instanceof ZodError) {
      return send(400, { error: error.issues[0]?.message ?? 'Invalid request.', details: error.issues });
    }
    if (error instanceof NotFoundError) return send(404, { error: error.message });
    if (error instanceof ConflictError) return send(409, { error: error.message });
    if (error instanceof UnprocessableError) return send(422, { error: error.message });
    // body-parser errors (malformed JSON, body too large) carry status and expose.
    const http = error as { status?: number; expose?: boolean; message?: string };
    if (typeof http.status === 'number' && http.status >= 400 && http.status < 500 && http.expose) {
      return send(http.status, { error: http.status === 413 ? 'The attachments are over the size limit.' : 'Invalid request.' });
    }
    logger.error('Unhandled API error', error);
    return send(500, { error: 'Internal error.' });
  };
}
