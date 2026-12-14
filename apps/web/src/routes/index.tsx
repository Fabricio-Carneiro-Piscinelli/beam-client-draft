import { createFileRoute } from '@tanstack/react-router';
import { DraftsPage } from '../features/drafts/DraftsPage';
import { draftsQuery } from '../features/drafts/queries';

export const Route = createFileRoute('/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(draftsQuery()),
  component: DraftsPage,
});
