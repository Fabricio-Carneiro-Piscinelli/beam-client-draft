import { useSuspenseQuery } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import { Banner, buttonClasses, Heading, Icon, Tabs, Tag, Text } from '@beam/ds';
import { ArrowLeft, FileCheck, FileText, MonitorSmartphone } from '@beam/ds/icons';
import { fromNow, formatDateTime } from '../../shared/lib/format';
import { Markdown } from '../../shared/ui/Markdown';
import { draftQuery } from '../drafts/queries';
import type { CanvasTab } from '../studio/search';
import { publishedPreviewUrl } from './api';
import { MeetingCard } from './components/MeetingCard';
import { publishedQuery } from './queries';

const route = getRouteApi('/published/$draftId');

/** What Beam received: the screens and scope frozen at publishing time, and the scheduled call. Read-only. */
export function PublishedPage() {
  const { draftId } = route.useParams();
  const { tab } = route.useSearch();
  const navigate = route.useNavigate();
  const {
    data: { draft: delivered, brief },
  } = useSuspenseQuery(publishedQuery(draftId));
  // The live draft, to flag whether the screens changed after publishing.
  const { data: live } = useSuspenseQuery(draftQuery(draftId));
  const publication = live.publication ?? delivered.publication!;
  const changed = Boolean(live.previewVersion && live.previewVersion !== publication.version);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex min-h-14 items-center gap-3 border-b border-line-subtle bg-surface py-2 pr-5 pl-3">
        <Link
          to="/drafts/$draftId"
          params={{ draftId }}
          className={buttonClasses({ variant: 'ghost', size: 'sm' })}
          aria-label="Back to the draft"
          title="Back to the draft"
        >
          <Icon icon={ArrowLeft} tone="inherit" />
        </Link>
        <div className="flex min-w-0 items-baseline gap-2">
          <Heading level={3} as="h1" className="truncate">
            {live.name}
          </Heading>
          {live.client && (
            <Text as="span" size="sm" tone="subtle" truncate>
              {live.client}
            </Text>
          )}
        </div>
        <Tag tone="blue" icon={FileCheck}>
          <span title={formatDateTime(publication.publishedAt)}>Published {fromNow(publication.publishedAt)}</span>
        </Tag>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-1">
        <section className="flex min-h-0 min-w-0 flex-col bg-surface-canvas" aria-label="Publication">
          <div className="flex min-h-12 items-end border-b border-line-subtle bg-surface px-5 pt-2">
            <Tabs<CanvasTab>
              variant="underline"
              label="View"
              className="shadow-none"
              value={tab}
              onChange={(next) => void navigate({ search: { tab: next }, replace: true })}
              items={[
                { id: 'screens', label: 'Screens', icon: MonitorSmartphone },
                { id: 'brief', label: 'Scope', icon: FileText },
              ]}
            />
          </div>
          {changed && (
            <div className="px-5 pt-4">
              <Banner tone="info">
                The screens changed in the Studio after this publication. Beam keeps seeing the version below until the next publication.
              </Banner>
            </div>
          )}
          {tab === 'screens' ? (
            <div className="flex min-h-0 flex-1 p-5">
              <div className="h-full min-h-[480px] w-full overflow-hidden rounded-lg border border-line bg-surface shadow-md">
                <iframe
                  title={`Published screens of ${live.name}`}
                  src={publishedPreviewUrl(draftId, publication.version)}
                  sandbox="allow-scripts allow-forms allow-modals"
                  className="block size-full border-0"
                />
              </div>
            </div>
          ) : (
            <div className="min-h-0 flex-1 overflow-y-auto px-8 py-6">
              <article className="mx-auto flex max-w-205 flex-col gap-5 rounded-lg border border-line-subtle bg-surface px-8 py-6">
                <Text size="sm" tone="subtle">
                  Scope as it was when published, {formatDateTime(publication.publishedAt)}.
                </Text>
                {brief.content ? <Markdown>{brief.content}</Markdown> : <Text tone="muted">The scope was empty.</Text>}
              </article>
            </div>
          )}
        </section>

        <aside className="overflow-y-auto border-t border-line-subtle bg-surface p-6 lg:border-t-0 lg:border-l" aria-label="Call with Beam">
          <MeetingCard draft={live} />
        </aside>
      </div>
    </div>
  );
}
