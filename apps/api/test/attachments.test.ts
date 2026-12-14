import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { attachmentsPrompt, decodeAttachments, saveAttachments } from '../src/features/attachments/attachments.ts';
import { UnprocessableError } from '../src/shared/errors.ts';
import { tempDir } from './helpers.ts';

let workspace: string;
let cleanup: () => Promise<void>;
beforeAll(async () => ({ dir: workspace, cleanup } = await tempDir()));
afterAll(() => cleanup());

const png = { name: '../../white board.png', contentType: 'image/png', data: Buffer.from('fake-png').toString('base64') };

describe('attachments', () => {
  it('refuses unsupported types, invalid base64 and large files', () => {
    expect(() => decodeAttachments([{ ...png, contentType: 'application/x-sh' }])).toThrow(UnprocessableError);
    expect(() => decodeAttachments([{ ...png, data: 'not base64!' }])).toThrow(/Corrupted/);
    const big = Buffer.alloc(5_000_001).toString('base64');
    expect(() => decodeAttachments([{ ...png, data: big }])).toThrow(/is over 5 MB/);
  });

  it('saves to .draft/uploads with a safe name and builds the prompt with the paths', async () => {
    const [saved] = await saveAttachments(workspace, decodeAttachments([png]));
    expect(saved!.path).toMatch(/^\.draft\/uploads\/[a-f0-9]{8}-white-board\.png$/);
    expect(await readFile(path.join(workspace, saved!.path), 'utf8')).toBe('fake-png');

    const prompt = attachmentsPrompt('Bookings screen', [saved!]);
    expect(prompt).toContain('Bookings screen');
    expect(prompt).toContain(saved!.path);
    expect(attachmentsPrompt('', [saved!])).toMatch(/^Use the attached files/);
  });
});
