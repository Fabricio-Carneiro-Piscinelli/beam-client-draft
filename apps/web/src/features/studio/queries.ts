import { queryOptions } from '@tanstack/react-query';
import { draftKeys, POLL_MS } from '../drafts/queries';
import { studioApi } from './api';

/** The draft conversation; with `busy`, polls while the agent works. */
export const messagesQuery = (id: string, busy = false) =>
  queryOptions({
    queryKey: draftKeys.messages(id),
    queryFn: () => studioApi.messages(id),
    refetchInterval: busy ? POLL_MS : false,
  });

/** The draft BRIEF.md (the scope for Beam). */
export const briefQuery = (id: string, busy = false) =>
  queryOptions({
    queryKey: draftKeys.brief(id),
    queryFn: () => studioApi.brief(id),
    refetchInterval: busy ? POLL_MS * 2 : false,
  });
