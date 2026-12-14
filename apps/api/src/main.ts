import { existsSync } from 'node:fs';
import path from 'node:path';
import { ROOT_DIR, loadSettings } from './config/env.ts';
import { consoleLogger as logger } from './shared/logger.ts';
import { createApp } from './app.ts';

// The .env lives at the monorepo root. Variables already set in the environment take precedence.
const envFile = path.join(ROOT_DIR, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const settings = loadSettings();
if (!settings.agentConfigured) {
  logger.warn('ANTHROPIC_API_KEY is not set: the Studio opens, but the agent will not run.');
}

const { app, close } = await createApp({ settings, logger });
const server = app.listen(settings.port, settings.host, () => {
  logger.info(`API at http://${settings.host}:${settings.port} (data in ${settings.dataDir})`);
});

let closing = false;
async function shutdown(signal: string) {
  if (closing) return;
  closing = true;
  logger.info(`${signal} received: shutting down.`);
  server.close();
  await close();
  process.exit(0);
}
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
