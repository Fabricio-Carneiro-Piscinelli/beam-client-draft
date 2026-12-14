import { useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { Link } from '@tanstack/react-router';
import { z } from 'zod';
import type { Draft, Meeting } from '@beam/contracts';
import { Banner, Button, buttonClasses, Heading, Icon, Modal, Text, TextArea, TextField } from '@beam/ds';
import { CalendarCheck, Download, ExternalLink, Video } from '@beam/ds/icons';
import { fieldError } from '../../../shared/lib/form';
import { inviteUrl } from '../api';
import { usePublish } from '../hooks';
import { describeMeeting, isUpcoming } from '../time';
import { SlotPicker } from './SlotPicker';

/** Same rules as the API (publication.routes.ts). */
const schema = z.object({
  slot: z.string().min(1, 'Pick a time.'),
  name: z.string().trim().min(2, 'Enter your name.').max(80, 'Use up to 80 characters.'),
  email: z.string().trim().max(120, 'Use up to 120 characters.').pipe(z.email('Enter a valid email.')),
  phone: z
    .string()
    .trim()
    .max(30, 'Use up to 30 characters.')
    .refine((value) => value === '' || /^\+?[\d\s().-]{8,}$/.test(value), 'Use only digits, spaces, +, -, . and parentheses.'),
  notes: z.string().trim().max(2000, 'Use up to 2,000 characters.'),
});

/**
 * Publishes the current draft version to Beam and schedules (or reschedules) the call with the team. Mounted
 * only when open: each opening starts from the draft's current state.
 */
export function ScheduleModal({ draft, onClose }: { draft: Draft; onClose: () => void }) {
  const publish = usePublish(draft.id);
  // The call as of when the modal opened: after publishing, the draft already comes back with the new call.
  const [current] = useState(() => (isUpcoming(draft.meeting) ? draft.meeting : null));
  const [done, setDone] = useState<{ meeting: Meeting; kept: boolean } | null>(null);

  const form = useForm({
    defaultValues: {
      slot: current?.start ?? '',
      name: current?.contact.name ?? '',
      email: current?.contact.email ?? '',
      phone: current?.contact.phone ?? '',
      notes: current?.notes ?? '',
    },
    validators: { onChange: schema, onSubmit: schema },
    onSubmit: async ({ value }) => {
      try {
        const published = await publish.mutateAsync({
          slot: value.slot,
          contact: { name: value.name.trim(), email: value.email.trim(), phone: value.phone.trim() || undefined },
          notes: value.notes.trim() || undefined,
        });
        if (published.meeting) setDone({ meeting: published.meeting, kept: published.meeting.start === current?.start });
      } catch {
        // The error shows in the Banner (publish.error); the choice and the details stay to try again.
      }
    },
  });

  if (done) {
    return (
      <Modal
        open
        onClose={onClose}
        title={done.kept ? 'Publication updated' : current ? 'Call rescheduled' : 'Call scheduled'}
        closeLabel="Close"
        footer={
          <>
            <a href={inviteUrl(draft.id)} download className={buttonClasses()}>
              <Icon icon={Download} tone="inherit" />
              Add to calendar
            </a>
            <Link to="/published/$draftId" params={{ draftId: draft.id }} className={buttonClasses()} onClick={onClose}>
              See what Beam received
            </Link>
            <Button variant="primary" onClick={onClose}>
              Done
            </Button>
          </>
        }
      >
        <div className="flex flex-col items-center gap-3 py-2 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-green-100 text-green-600">
            <Icon icon={CalendarCheck} size={24} tone="inherit" />
          </span>
          <Heading level={2} as="p">
            {describeMeeting(done.meeting)}
          </Heading>
          <Text tone="muted" className="max-w-110">
            {`The Beam team can now see the published screens and scope. On the call, they will talk with ${done.meeting.contact.name} (${done.meeting.contact.email}) about the next steps.`}
          </Text>
          {done.meeting.joinUrl && (
            <a href={done.meeting.joinUrl} target="_blank" rel="noreferrer" className={buttonClasses({ variant: 'link' })}>
              <Icon icon={Video} tone="inherit" />
              Meeting room link
              <Icon icon={ExternalLink} size={14} tone="inherit" />
            </a>
          )}
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={current ? 'Update publication and call' : 'Publish and schedule a call'}
      description="Beam receives the screens and the scope as they are now. You can keep talking to the agent: what Beam sees only changes when you publish again."
      closeLabel="Close"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <form.Subscribe selector={(state) => [state.isSubmitting, state.values.slot] as const}>
            {([submitting, slot]) => (
              <Button variant="primary" type="submit" form="schedule-call" loading={submitting} icon={CalendarCheck}>
                {!current ? 'Publish and schedule' : slot === current.start ? 'Publish current version' : 'Publish and reschedule'}
              </Button>
            )}
          </form.Subscribe>
        </>
      }
    >
      <form
        id="schedule-call"
        className="flex flex-col gap-6"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        {draft.checksPassed === false && (
          <Banner tone="warning">
            The last check (typecheck or build) failed. Beam will see the screens as they show in the preview now.
          </Banner>
        )}
        {publish.error && <Banner tone="negative">{publish.error.message}</Banner>}

        <form.Field name="slot">
          {(field) => (
            <SlotPicker
              draftId={draft.id}
              value={field.state.value}
              current={current?.start ?? null}
              error={fieldError(field.state.meta)}
              onChange={field.handleChange}
            />
          )}
        </form.Field>

        <div className="flex flex-col gap-4">
          <Text weight="medium" tone="heading">
            Who Beam talks to
          </Text>
          <div className="grid gap-4 sm:grid-cols-2">
            <form.Field name="name">
              {(field) => (
                <TextField
                  label="Name"
                  required
                  autoComplete="name"
                  name={field.name}
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                  error={fieldError(field.state.meta)}
                  maxLength={80}
                />
              )}
            </form.Field>
            <form.Field name="email">
              {(field) => (
                <TextField
                  label="Email"
                  type="email"
                  required
                  autoComplete="email"
                  name={field.name}
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                  error={fieldError(field.state.meta)}
                  maxLength={120}
                />
              )}
            </form.Field>
          </div>
          <form.Field name="phone">
            {(field) => (
              <TextField
                label="Phone"
                hint="Optional. So the team can let you know about last-minute changes."
                type="tel"
                autoComplete="tel"
                name={field.name}
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
                error={fieldError(field.state.meta)}
                placeholder="+55 11 99999-0000"
                maxLength={30}
              />
            )}
          </form.Field>
          <form.Field name="notes">
            {(field) => (
              <TextArea
                label="What do you want to discuss?"
                hint="Optional. Helps the team prepare."
                name={field.name}
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
                error={fieldError(field.state.meta)}
                placeholder="Deadline for the first version, ERP integration, who approves the bookings."
                rows={3}
              />
            )}
          </form.Field>
        </div>
      </form>
    </Modal>
  );
}
