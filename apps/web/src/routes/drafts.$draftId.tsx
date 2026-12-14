import { createFileRoute, notFound, stripSearchParams } from '@tanstack/react-router';
import { z } from 'zod';
import { NotFoundPage } from '../app/NotFoundPage';
import { draftQuery } from '../features/drafts/queries';
import { StudioPage } from '../features/studio/StudioPage';
import { messagesQuery } from '../features/studio/queries';
import { CANVAS_TABS, DEVICES } from '../features/studio/search';
import { ApiError } from '../shared/api/http';

const search = z.object({
  tab: z.enum(CANVAS_TABS).default('screens').catch('screens'),
  device: z.enum(DEVICES).default('desktop').catch('desktop'),
});

export const Route = createFileRoute('/drafts/$draftId')({
  validateSearch: search,
  search: { middlewares: [stripSearchParams({ tab: 'screens', device: 'desktop' })] },
  staticData: { layout: 'flush' },
  // Switching tab or device does not reload the draft.
  loaderDeps: () => ({}),
  loader: async ({ context: { queryClient }, params: { draftId } }) => {
    try {
      await queryClient.ensureQueryData(draftQuery(draftId));
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) throw notFound();
      throw error;
    }
    void queryClient.prefetchQuery(messagesQuery(draftId));
  },
  component: StudioPage,
  notFoundComponent: () => (
    <div className="p-10">
      <NotFoundPage title="Draft not found" description="It may have been deleted. Go back to the list and open another one." />
    </div>
  ),
});
