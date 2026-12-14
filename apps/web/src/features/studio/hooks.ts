import { useEffect, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Draft, Message, SendMessageRequest } from '@beam/contracts';
import { draftKeys, isBusy } from '../drafts/queries';
import { studioApi } from './api';

export function useRebuildPreview(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => studioApi.rebuild(id),
    onSuccess: (draft) => {
      // It comes back as "working": the detail polling follows it until the preview is out.
      queryClient.setQueryData<Draft>(draftKeys.detail(id), draft);
    },
  });
}

export function useSendMessage(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SendMessageRequest) => studioApi.send(id, body),
    onSuccess: (message) => {
      queryClient.setQueryData<Message[]>(draftKeys.messages(id), (current = []) =>
        current.some((item) => item.id === message.id) ? current : [...current, message],
      );
      // The API has already marked the draft as "working": the detail reloads and polling starts.
      void queryClient.invalidateQueries({ queryKey: draftKeys.detail(id), exact: true });
    },
  });
}

/** When the agent finishes, polling stops: fetch messages, scope and list one last time. */
export function useRefreshWhenSettled(draft: Draft) {
  const queryClient = useQueryClient();
  const wasBusy = useRef(isBusy(draft));

  useEffect(() => {
    const busy = isBusy(draft);
    if (wasBusy.current && !busy) {
      void queryClient.invalidateQueries({ queryKey: draftKeys.messages(draft.id) });
      void queryClient.invalidateQueries({ queryKey: draftKeys.brief(draft.id) });
      void queryClient.invalidateQueries({ queryKey: draftKeys.all, exact: true });
    }
    wasBusy.current = busy;
  }, [draft, queryClient]);
}
