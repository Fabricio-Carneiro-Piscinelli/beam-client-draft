/** Draft checks after each agent run: typecheck (tsc) and build (esbuild). */
import path from 'node:path';
import type { Settings } from '../../config/env.ts';
import { runCommand } from '../../shared/commands.ts';
import type { PreviewBuilder } from '../preview/preview.builder.ts';

export interface Verification {
  /** Check label → error output. Empty = everything passed. */
  failures: Record<string, string>;
  /** Preview bundle, when the build passed. */
  bundleDir: string | null;
}

export interface DraftVerifier {
  verify(workspace: string, outDir: string): Promise<Verification>;
}

export class TypecheckAndBuildVerifier implements DraftVerifier {
  private readonly settings: Settings;
  private readonly builder: PreviewBuilder;

  constructor(settings: Settings, builder: PreviewBuilder) {
    this.settings = settings;
    this.builder = builder;
  }

  async verify(workspace: string, outDir: string): Promise<Verification> {
    const tsc = path.join(this.settings.runtimeNodeModules, 'typescript', 'bin', 'tsc');
    const [typecheck, build] = await Promise.all([
      runCommand(process.execPath, [tsc, '--noEmit', '-p', '.'], {
        cwd: workspace,
        timeoutMs: this.settings.commandTimeoutMs,
      }),
      this.builder.build(workspace, outDir),
    ]);
    const failures: Record<string, string> = {};
    if (!typecheck.ok) failures.typecheck = typecheck.output || 'tsc failed with no output.';
    if (!build.ok) failures.build = build.output;
    return { failures, bundleDir: build.ok ? outDir : null };
  }
}

/** tsc: `src/x.tsx(3,19): error TS2305`. esbuild: location line `    src/x.tsx:3:19:`. */
const TSC_LOCATION = /^([^\s(][^(]*?)\(\d+,\d+\): error /;
const ESBUILD_LOCATION = /^\s+([^\s:]+):\d+:\d+:\s*$/;

/**
 * Files named in the errors, relative to the workspace (as tsc and esbuild print them).
 * null when a check failed without naming a file: then there is no telling whose error it is.
 */
export function failingFiles(failures: Record<string, string>): string[] | null {
  const files = new Set<string>();
  for (const output of Object.values(failures)) {
    let found = false;
    for (const line of output.split('\n')) {
      const match = TSC_LOCATION.exec(line) ?? ESBUILD_LOCATION.exec(line);
      if (match?.[1]) {
        files.add(path.normalize(match[1].trim()));
        found = true;
      }
    }
    if (!found) return null;
  }
  return [...files];
}
