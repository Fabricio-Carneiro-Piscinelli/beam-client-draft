import { useEffect, useRef } from 'react';
import { useSelector } from '@tanstack/react-store';
import type { Draft } from '@beam/contracts';
import { Button, cn, EmptyState, IconButton, SegmentedControl, Spinner, Text } from '@beam/ds';
import { ExternalLink, Hammer, MonitorSmartphone, PenLine, RotateCw } from '@beam/ds/icons';
import { isBusy } from '../../drafts/queries';
import { previewUrl } from '../api';
import { useRebuildPreview } from '../hooks';
import type { Device } from '../search';
import { announcedScreen, previewMessage } from '../sketch/bridge';
import { SketchOverlay } from '../sketch/SketchOverlay';
import { sketchStore } from '../sketch/store';

const WIDTHS: Record<Device, string> = { desktop: 'w-full', tablet: 'w-[834px]', mobile: 'w-[390px]' };

/** The preview runs in an isolated iframe: the API already sends the sandbox CSP, and this attribute reinforces it in the browser. */
const SANDBOX = 'allow-scripts allow-forms allow-modals';

export function PreviewToolbar({
  draft,
  device,
  onDeviceChange,
  onReload,
}: {
  draft: Draft;
  device: Device;
  onDeviceChange: (device: Device) => void;
  onReload: () => void;
}) {
  const disabled = !draft.previewVersion;
  const busy = isBusy(draft);
  const drawing = useSelector(sketchStore, (state) => state.drawing === draft.id);
  const rebuild = useRebuildPreview(draft.id);
  return (
    <div className="flex items-center gap-2">
      <Button
        variant={drawing ? 'primary' : 'ghost'}
        icon={PenLine}
        disabled={disabled || busy}
        aria-pressed={drawing}
        title="Sketch on the preview where you want something and say in the chat what goes there"
        onClick={() => (drawing ? sketchStore.actions.stopDrawing() : sketchStore.actions.startDrawing(draft.id))}
      >
        Sketch
      </Button>
      {draft.status === 'working' && draft.previewVersion && (
        <Text as="span" size="xs" tone="subtle">
          Updates when the agent finishes
        </Text>
      )}
      <SegmentedControl<Device>
        label="Preview width"
        value={device}
        onChange={onDeviceChange}
        options={[
          { value: 'desktop', label: 'Desktop' },
          { value: 'tablet', label: 'Tablet' },
          { value: 'mobile', label: 'Mobile' },
        ]}
      />
      <IconButton icon={RotateCw} variant="ghost" label="Reload the preview" disabled={disabled} onClick={onReload} />
      <IconButton
        icon={Hammer}
        variant="ghost"
        label="Rebuild the preview (typecheck and build, without the agent)"
        disabled={busy || rebuild.isPending}
        onClick={() => rebuild.mutate()}
      />
      <IconButton
        icon={ExternalLink}
        variant="ghost"
        label="Open the preview in a new tab"
        disabled={disabled}
        onClick={() => draft.previewVersion && window.open(previewUrl(draft.id, draft.previewVersion), '_blank', 'noopener')}
      />
    </div>
  );
}

export function PreviewPane({ draft, device, reloadKey }: { draft: Draft; device: Device; reloadKey: number }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const drawing = useSelector(sketchStore, (state) => state.drawing === draft.id);
  const rebuild = useRebuildPreview(draft.id);
  const src = draft.previewVersion ? previewUrl(draft.id, draft.previewVersion) : null;

  // The preview reports which screen is open; it is also the sign that it can answer sketch requests.
  useEffect(() => {
    sketchStore.actions.forgetScreen(draft.id);
    const onMessage = (event: MessageEvent) => {
      const data = previewMessage(event, frameRef.current?.contentWindow);
      const screen = data && announcedScreen(data);
      if (screen !== undefined) sketchStore.actions.setScreen(draft.id, screen);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [draft.id, src, reloadKey]);

  // Without a preview there is nowhere to sketch; leaving the preview (another tab, another draft) discards the drawing.
  useEffect(() => {
    if (!src && drawing) sketchStore.actions.stopDrawing();
  }, [src, drawing]);
  useEffect(() => () => sketchStore.actions.stopDrawing(), [draft.id]);

  if (!src) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-5">
        {isBusy(draft) ? (
          <div className="flex flex-col items-center gap-3 text-fg-muted">
            <Spinner size="lg" />
            <Text tone="muted">Preparing the first preview…</Text>
          </div>
        ) : (
          <EmptyState
            icon={MonitorSmartphone}
            title="No preview"
            description={
              <>
                {draft.status === 'error'
                  ? 'The draft never got to build a preview. See the error in the conversation.'
                  : 'The screens build failed. See in the conversation where the error is.'}
                {rebuild.error && <Text tone="negative">{rebuild.error.message}</Text>}
              </>
            }
            action={
              <Button icon={Hammer} loading={rebuild.isPending} onClick={() => rebuild.mutate()}>
                Rebuild the preview
              </Button>
            }
          />
        )}
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 justify-center overflow-auto p-5">
      <div
        className={cn(
          'relative h-full min-h-[480px] max-w-full overflow-hidden rounded-lg border bg-surface shadow-md transition-[width] duration-200',
          drawing ? 'border-negative ring-3 ring-red-100' : 'border-line',
          WIDTHS[device],
        )}
      >
        <iframe
          ref={frameRef}
          key={`${src}#${reloadKey}`}
          title={`Preview of ${draft.name}`}
          src={src}
          sandbox={SANDBOX}
          className="block size-full border-0"
        />
        {drawing && <SketchOverlay draftId={draft.id} frameRef={frameRef} />}
      </div>
    </div>
  );
}
