import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react';
import { useSelector } from '@tanstack/react-store';
import { Button, IconButton, Tag, TagList, Text, TextArea } from '@beam/ds';
import { ArrowUp, Paperclip, X } from '@beam/ds/icons';
import type { SendMessageRequest } from '@beam/contracts';
import { ATTACHMENT_ACCEPT, toAttachment, validateFiles } from '../../../shared/lib/files';
import { SketchAttachment } from '../sketch/SketchAttachment';
import { sketchStore } from '../sketch/store';

export interface ComposerProps {
  draftId: string;
  onSend: (body: SendMessageRequest) => Promise<unknown>;
  disabled: boolean;
  /** Why sending is not possible right now; shown in place of the hint. */
  disabledReason?: string;
  sending: boolean;
}

const MAX_HEIGHT = 200;

export function Composer({ draftId, onSend, disabled, disabledReason, sending }: ComposerProps) {
  const sketch = useSelector(sketchStore, (state) => state.pending[draftId]);
  const [content, setContent] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const canSend = !disabled && !sending && content.trim().length > 0;

  // Sketch ready: the next step is saying what goes in it.
  useEffect(() => {
    if (sketch) textarea.current?.focus();
  }, [sketch]);

  const resize = () => {
    const element = textarea.current;
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${Math.min(element.scrollHeight, MAX_HEIGHT)}px`;
  };

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!canSend) return;
    try {
      const attachments = await Promise.all(files.map(toAttachment));
      await onSend({ content: content.trim(), attachments, ...(sketch ? { sketch: sketch.upload } : {}) });
      setContent('');
      setFiles([]);
      sketchStore.actions.discard(draftId);
      setFileError(null);
      requestAnimationFrame(resize);
    } catch {
      // The error shows through the mutation state; the text stays so the client can try again.
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void submit();
    }
  };

  const onFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const added = Array.from(event.target.files ?? []);
    event.target.value = '';
    const error = validateFiles(files, added);
    setFileError(error);
    if (!error) setFiles((current) => [...current, ...added]);
  };

  return (
    <form className="flex flex-col gap-2" onSubmit={(event) => void submit(event)}>
      {sketch && <SketchAttachment sketch={sketch} onRemove={() => sketchStore.actions.discard(draftId)} />}
      {files.length > 0 && (
        <TagList>
          {files.map((file, index) => (
            <span key={`${file.name}-${index}`} className="inline-flex items-center">
              <Tag>{file.name}</Tag>
              <IconButton
                icon={X}
                size="sm"
                variant="ghost"
                label={`Remove ${file.name}`}
                onClick={() => setFiles((current) => current.filter((_, position) => position !== index))}
              />
            </span>
          ))}
        </TagList>
      )}
      <div className="flex flex-col rounded-lg border border-line bg-surface focus-within:border-action focus-within:ring-3 focus-within:ring-action/15">
        <TextArea
          ref={textarea}
          // The border and focus ring live on the surrounding box (text + buttons).
          className="max-h-50 min-h-0 resize-none rounded-b-none border-0 hover:border-0 focus:ring-0"
          aria-label="Message to the agent"
          placeholder={
            !sketch
              ? 'Describe the need, ask for changes to the screens or answer the agent\'s questions…'
              : sketch.upload.regions.length === 1
                ? 'What goes in the sketched area?'
                : `What goes in each area? E.g. "1: bookings chart; 2: Export button"`
          }
          rows={2}
          value={content}
          onChange={(event) => {
            setContent(event.target.value);
            resize();
          }}
          onKeyDown={onKeyDown}
        />
        <div className="flex items-center justify-between px-2 pt-1 pb-2">
          <input ref={fileInput} type="file" multiple hidden accept={ATTACHMENT_ACCEPT} onChange={onFiles} />
          <IconButton icon={Paperclip} variant="ghost" label="Attach files" onClick={() => fileInput.current?.click()} />
          <Button type="submit" variant="primary" icon={ArrowUp} loading={sending} disabled={!canSend}>
            Send
          </Button>
        </div>
      </div>
      <Text size="xs" tone={fileError ? 'negative' : 'subtle'}>
        {fileError ??
          disabledReason ??
          'Enter sends, Shift+Enter adds a line break. Attach screenshots, PDFs or spreadsheets, or use "Sketch" on the preview to show where you want something.'}
      </Text>
    </form>
  );
}
