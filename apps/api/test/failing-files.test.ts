import { describe, expect, it } from 'vitest';
import { failingFiles } from '../src/features/checks/checks.ts';
import { isAgentOwned } from '../src/features/drafts/workspace.ts';

describe('files named in check errors', () => {
  it('reads the tsc and esbuild locations', () => {
    const files = failingFiles({
      typecheck: [
        "src/shell/PreviewShell.tsx(3,19): error TS2305: Module '\"@beam/ds\"' has no exported member 'BeamLogo'.",
        "src/screens/Assets.tsx(12,7): error TS2322: Type 'string' is not assignable to type 'number'.",
        '  Continuation of the previous message, no location.',
      ].join('\n'),
      build: [
        'X [ERROR] No matching export in "node_modules/@beam/ds/src/index.ts" for import "BeamLogo"',
        '',
        '    src/shell/PreviewShell.tsx:3:19:',
        "      3 │ import { BeamLogo } from '@beam/ds';",
      ].join('\n'),
    });
    expect(files?.sort()).toEqual(['src/screens/Assets.tsx', 'src/shell/PreviewShell.tsx']);
  });

  it('returns null when a failure names no file', () => {
    expect(failingFiles({ typecheck: 'src/screens/A.tsx(1,1): error TS1005', build: 'Tailwind: unexpected error' })).toBeNull();
  });

  it('separates what belongs to the agent from what belongs to the Studio', () => {
    expect(['src/screens/Assets.tsx', 'src/components/Status.tsx', 'src/data/assets.ts', 'BRIEF.md'].every(isAgentOwned)).toBe(true);
    expect(['src/shell/PreviewShell.tsx', 'src/main.tsx', 'src/styles.css', 'AGENTS.md', 'src/screens-old/A.tsx', 'node_modules/@beam/ds/src/index.ts'].some(isAgentOwned)).toBe(false);
  });
});
