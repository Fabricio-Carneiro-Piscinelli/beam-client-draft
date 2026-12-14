import { randomBytes, randomUUID } from 'node:crypto';

/** Short id for drafts: it shows up in URLs and folder names. */
export const shortId = (): string => randomBytes(6).toString('hex');

export const uuid = (): string => randomUUID();

export const nowIso = (): string => new Date().toISOString();
