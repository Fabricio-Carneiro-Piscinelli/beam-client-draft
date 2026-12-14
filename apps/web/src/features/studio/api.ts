import type { Brief, Draft, Message, SendMessageRequest } from '@beam/contracts';
import { http, postJson } from '../../shared/api/http';

export const studioApi = {
  messages: (id: string) => http<Message[]>(`/drafts/${id}/messages`),
  send: (id: string, body: SendMessageRequest) => postJson<Message>(`/drafts/${id}/messages`, body),
  brief: (id: string) => http<Brief>(`/drafts/${id}/brief`),
  /** Typecheck, build and preview again, without the agent. */
  rebuild: (id: string) => postJson<Draft>(`/drafts/${id}/rebuild`, {}),
};

/** An image sent by the client (attachment or sketch). `path` is the AttachmentInfo one: .draft/uploads/<name>. */
export const uploadUrl = (id: string, path: string) => `/api/drafts/${id}/uploads/${encodeURIComponent(path.split('/').pop() ?? '')}`;

/** URL of the preview served by the API. The version in the query string makes the iframe reload on every publish. */
export const previewUrl = (id: string, version: string) => `/api/drafts/${id}/preview/?v=${encodeURIComponent(version)}`;
