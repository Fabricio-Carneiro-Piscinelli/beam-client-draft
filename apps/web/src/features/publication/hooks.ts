import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import type { Draft, PublishRequest } from '@beam/contracts';
import { ApiError } from '../../shared/api/http';
import { draftKeys } from '../drafts/queries';
import { publicationApi } from './api';
import { publicationKeys } from './queries';

/** After publishing or canceling: the draft, the list, the conversation (chat notice), the publication and the schedule changed. */
function refresh(queryClient: QueryClient, draft: Draft) {
  queryClient.setQueryData<Draft>(draftKeys.detail(draft.id), draft);
  void queryClient.invalidateQueries({ queryKey: draftKeys.all, exact: true });
  void queryClient.invalidateQueries({ queryKey: draftKeys.messages(draft.id) });
  void queryClient.invalidateQueries({ queryKey: publicationKeys.published(draft.id) });
  void queryClient.invalidateQueries({ queryKey: ['scheduling'] });
}

export function usePublish(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: PublishRequest) => publicationApi.publish(id, body),
    onSuccess: (draft) => refresh(queryClient, draft),
    onError: (error) => {
      // Slot taken by someone else while the modal was open: the schedule comes back refreshed.
      if (error instanceof ApiError && error.status === 409) void queryClient.invalidateQueries({ queryKey: ['scheduling'] });
    },
  });
}

export function useCancelMeeting(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => publicationApi.cancelMeeting(id),
    onSuccess: (draft) => refresh(queryClient, draft),
  });
}
