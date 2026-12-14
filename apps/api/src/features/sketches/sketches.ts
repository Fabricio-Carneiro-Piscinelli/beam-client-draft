/**
 * Sketches: the client draws over the preview where they want something and says in the chat what goes there. The image
 * (screen + numbered strokes) goes to .draft/uploads like attachments; the areas and what is under each
 * one become text in the prompt, so the agent finds the right place in the screen's code.
 */
import { SKETCH_IMAGE_TYPES, type AttachmentInfo, type SketchInfo, type SketchUpload } from '@beam/contracts';
import { UnprocessableError } from '../../shared/errors.ts';
import { decodeAttachments, saveAttachments } from '../attachments/attachments.ts';

const percent = (value: number) => `${Math.round(value)}%`;

export async function saveSketch(workspace: string, sketch: SketchUpload): Promise<AttachmentInfo> {
  if (!(SKETCH_IMAGE_TYPES as readonly string[]).includes(sketch.image.contentType)) {
    throw new UnprocessableError('The sketch must be a PNG, JPEG or WebP image.');
  }
  const [file] = decodeAttachments([sketch.image]);
  const [saved] = await saveAttachments(workspace, [file!]);
  const { image: _image, ...info } = sketch;
  return { ...saved!, sketch: info };
}

function describeRegion(region: SketchInfo['regions'][number]): string {
  const right = region.x + region.width;
  const bottom = region.y + region.height;
  const position = `from ${percent(region.x)} to ${percent(right)} of the width and from ${percent(region.y)} to ${percent(bottom)} of the visible height`;
  const anchors = region.anchors.length > 0 ? ` Under the sketch: ${region.anchors.join('; ')}.` : ' Under the sketch: empty area.';
  return `- Area ${region.number}: ${position}.${anchors}`;
}

/** Prompt block that explains the sketch to the agent. */
export function sketchPrompt(attachment: AttachmentInfo): string {
  const sketch = attachment.sketch;
  if (!sketch) return '';
  const screen = sketch.screen ? `on the "${sketch.screen.title}" screen (id: ${sketch.screen.id})` : 'on the preview';
  const areas = sketch.regions.length === 1 ? 'one area' : `${sketch.regions.length} areas`;
  return [
    `The client sketched ${screen}, viewed at ${sketch.viewport.width}×${sketch.viewport.height} px, marking ${areas}.`,
    `The image ${attachment.path} shows the screen as it was, with the sketch in red and each area numbered. Open it with the Read tool before changing the screen.`,
    ...sketch.regions.map(describeRegion),
    'The client\'s text says what goes in each area (by number, when there is more than one). Put the request in those positions, ' +
      'fitted into the existing layout (header, grid, cards, table) and with DS components. A sketch over something that already ' +
      'exists means changing or replacing it. Follow the "Client sketches" section of AGENTS.md.',
  ].join('\n');
}
