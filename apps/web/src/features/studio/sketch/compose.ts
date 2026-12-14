/** Builds the image that goes to the agent: the screen captured by the preview with the sketch on top. */
import { MAX_ATTACHMENT_BYTES, type SketchUpload } from '@beam/contracts';
import type { CaptureResult } from './bridge';
import { drawSketch, inkColor, regionsOf, type Region, type Stroke } from './geometry';

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Invalid screen image.'));
    image.src = src;
  });

const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not generate the image.'))), type, quality),
  );

async function toBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let index = 0; index < bytes.length; index += 0x8000) binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  return btoa(binary);
}

const round = (value: number) => Math.round(value * 10) / 10;
const percent = (value: number, total: number) => round(Math.min(100, Math.max(0, (value / total) * 100)));

export interface ComposedSketch {
  upload: SketchUpload;
  blob: Blob;
}

/**
 * `overlay` is the size the client drew at; the capture comes at the size of the iframe's visible
 * area (the same, give or take rounding). The strokes are scaled to the image.
 */
export async function composeSketch(
  strokes: Stroke[],
  overlay: { width: number; height: number },
  capture: CaptureResult,
): Promise<ComposedSketch> {
  const regions: Region[] = regionsOf(strokes);
  const { width, height } = capture.viewport;
  const scale = width / overlay.width;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.round(overlay.height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('The browser did not allow drawing the sketch image.');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  if (capture.image) context.drawImage(await loadImage(capture.image), 0, 0, width, height);
  drawSketch(context, strokes, regions, scale, inkColor());

  // PNG keeps the screen text legible; large screens fall back to JPEG to fit the attachment limit.
  let blob = await toBlob(canvas, 'image/png');
  if (blob.size > MAX_ATTACHMENT_BYTES * 0.9) blob = await toBlob(canvas, 'image/jpeg', 0.85);

  return {
    blob,
    upload: {
      image: { name: blob.type === 'image/png' ? 'sketch.png' : 'sketch.jpg', contentType: blob.type, data: await toBase64(blob) },
      screen: capture.screen,
      viewport: { width, height: canvas.height },
      regions: regions.map((region, index) => ({
        number: region.number,
        x: percent(region.bounds.x, overlay.width),
        y: percent(region.bounds.y, overlay.height),
        width: percent(region.bounds.width, overlay.width),
        height: percent(region.bounds.height, overlay.height),
        anchors: capture.anchors[index] ?? [],
      })),
    },
  };
}
