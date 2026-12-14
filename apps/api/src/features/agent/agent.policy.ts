/**
 * What the agent may do inside a draft. Pure functions, used by the PreToolUse hooks.
 * Each function returns the reason for the refusal (which the agent reads) or null when the action is allowed.
 */
import { existsSync, realpathSync } from 'node:fs';
import path from 'node:path';

/** Folders and files the agent may write, relative to the workspace. */
export const WRITABLE_DIRS = ['src/screens', 'src/components', 'src/data'] as const;
export const WRITABLE_FILES = ['BRIEF.md'] as const;

/** The only readable part of .draft/: the client's attachments. */
const READABLE_DRAFT_DIR = '.draft/uploads';
const BLOCKED_READ_NAMES = /^(\.env(\..*)?|\.npmrc)$/;

const ALLOWED_COMMANDS = [
  /^npm run typecheck$/,
  /^npx tsc( -p \.)? --noEmit( -p \.)?$/,
  // Relative paths only, never going up a folder.
  /^ls( -[al]+)?( (?!\/)(?!.*\.\.)[\w./-]+)?$/,
];
const SHELL_METACHARACTERS = /[;&|`$<>\\\n\r]/;

/**
 * Real path (symlinks resolved), even if the file does not exist yet: resolves the closest existing
 * ancestor and appends the rest. Prevents escaping the workspace through a symlink (e.g. node_modules).
 */
export function realPath(target: string, base: string): string {
  let current = path.resolve(base, target);
  const pending: string[] = [];
  while (!existsSync(current)) {
    const parent = path.dirname(current);
    if (parent === current) break;
    pending.unshift(path.basename(current));
    current = parent;
  }
  const resolved = existsSync(current) ? realpathSync(current) : current;
  return path.join(resolved, ...pending);
}

function isInside(target: string, parent: string): boolean {
  const relative = path.relative(parent, target);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

export function checkWrite(target: string, workspace: string): string | null {
  const root = realPath(workspace, '/');
  const resolved = realPath(target, root);
  const relative = path.relative(root, resolved);
  if ((WRITABLE_FILES as readonly string[]).includes(relative)) return null;
  if (WRITABLE_DIRS.some((dir) => isInside(resolved, path.join(root, dir)) && resolved !== path.join(root, dir))) {
    return null;
  }
  return (
    'Writing is only allowed in src/screens/, src/components/, src/data/ and BRIEF.md. ' +
    'The prototype shell, main.tsx and the configuration belong to the Studio.'
  );
}

export function checkRead(target: string | undefined, workspace: string): string | null {
  if (!target) return null;
  const root = realPath(workspace, '/');
  const resolved = realPath(target, root);
  if (!isInside(resolved, root)) {
    return 'Only files from this draft can be read. The DS documentation is in docs/beam-ds.md.';
  }
  const relative = path.relative(root, resolved);
  const parts = relative.split(path.sep);
  if (parts.includes('.git') || BLOCKED_READ_NAMES.test(path.basename(resolved))) {
    return 'The agent cannot read this file.';
  }
  if (parts[0] === '.draft' && relative !== '.draft' && !isInside(resolved, path.join(root, READABLE_DRAFT_DIR))) {
    return 'In .draft/ only the attachments (.draft/uploads/) can be read.';
  }
  return null;
}

export function checkCommand(command: string): string | null {
  const normalized = command.trim();
  if (SHELL_METACHARACTERS.test(normalized)) {
    return 'Compound commands, redirections and variables are not allowed.';
  }
  if (!ALLOWED_COMMANDS.some((pattern) => pattern.test(normalized))) {
    return 'Command not allowed. Use only: npm run typecheck, npx tsc --noEmit, ls.';
  }
  return null;
}
