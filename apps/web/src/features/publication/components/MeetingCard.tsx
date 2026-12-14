import { Link } from '@tanstack/react-router';
import type { Draft } from '@beam/contracts';
import { buttonClasses, EmptyState, Heading, Icon, KeyValueList, Status, Text } from '@beam/ds';
import { CalendarPlus, Download, ExternalLink, Video } from '@beam/ds/icons';
import { inviteUrl } from '../api';
import { describeMeeting, isUpcoming } from '../time';

/** The draft's call: when, with whom and the agenda. */
export function MeetingCard({ draft }: { draft: Draft }) {
  const meeting = draft.meeting;
  if (!meeting) {
    return (
      <EmptyState
        plain
        icon={CalendarPlus}
        title="No call scheduled"
        description="Schedule a call with the Beam team to talk about this draft."
        action={
          <Link to="/drafts/$draftId" params={{ draftId: draft.id }} className={buttonClasses()}>
            Schedule in the Studio
          </Link>
        }
      />
    );
  }

  const upcoming = isUpcoming(meeting);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <Text size="sm" weight="medium" tone="muted">
            Call with Beam
          </Text>
          <Status tone={upcoming ? 'positive' : 'off'}>{upcoming ? 'Scheduled' : 'Already happened'}</Status>
        </div>
        <Heading level={2} as="p">
          {describeMeeting(meeting)}
        </Heading>
      </div>

      <KeyValueList
        items={[
          { label: 'Contact', value: meeting.contact.name },
          { label: 'Email', value: <span className="truncate">{meeting.contact.email}</span> },
          ...(meeting.contact.phone ? [{ label: 'Phone', value: meeting.contact.phone }] : []),
        ]}
      />

      {meeting.notes && (
        <div className="flex flex-col gap-1">
          <Text size="sm" weight="medium" tone="muted">
            Agenda
          </Text>
          <Text className="whitespace-pre-line">{meeting.notes}</Text>
        </div>
      )}

      {upcoming && (
        <div className="flex flex-wrap gap-2">
          <a href={inviteUrl(draft.id)} download className={buttonClasses({ size: 'sm' })}>
            <Icon icon={Download} size={14} tone="inherit" />
            Add to calendar
          </a>
          {meeting.joinUrl && (
            <a href={meeting.joinUrl} target="_blank" rel="noreferrer" className={buttonClasses({ size: 'sm' })}>
              <Icon icon={Video} size={14} tone="inherit" />
              Meeting room
              <Icon icon={ExternalLink} size={12} tone="inherit" />
            </a>
          )}
        </div>
      )}
    </div>
  );
}
