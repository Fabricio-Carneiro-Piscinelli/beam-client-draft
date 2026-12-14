import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import type { Draft } from '@beam/contracts';
import { ActionMenu, Banner, Button, buttonClasses, Icon, Modal, Tag, Text } from '@beam/ds';
import { CalendarCheck, CalendarClock, CalendarPlus, CalendarX, Download, FileCheck, Send } from '@beam/ds/icons';
import { isBusy } from '../../drafts/queries';
import { inviteUrl } from '../api';
import { useCancelMeeting } from '../hooks';
import { describeMeeting, describeMeetingShort, isUpcoming } from '../time';
import { ScheduleModal } from './ScheduleModal';

function download(href: string) {
  Object.assign(document.createElement('a'), { href, download: '' }).click();
}

/**
 * Studio header: publish to Beam and schedule the call; afterwards, the scheduled call and what can be
 * done with it. Flags when the screens changed after publishing.
 */
export function PublicationControl({ draft }: { draft: Draft }) {
  const navigate = useNavigate();
  const [scheduling, setScheduling] = useState(false);
  const [canceling, setCanceling] = useState(false);
  const busy = isBusy(draft);
  const meeting = isUpcoming(draft.meeting) ? draft.meeting : null;
  const changed = Boolean(draft.publication && draft.previewVersion && draft.previewVersion !== draft.publication.version);
  const blocked = !draft.previewVersion ? 'There are no screens to publish yet.' : busy ? 'Wait for the agent to finish before publishing.' : undefined;
  const openSchedule = () => setScheduling(true);

  return (
    <>
      {!draft.publication ? (
        <Button variant="primary" size="sm" icon={Send} disabled={Boolean(blocked)} title={blocked} onClick={openSchedule}>
          Publish and schedule a call
        </Button>
      ) : (
        <div className="flex items-center gap-2">
          {meeting ? (
            <Tag tone="green" icon={CalendarCheck}>
              <span title={describeMeeting(meeting)}>Call {describeMeetingShort(meeting)}</span>
            </Tag>
          ) : (
            <Tag tone="blue" icon={FileCheck}>
              Published
            </Tag>
          )}
          {changed && (
            <Button size="sm" disabled={Boolean(blocked)} title="The screens changed after publishing: Beam still sees the previous version." onClick={openSchedule}>
              Publish changes
            </Button>
          )}
          {!meeting && (
            <Button size="sm" icon={CalendarPlus} disabled={Boolean(blocked)} title={blocked} onClick={openSchedule}>
              Schedule a call
            </Button>
          )}
          <ActionMenu
            label="Publication and call"
            items={[
              {
                label: 'See what Beam received',
                icon: FileCheck,
                onSelect: () => void navigate({ to: '/published/$draftId', params: { draftId: draft.id } }),
              },
              ...(meeting
                ? [
                    { label: 'Add to calendar (.ics)', icon: Download, onSelect: () => download(inviteUrl(draft.id)) },
                    { label: 'Reschedule or update', icon: CalendarClock, disabled: Boolean(blocked), onSelect: openSchedule },
                    { label: 'Cancel call', icon: CalendarX, danger: true, onSelect: () => setCanceling(true) },
                  ]
                : []),
            ]}
          />
        </div>
      )}

      {scheduling && <ScheduleModal draft={draft} onClose={() => setScheduling(false)} />}
      {canceling && meeting && <CancelMeetingModal draftId={draft.id} when={describeMeeting(meeting)} onClose={() => setCanceling(false)} />}
    </>
  );
}

function CancelMeetingModal({ draftId, when, onClose }: { draftId: string; when: string; onClose: () => void }) {
  const cancel = useCancelMeeting(draftId);
  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title="Cancel the call?"
      closeLabel="Close"
      footer={
        <>
          <Button onClick={onClose}>Keep the call</Button>
          <Button variant="danger" loading={cancel.isPending} onClick={() => cancel.mutate(undefined, { onSuccess: onClose })}>
            Cancel call
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {cancel.error && <Banner tone="negative">{cancel.error.message}</Banner>}
        <Text>
          The call on <strong className="font-semibold text-fg-heading">{when}</strong> comes off the schedule and the Beam
          team is notified.
        </Text>
        <Text tone="muted">The publication stays: Beam still sees the screens and the scope. You can schedule another call whenever you like.</Text>
        <Link to="/published/$draftId" params={{ draftId }} className={buttonClasses({ variant: 'link' })} onClick={onClose}>
          <Icon icon={FileCheck} size={14} tone="inherit" />
          See what Beam received
        </Link>
      </div>
    </Modal>
  );
}
