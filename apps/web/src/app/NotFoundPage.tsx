import { Link } from '@tanstack/react-router';
import { buttonClasses, EmptyState, Icon } from '@beam/ds';
import { ArrowLeft, SearchX } from '@beam/ds/icons';

export function NotFoundPage({ title = 'Page not found', description }: { title?: string; description?: string }) {
  return (
    <EmptyState
      icon={SearchX}
      title={title}
      description={description ?? 'The address does not exist or the item was removed.'}
      action={
        <Link to="/" className={buttonClasses()}>
          <Icon icon={ArrowLeft} tone="inherit" />
          Back to drafts
        </Link>
      }
    />
  );
}
