import { spawn } from 'node:child_process';

const MAX_OUTPUT_CHARS = 6000;

export interface CommandResult {
  ok: boolean;
  output: string;
}

export interface CommandOptions {
  cwd: string;
  timeoutMs: number;
  env?: NodeJS.ProcessEnv;
}

/** Runs a command without a shell, merges stdout and stderr and keeps the end of the output (where the errors are). */
export function runCommand(command: string, args: string[], options: CommandOptions): Promise<CommandResult> {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd: options.cwd,
      env: { ...process.env, ...options.env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    const collect = (chunk: Buffer) => {
      output += chunk.toString('utf8');
      if (output.length > MAX_OUTPUT_CHARS * 2) output = output.slice(-MAX_OUTPUT_CHARS);
    };
    child.stdout.on('data', collect);
    child.stderr.on('data', collect);

    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, options.timeoutMs);

    const finish = (ok: boolean, extra = '') => {
      clearTimeout(timer);
      const text = (output + extra).trim();
      resolve({ ok, output: text.length > MAX_OUTPUT_CHARS ? `...\n${text.slice(-MAX_OUTPUT_CHARS)}` : text });
    };
    child.on('error', (error) => finish(false, `\n${error.message}`));
    child.on('close', (code) => {
      if (timedOut) finish(false, `\nTimed out after ${Math.round(options.timeoutMs / 1000)}s.`);
      else finish(code === 0);
    });
  });
}
