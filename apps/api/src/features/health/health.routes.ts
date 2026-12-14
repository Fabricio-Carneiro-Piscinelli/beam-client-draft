import { Router } from 'express';
import type { HealthResponse } from '@beam/contracts';
import type { Settings } from '../../config/env.ts';

export function healthRouter(settings: Settings): Router {
  const router = Router();
  router.get('/', (_request, response) => {
    const body: HealthResponse = { status: 'ok', agentConfigured: settings.agentConfigured };
    response.json(body);
  });
  return router;
}
