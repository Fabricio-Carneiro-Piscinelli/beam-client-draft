import { QueryClient } from '@tanstack/react-query';
import { createRouter } from '@tanstack/react-router';
import { Spinner } from '@beam/ds';
import { ApiError } from '../shared/api/http';
import { routeTree } from '../routeTree.gen';
import { NotFoundPage } from './NotFoundPage';
import { RouteError } from './RouteError';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5_000,
      refetchOnWindowFocus: false,
      // A 4xx does not get better with a retry.
      retry: (failures, error) => !(error instanceof ApiError && error.status < 500) && failures < 2,
    },
  },
});

export const router = createRouter({
  routeTree,
  context: { queryClient },
  // The cache belongs to TanStack Query; the router only fires the loaders (and preloads on link hover).
  defaultPreload: 'intent',
  defaultPreloadStaleTime: 0,
  scrollRestoration: true,
  defaultPendingComponent: () => (
    <div className="grid flex-1 place-items-center p-10 text-fg-muted">
      <Spinner size="lg" label="Loading" />
    </div>
  ),
  defaultErrorComponent: RouteError,
  defaultNotFoundComponent: () => <NotFoundPage />,
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
  interface StaticDataRouteOption {
    /** flush: the route takes the whole main area, without the AppShell padding (Studio). */
    layout?: 'flush';
  }
}
