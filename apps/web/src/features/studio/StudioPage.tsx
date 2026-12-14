import { useState } from 'react';
import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import { buttonClasses, Heading, Icon, Tabs, Text } from '@beam/ds';
import { ArrowLeft, FileText, MonitorSmartphone } from '@beam/ds/icons';
import { DraftStatus } from '../drafts/components/DraftStatus';
import { draftQuery, healthQuery } from '../drafts/queries';
import { PublicationControl } from '../publication/components/PublicationControl';
import { BriefPane } from './components/BriefPane';
import { ChatPanel } from './components/ChatPanel';
import { PhaseBar } from './components/PhaseBar';
import { PreviewPane, PreviewToolbar } from './components/PreviewPane';
import { useRefreshWhenSettled } from './hooks';
import type { CanvasTab } from './search';

const route = getRouteApi('/drafts/$draftId');

export function StudioPage() {
  const { draftId } = route.useParams();
  const { tab, device } = route.useSearch();
  const navigate = route.useNavigate();
  const { data: draft } = useSuspenseQuery(draftQuery(draftId));
  const health = useQuery(healthQuery());
  const [reloadKey, setReloadKey] = useState(0);
  useRefreshWhenSettled(draft);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex min-h-14 items-center gap-3 border-b border-line-subtle bg-surface py-2 pr-5 pl-3">
        <Link to="/" className={buttonClasses({ variant: 'ghost', size: 'sm' })} aria-label="Back to drafts" title="Back to drafts">
          <Icon icon={ArrowLeft} tone="inherit" />
        </Link>
        <div className="flex min-w-0 items-baseline gap-2">
          <Heading level={3} as="h1" className="truncate">
            {draft.name}
          </Heading>
          {draft.client && (
            <Text as="span" size="sm" tone="subtle" truncate>
              {draft.client}
            </Text>
          )}
        </div>
        <DraftStatus draft={draft} />
        <div className="ml-auto flex items-center gap-4">
          <PhaseBar draft={draft} />
          <PublicationControl draft={draft} />
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-2 lg:grid-cols-[minmax(340px,420px)_minmax(0,1fr)] lg:grid-rows-1">
        <section
          className="flex min-h-0 flex-col border-b border-line-subtle bg-surface lg:border-r lg:border-b-0"
          aria-label="Conversation with the agent"
        >
          <ChatPanel draft={draft} agentConfigured={health.data?.agentConfigured ?? true} />
        </section>

        <section className="flex min-h-0 min-w-0 flex-col bg-surface-canvas" aria-label="Draft">
          <div className="flex min-h-12 items-end justify-between gap-4 border-b border-line-subtle bg-surface px-5 pt-2">
            <Tabs<CanvasTab>
              variant="underline"
              label="View"
              className="shadow-none"
              value={tab}
              onChange={(next) => void navigate({ search: (previous) => ({ ...previous, tab: next }), replace: true })}
              items={[
                { id: 'screens', label: 'Screens', icon: MonitorSmartphone },
                { id: 'brief', label: 'Scope', icon: FileText },
              ]}
            />
            {tab === 'screens' && (
              <div className="pb-2">
                <PreviewToolbar
                  draft={draft}
                  device={device}
                  onDeviceChange={(next) => void navigate({ search: (previous) => ({ ...previous, device: next }), replace: true })}
                  onReload={() => setReloadKey((key) => key + 1)}
                />
              </div>
            )}
          </div>
          {tab === 'screens' ? <PreviewPane draft={draft} device={device} reloadKey={reloadKey} /> : <BriefPane draft={draft} />}
        </section>
      </div>
    </div>
  );
}
