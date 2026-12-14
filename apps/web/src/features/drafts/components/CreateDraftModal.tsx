import { useForm } from '@tanstack/react-form';
import { useNavigate } from '@tanstack/react-router';
import { z } from 'zod';
import { Banner, Button, Modal, TextArea, TextField } from '@beam/ds';
import { fieldError } from '../../../shared/lib/form';
import { useCreateDraft } from '../hooks';

/** Same rules as the API (drafts.schemas.ts): the form warns before submitting. */
const schema = z.object({
  name: z.string().trim().min(3, 'Use a name with at least 3 characters.').max(80, 'Use up to 80 characters.'),
  client: z.string().trim().max(80, 'Use up to 80 characters.'),
  initialPrompt: z.string().trim().max(8000, 'Use up to 8,000 characters.'),
});

const EMPTY = { name: '', client: '', initialPrompt: '' };

export function CreateDraftModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const create = useCreateDraft();
  const form = useForm({
    defaultValues: EMPTY,
    validators: { onChange: schema },
    onSubmit: async ({ value, formApi }) => {
      try {
        const draft = await create.mutateAsync({
          name: value.name.trim(),
          client: value.client.trim() || undefined,
          initialPrompt: value.initialPrompt.trim() || undefined,
        });
        formApi.reset();
        onClose();
        void navigate({ to: '/drafts/$draftId', params: { draftId: draft.id } });
      } catch {
        // The error shows in the Banner (create.error); the fields stay so the person can try again.
      }
    },
  });

  const close = () => {
    create.reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="New draft"
      description="The agent sketches the screens with the Beam Design System and keeps the scope for the Beam team."
      closeLabel="Close"
      footer={
        <>
          <Button onClick={close}>Cancel</Button>
          <form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting, state.values.name.trim().length >= 3] as const}>
            {([canSubmit, submitting, named]) => (
              <Button variant="primary" type="submit" form="create-draft" loading={submitting} disabled={!canSubmit || !named}>
                Create draft
              </Button>
            )}
          </form.Subscribe>
        </>
      }
    >
      <form
        id="create-draft"
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        {create.error && <Banner tone="negative">{create.error.message}</Banner>}
        <form.Field name="name">
          {(field) => (
            <TextField
              label="Draft name"
              required
              autoFocus
              name={field.name}
              value={field.state.value}
              onChange={(event) => field.handleChange(event.target.value)}
              onBlur={field.handleBlur}
              error={fieldError(field.state.meta)}
              placeholder="Equipment booking for events"
              maxLength={80}
            />
          )}
        </form.Field>
        <form.Field name="client">
          {(field) => (
            <TextField
              label="Client"
              name={field.name}
              value={field.state.value}
              onChange={(event) => field.handleChange(event.target.value)}
              onBlur={field.handleBlur}
              error={fieldError(field.state.meta)}
              placeholder="Company or team that made the request"
              maxLength={80}
            />
          )}
        </form.Field>
        <form.Field name="initialPrompt">
          {(field) => (
            <TextArea
              label="What do you need?"
              hint="Optional. If you fill it in, the agent starts as soon as the draft is ready."
              name={field.name}
              value={field.state.value}
              onChange={(event) => field.handleChange(event.target.value)}
              onBlur={field.handleBlur}
              error={fieldError(field.state.meta)}
              placeholder="I want the events team to book cameras and lenses, see scheduling conflicts and check items back in with a checklist."
              rows={5}
            />
          )}
        </form.Field>
      </form>
    </Modal>
  );
}
