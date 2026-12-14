import { IconButton, Text } from '@beam/ds';
import { X } from '@beam/ds/icons';
import type { PendingSketch } from './store';

const areas = (count: number) => (count === 1 ? '1 area' : `${count} areas`);

/** The sketch, ready to go with the next message. */
export function SketchAttachment({ sketch, onRemove }: { sketch: PendingSketch; onRemove: () => void }) {
  const { screen, regions } = sketch.upload;
  return (
    <div className="flex items-center gap-3 rounded-lg border border-line bg-surface-muted p-2">
      <img
        src={sketch.thumbnail}
        alt="Sketch over the preview"
        className="h-14 w-20 flex-none rounded-md border border-line-subtle bg-surface object-cover object-top"
      />
      <div className="flex min-w-0 flex-col">
        <Text as="span" size="sm" weight="medium" tone="heading" truncate>
          Sketch{screen ? ` on "${screen.title}"` : ''}
        </Text>
        <Text as="span" size="xs" tone="subtle">
          {areas(regions.length)}
          {!sketch.withScreen && ' · without the screen image (rebuild the preview to include it)'}
        </Text>
      </div>
      <IconButton icon={X} size="sm" variant="ghost" label="Remove the sketch" className="ml-auto" onClick={onRemove} />
    </div>
  );
}
