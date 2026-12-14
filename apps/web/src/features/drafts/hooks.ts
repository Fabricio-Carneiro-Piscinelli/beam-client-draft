import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CreateDraftRequest } from '@beam/contracts';
import { draftsApi } from './api';
import { draftKeys } from './queries';

export function useCreateDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateDraftRequest) => draftsApi.create(body),
    onSuccess: (draft) => {
      queryClient.setQueryData(draftKeys.detail(draft.id), draft);
      void queryClient.invalidateQueries({ queryKey: draftKeys.all, exact: true });
    },
  });
}
