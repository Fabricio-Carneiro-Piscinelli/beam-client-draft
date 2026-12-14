import type { Draft, PublishedDraft, PublishRequest, SchedulingSlots } from '@beam/contracts';
import { deleteJson, http, postJson } from '../../shared/api/http';

export const publicationApi = {
  /** Free slots; with the draft, includes the slot it already has (to keep it when publishing again). */
  slots: (draftId?: string) => http<SchedulingSlots>(`/scheduling/slots${draftId ? `?draft=${encodeURIComponent(draftId)}` : ''}`),
  publish: (id: string, body: PublishRequest) => postJson<Draft>(`/drafts/${id}/publication`, body),
  cancelMeeting: (id: string) => deleteJson<Draft>(`/drafts/${id}/meeting`),
  published: (id: string) => http<PublishedDraft>(`/drafts/${id}/publication`),
};

/** The call's .ics invite (the browser downloads it). */
export const inviteUrl = (id: string) => `/api/drafts/${id}/meeting.ics`;

/** The version delivered to Beam, served sandboxed like the preview. */
export const publishedPreviewUrl = (id: string, version: string) => `/api/drafts/${id}/published/?v=${encodeURIComponent(version)}`;
