/** Each draft's workspace: a copy of the template, with the runtime (node_modules) linked through a symlink. */
import { copyFile, cp, mkdir, readFile, stat, symlink } from 'node:fs/promises';
import path from 'node:path';
import type { Brief } from '@beam/contracts';
import type { Settings } from '../../config/env.ts';
import { WRITABLE_DIRS, WRITABLE_FILES } from '../agent/agent.policy.ts';

const IGNORED = new Set(['node_modules', '.draft', 'dist', '.DS_Store']);

/** Workspace-relative path that belongs to the agent (screens, components, data and BRIEF.md). */
export function isAgentOwned(relative: string): boolean {
  const normalized = relative.split(path.sep).join('/');
  return (
    (WRITABLE_FILES as readonly string[]).includes(normalized) ||
    WRITABLE_DIRS.some((dir) => normalized === dir || normalized.startsWith(`${dir}/`))
  );
}

export async function createWorkspace(settings: Settings, workspace: string): Promise<void> {
  await mkdir(path.dirname(workspace), { recursive: true });
  await cp(settings.templateDir, workspace, {
    recursive: true,
    errorOnExist: true,
    force: false,
    filter: (source) => !IGNORED.has(path.basename(source)),
  });
  // The DS catalog comes from the package, not from a copy in the template: a single source.
  await mkdir(path.join(workspace, 'docs'), { recursive: true });
  await copyFile(settings.dsDocsFile, path.join(workspace, 'docs', 'beam-ds.md'));
  // tsc, esbuild and the agent's `npm run typecheck` resolve react, @beam/ds and typescript through here.
  await symlink(settings.runtimeNodeModules, path.join(workspace, 'node_modules'), 'junction');
  await mkdir(path.join(workspace, '.draft'), { recursive: true });
}

/**
 * Refreshes the Studio files in the workspace (shell, main.tsx, styles.css, configs, AGENTS.md and the
 * DS catalog) from the template. Runs before every run: a fix in the template reaches existing
 * drafts. What belongs to the agent is not touched.
 */
export async function syncManagedFiles(settings: Settings, workspace: string): Promise<void> {
  await cp(settings.templateDir, workspace, {
    recursive: true,
    force: true,
    filter: (source) => {
      const relative = path.relative(settings.templateDir, source);
      if (relative === '') return true;
      return !IGNORED.has(path.basename(source)) && !isAgentOwned(relative);
    },
  });
  await mkdir(path.join(workspace, 'docs'), { recursive: true });
  await copyFile(settings.dsDocsFile, path.join(workspace, 'docs', 'beam-ds.md'));
}

export async function readBrief(workspace: string): Promise<Brief> {
  const file = path.join(workspace, 'BRIEF.md');
  try {
    const [content, info] = await Promise.all([readFile(file, 'utf8'), stat(file)]);
    return { content, updatedAt: info.mtime.toISOString() };
  } catch {
    return { content: '', updatedAt: null };
  }
}
