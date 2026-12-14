import { useState } from 'react';
import { useSuspenseQuery, useQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';
import type { Draft } from '@beam/contracts';
import { Banner, Button, DataTable, EmptyState, PageHeader, Tag, Text } from '@beam/ds';
import { CalendarCheck, FileCheck, FileStack, Plus } from '@beam/ds/icons';
import { fromNow } from '../../shared/lib/format';
import { UpcomingCalls } from '../publication/components/UpcomingCalls';
import { describeMeeting, describeMeetingShort, isUpcoming } from '../publication/time';
import { CreateDraftModal } from './components/CreateDraftModal';
import { DraftStatus } from './components/DraftStatus';
import { draftsQuery, healthQuery } from './queries';

const route = getRouteApi('/');

/** Where the draft stands in the conversation with Beam. */
function CallCell({ draft }: { draft: Draft }) {
  if (isUpcoming(draft.meeting)) {
    return (
      <Tag tone="green" icon={CalendarCheck}>
        <span title={describeMeeting(draft.meeting)}>{describeMeetingShort(draft.meeting)}</span>
      </Tag>
    );
  }
  if (draft.meeting) {
    return (
      <Text size="sm" tone="muted">
        Was {describeMeetingShort(draft.meeting)}
      </Text>
    );
  }
  if (draft.publication) {
    return (
      <Tag tone="blue" icon={FileCheck}>
        Published, no call
      </Tag>
    );
  }
  return (
    <Text size="sm" tone="subtle">
      Not published
    </Text>
  );
}

export function DraftsPage() {
  const navigate = route.useNavigate();
  const { data: drafts } = useSuspenseQuery(draftsQuery());
  const health = useQuery(healthQuery());
  const [creating, setCreating] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Drafts"
        subtitle="Each draft is a conversation with the agent, which sketches the screens for the client's need so Beam can build them."
        actions={
          <Button variant="primary" size="lg" icon={Plus} onClick={() => setCreating(true)}>
            New draft
          </Button>
        }
      />

      {health.data && !health.data.agentConfigured && (
        <Banner tone="warning" title="Agent not configured">
          Set ANTHROPIC_API_KEY in the API .env so the agent can design the screens. Drafts can still be created.
        </Banner>
      )}

      <UpcomingCalls drafts={drafts} />

      {/* No drafts: just the invitation to create one; an empty table header says nothing. */}
      {drafts.length === 0 ? (
        <EmptyState
          icon={FileStack}
          title="No drafts yet"
          description="Create a draft and describe the client's need: the agent designs the screens."
          action={
            <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>
              New draft
            </Button>
          }
        />
      ) : (
        <DataTable
          label="Drafts"
          rows={drafts}
          defaultSort={{ key: 'updatedAt', desc: true }}
          onRowClick={(draft) => void navigate({ to: '/drafts/$draftId', params: { draftId: draft.id } })}
          columns={[
            {
              key: 'name',
              header: 'Draft',
              width: 'minmax(0, 2.4fr)',
              sortable: true,
              render: (draft) => (
                <div className="flex min-w-0 flex-col">
                  <Text weight="medium" tone="heading" truncate>
                    {draft.name}
                  </Text>
                  <Text size="sm" tone="subtle" truncate>
                    {draft.client ?? 'No client given'}
                  </Text>
                </div>
              ),
            },
            { key: 'status', header: 'Status', width: 'minmax(0, 1.2fr)', render: (draft) => <DraftStatus draft={draft} /> },
            { key: 'meeting', header: 'Call with Beam', width: 'minmax(0, 1.3fr)', render: (draft) => <CallCell draft={draft} /> },
            {
              key: 'checks',
              header: 'Checks',
              width: 'minmax(0, 1fr)',
              render: (draft) =>
                draft.checksPassed === null ? (
                  <Tag>No screens</Tag>
                ) : draft.checksPassed ? (
                  <Tag tone="green">Ok</Tag>
                ) : (
                  <Tag tone="yellow">Failing</Tag>
                ),
            },
            {
              key: 'updatedAt',
              header: 'Updated',
              width: '140px',
              align: 'end',
              sortable: true,
              render: (draft) => (
                <Text size="sm" tone="muted">
                  {fromNow(draft.updatedAt)}
                </Text>
              ),
            },
          ]}
        />
      )}

      <CreateDraftModal open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}
