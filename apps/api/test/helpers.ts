import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { loadSettings, type Settings } from '../src/config/env.ts';
import type { AgentRunInput, AgentRunner } from '../src/features/agent/agent.types.ts';
import type { DraftVerifier, Verification } from '../src/features/checks/checks.ts';

export async function tempDir(prefix = 'beam-draft-test-'): Promise<{ dir: string; cleanup: () => Promise<void> }> {
  const dir = realpathSync(await mkdtemp(path.join(tmpdir(), prefix)));
  return { dir, cleanup: () => rm(dir, { recursive: true, force: true }) };
}

export function testSettings(dataDir: string, overrides: Record<string, string> = {}): Settings {
  return loadSettings({ DATA_DIR: dataDir, ANTHROPIC_API_KEY: 'test-key', AGENT_FIX_ATTEMPTS: '2', ...overrides });
}

type Behavior = (input: AgentRunInput, call: number) => Promise<string | null>;

/** Fake agent: records the calls and runs the behavior the test sets. */
export class FakeAgent implements AgentRunner {
  readonly calls: AgentRunInput[] = [];
  behavior: Behavior;

  constructor(behavior?: Behavior) {
    this.behavior =
      behavior ??
      (async (input) => {
        await writeFile(
          path.join(input.workspace, 'src', 'screens', 'Assets.tsx'),
          'export function Assets() { return null; }\n',
        );
        await input.emit('activity', 'Edited src/screens/Assets.tsx');
        await input.emit('agent', 'I created the assets screen.');
        return 'session-1';
      });
  }

  run(input: AgentRunInput): Promise<string | null> {
    this.calls.push(input);
    return this.behavior(input, this.calls.length);
  }
}

/** Fake verifier: writes a minimal bundle and fails while the test says so. */
export class FakeVerifier implements DraftVerifier {
  readonly calls: string[] = [];
  failuresToReturn: Array<Record<string, string>> = [];

  async verify(workspace: string, outDir: string): Promise<Verification> {
    this.calls.push(workspace);
    const failures = this.failuresToReturn.shift() ?? {};
    if ('build' in failures) return { failures, bundleDir: null };
    await mkdir(path.join(outDir, 'assets'), { recursive: true });
    await writeFile(path.join(outDir, 'app.js'), 'console.log("preview");');
    await writeFile(path.join(outDir, 'app.css'), 'body{}');
    await writeFile(path.join(outDir, 'assets', 'font-abc123.woff2'), 'font');
    return { failures, bundleDir: outDir };
  }
}

export function deferred<T = void>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
