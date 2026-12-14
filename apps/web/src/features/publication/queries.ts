import { queryOptions } from '@tanstack/react-query';
import { publicationApi } from './api';

export const publicationKeys = {
  slots: (draftId: string) => ['scheduling', 'slots', draftId] as const,
  published: (id: string) => ['drafts', id, 'publication'] as const,
};

/** The Beam schedule as seen by a draft. Short-lived: someone else can book at any time. */
export const slotsQuery = (draftId: string) =>
  queryOptions({
    queryKey: publicationKeys.slots(draftId),
    queryFn: () => publicationApi.slots(draftId),
    staleTime: 20_000,
  });

export const publishedQuery = (id: string) =>
  queryOptions({
    queryKey: publicationKeys.published(id),
    queryFn: () => publicationApi.published(id),
  });
