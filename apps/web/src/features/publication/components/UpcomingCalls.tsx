import { Link } from '@tanstack/react-router';
import type { Draft } from '@beam/contracts';
import { Card, Icon, Text } from '@beam/ds';
import { CalendarCheck } from '@beam/ds/icons';
import { formatShortDay, formatTimeRange, isUpcoming } from '../time';

/** Upcoming calls with Beam, in the order they happen. Hidden when there are none. */
export function UpcomingCalls({ drafts }: { drafts: Draft[] }) {
  const calls = drafts
    .filter((draft) => isUpcoming(draft.meeting))
    .sort((a, b) => a.meeting!.start.localeCompare(b.meeting!.start));
  if (calls.length === 0) return null;

  return (
    <Card title="Upcoming calls with Beam" meta={calls.length} icon={CalendarCheck}>
      <ul className="-mx-4 -mb-4 divide-y divide-line-subtle overflow-hidden rounded-b-lg border-t border-line-subtle">
        {calls.map((draft) => {
          const meeting = draft.meeting!;
          return (
            <li key={draft.id}>
              <Link
                to="/published/$draftId"
                params={{ draftId: draft.id }}
                className="grid grid-cols-[120px_minmax(0,1fr)_auto] items-center gap-4 px-4 py-2.5 no-underline hover:bg-surface-muted"
              >
                <span className="flex flex-col">
                  <Text size="sm" weight="medium" tone="heading">
                    {formatShortDay(meeting.start)}
                  </Text>
                  <Text size="sm" tone="muted" className="tabular-nums">
                    {formatTimeRange(meeting.start, meeting.end)}
                  </Text>
                </span>
                <span className="flex min-w-0 flex-col">
                  <Text weight="medium" tone="heading" truncate>
                    {draft.name}
                  </Text>
                  <Text size="sm" tone="subtle" truncate>
                    {[draft.client, `${meeting.contact.name} · ${meeting.contact.email}`].filter(Boolean).join(' · ')}
                  </Text>
                </span>
                <Icon icon={CalendarCheck} tone="muted" />
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
