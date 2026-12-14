import { useQueryErrorResetBoundary } from '@tanstack/react-query';
import { useRouter, type ErrorComponentProps } from '@tanstack/react-router';
import { useEffect } from 'react';
import { Banner, Button } from '@beam/ds';
import { RotateCw } from '@beam/ds/icons';

/** A loader or render error in a route: shows the message and retries (route and queries). */
export function RouteError({ error }: ErrorComponentProps) {
  const router = useRouter();
  const queryErrors = useQueryErrorResetBoundary();

  useEffect(() => queryErrors.reset(), [queryErrors]);

  return (
    <div className="p-10">
      <Banner
        tone="negative"
        title="Something went wrong"
        actions={
          <Button size="sm" icon={RotateCw} onClick={() => void router.invalidate()}>
            Try again
          </Button>
        }
      >
        {error instanceof Error ? error.message : String(error)}
      </Banner>
    </div>
  );
}
