type Level = 'debug' | 'info' | 'warn' | 'error';

export interface Logger {
  debug(message: string, extra?: unknown): void;
  info(message: string, extra?: unknown): void;
  warn(message: string, extra?: unknown): void;
  error(message: string, extra?: unknown): void;
}

function write(level: Level, message: string, extra?: unknown) {
  const line = `${new Date().toISOString()} ${level.toUpperCase().padEnd(5)} ${message}`;
  const sink = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;
  if (extra === undefined) sink(line);
  else sink(line, extra instanceof Error ? (extra.stack ?? extra.message) : extra);
}

export const consoleLogger: Logger = {
  debug: (message, extra) => {
    if (process.env.LOG_LEVEL === 'debug') write('debug', message, extra);
  },
  info: (message, extra) => write('info', message, extra),
  warn: (message, extra) => write('warn', message, extra),
  error: (message, extra) => write('error', message, extra),
};

export const silentLogger: Logger = { debug() {}, info() {}, warn() {}, error() {} };
