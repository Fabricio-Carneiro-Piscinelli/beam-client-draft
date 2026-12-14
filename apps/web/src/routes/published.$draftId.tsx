import { createFileRoute, notFound, stripSearchParams } from '@tanstack/react-router';
import { z } from 'zod';
import { NotFoundPage } from '../app/NotFoundPage';
import { draftQuery } from '../features/drafts/queries';
import { PublishedPage } from '../features/publication/PublishedPage';
import { publishedQuery } from '../features/publication/queries';
import { CANVAS_TABS } from '../features/studio/search';
import { ApiError } from '../shared/api/http';

const search = z.object({
  tab: z.enum(CANVAS_TABS).default('screens').catch('screens'),
});

export const Route = createFileRoute('/published/$draftId')({
  validateSearch: search,
  search: { middlewares: [stripSearchParams({ tab: 'screens' })] },
  staticData: { layout: 'flush' },
  loaderDeps: () => ({}),
  loader: async ({ context: { queryClient }, params: { draftId } }) => {
    try {
      await Promise.all([queryClient.ensureQueryData(publishedQuery(draftId)), queryClient.ensureQueryData(draftQuery(draftId))]);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) throw notFound();
      throw error;
    }
  },
  component: PublishedPage,
  notFoundComponent: () => (
    <div className="p-10">
      <NotFoundPage title="Nothing published" description="This draft has not been published to Beam yet, or it does not exist." />
    </div>
  ),
});
