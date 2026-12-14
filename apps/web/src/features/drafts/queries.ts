import { queryOptions } from '@tanstack/react-query';
import type { Draft } from '@beam/contracts';
import { draftsApi } from './api';

export const draftKeys = {
  all: ['drafts'] as const,
  detail: (id: string) => ['drafts', id] as const,
  messages: (id: string) => ['drafts', id, 'messages'] as const,
  brief: (id: string) => ['drafts', id, 'brief'] as const,
};

export const isBusy = (draft: Pick<Draft, 'status'> | undefined) =>
  draft?.status === 'provisioning' || draft?.status === 'working';

/** While something runs, the API is polled every 1.5 s (the contract is polling-based, like the reference one). */
export const POLL_MS = 1500;

/** Draft list; keeps polling while any draft is in progress. */
export const draftsQuery = () =>
  queryOptions({
    queryKey: draftKeys.all,
    queryFn: draftsApi.list,
    refetchInterval: (query) => (query.state.data?.some(isBusy) ? POLL_MS * 2 : false),
  });

/** One draft; polls every 1.5 s while the agent works. */
export const draftQuery = (id: string) =>
  queryOptions({
    queryKey: draftKeys.detail(id),
    queryFn: () => draftsApi.get(id),
    refetchInterval: (query) => (isBusy(query.state.data) ? POLL_MS : false),
  });

export const healthQuery = () => queryOptions({ queryKey: ['health'], queryFn: draftsApi.health, staleTime: 60_000 });
