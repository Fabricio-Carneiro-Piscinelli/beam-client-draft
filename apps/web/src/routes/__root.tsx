import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext } from '@tanstack/react-router';
import { AppLayout } from '../app/AppLayout';
import { NotFoundPage } from '../app/NotFoundPage';
import { healthQuery } from '../features/drafts/queries';

export interface RouterContext {
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterContext>()({
  // API health (is the Anthropic key configured?) without blocking navigation.
  loader: ({ context }) => void context.queryClient.prefetchQuery(healthQuery()),
  component: AppLayout,
  notFoundComponent: () => <NotFoundPage />,
});
