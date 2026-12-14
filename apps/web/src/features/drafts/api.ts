import type { CreateDraftRequest, Draft, HealthResponse } from '@beam/contracts';
import { http, postJson } from '../../shared/api/http';

export const draftsApi = {
  list: () => http<Draft[]>('/drafts'),
  get: (id: string) => http<Draft>(`/drafts/${id}`),
  create: (body: CreateDraftRequest) => postJson<Draft>('/drafts', body),
  health: () => http<HealthResponse>('/health'),
};
