import { ALLOWED_ATTACHMENT_TYPES, MAX_ATTACHMENT_BYTES, MAX_ATTACHMENTS, type AttachmentUpload } from '@beam/contracts';

export const ATTACHMENT_ACCEPT = [...ALLOWED_ATTACHMENT_TYPES, '.md', '.csv'].join(',');

/** Type accepted by the API; some browsers do not report a type for .md and .csv. */
function contentTypeOf(file: File): string {
  if (file.type) return file.type;
  if (file.name.endsWith('.md')) return 'text/markdown';
  if (file.name.endsWith('.csv')) return 'text/csv';
  return 'application/octet-stream';
}

/** Returns the reason for the refusal or null. */
export function validateFiles(current: File[], added: File[]): string | null {
  if (current.length + added.length > MAX_ATTACHMENTS) return `Send at most ${MAX_ATTACHMENTS} files per message.`;
  for (const file of added) {
    if (!(ALLOWED_ATTACHMENT_TYPES as readonly string[]).includes(contentTypeOf(file))) {
      return `${file.name}: send images, PDF, text, CSV or JSON.`;
    }
    if (file.size > MAX_ATTACHMENT_BYTES) return `${file.name} is over ${MAX_ATTACHMENT_BYTES / 1_000_000} MB.`;
  }
  return null;
}

export async function toAttachment(file: File): Promise<AttachmentUpload> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }
  return { name: file.name, contentType: contentTypeOf(file), data: btoa(binary) };
}
