import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { readJson, writeJsonAtomic } from '../src/shared/json-file.ts';
import { tempDir } from './helpers.ts';

let cleanup: () => Promise<void> = async () => undefined;

afterEach(async () => {
  await cleanup();
});

describe('writeJsonAtomic', () => {
  it('handles concurrent writes to the same file without leftover temp files', async () => {
    const { dir, cleanup: remove } = await tempDir();
    cleanup = remove;
    const file = path.join(dir, 'state.json');

    await Promise.all(Array.from({ length: 20 }, (_, index) => writeJsonAtomic(file, { index })));

    const saved = await readJson<{ index: number }>(file);
    expect(saved?.index).toBeGreaterThanOrEqual(0);
    expect(await readdir(dir)).toEqual(['state.json']);
  });
});
