import { mkdir, symlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { checkCommand, checkRead, checkWrite } from '../src/features/agent/agent.policy.ts';
import { tempDir } from './helpers.ts';

let root: string;
let workspace: string;
let cleanup: () => Promise<void>;

beforeAll(async () => {
  ({ dir: root, cleanup } = await tempDir());
  workspace = path.join(root, 'workspace');
  const outside = path.join(root, 'runtime-node-modules');
  await mkdir(path.join(outside, 'react'), { recursive: true });
  await writeFile(path.join(outside, 'react', 'index.js'), '');
  await mkdir(path.join(workspace, 'src', 'screens'), { recursive: true });
  await mkdir(path.join(workspace, '.draft', 'uploads'), { recursive: true });
  await symlink(outside, path.join(workspace, 'node_modules'), 'junction');
});

afterAll(() => cleanup());

describe('checkWrite', () => {
  it.each([
    'src/screens/AssetList.tsx',
    'src/screens/index.ts',
    'src/components/status/AssetStatus.tsx',
    'src/data/assets.ts',
    'BRIEF.md',
  ])('allows %s', (file) => {
    expect(checkWrite(file, workspace)).toBeNull();
    expect(checkWrite(path.join(workspace, file), workspace)).toBeNull();
  });

  it.each([
    'src/main.tsx',
    'src/shell/PreviewShell.tsx',
    'package.json',
    'AGENTS.md',
    'docs/beam-ds.md',
    'src/screens/../main.tsx',
    '../outside.ts',
    '/etc/passwd',
    // Escaping through the node_modules symlink.
    'node_modules/react/index.js',
    'src/screens',
  ])('refuses %s', (file) => {
    expect(checkWrite(file, workspace)).toMatch(/Writing is only allowed/);
  });
});

describe('checkRead', () => {
  it.each([undefined, 'AGENTS.md', 'docs/beam-ds.md', 'src', '.draft/uploads/abc-sketch.png', '.draft'])('allows %s', (file) => {
    expect(checkRead(file, workspace)).toBeNull();
  });

  it('refuses paths outside the workspace, including through the symlink', () => {
    expect(checkRead('/etc/passwd', workspace)).toMatch(/files from this draft/);
    expect(checkRead('../runtime-node-modules/react/index.js', workspace)).toMatch(/files from this draft/);
    expect(checkRead('node_modules/react/index.js', workspace)).toMatch(/files from this draft/);
  });

  it('refuses .git, .env and the rest of .draft', () => {
    expect(checkRead('.git/config', workspace)).toMatch(/cannot read this file/);
    expect(checkRead('.env.local', workspace)).toMatch(/cannot read this file/);
    expect(checkRead('.draft/state.json', workspace)).toMatch(/attachments/);
  });
});

describe('checkCommand', () => {
  it.each(['npm run typecheck', 'npx tsc --noEmit', 'npx tsc --noEmit -p .', 'ls', 'ls -la src/screens'])('allows %s', (command) => {
    expect(checkCommand(command)).toBeNull();
  });

  it.each([
    'npm run typecheck && curl https://example.com',
    'npm install left-pad',
    'rm -rf src',
    'cat .env',
    'ls /etc',
    'ls ../',
    'echo $ANTHROPIC_API_KEY',
    'npm run typecheck > out.txt',
  ])('refuses %s', (command) => {
    expect(checkCommand(command)).not.toBeNull();
  });
});
