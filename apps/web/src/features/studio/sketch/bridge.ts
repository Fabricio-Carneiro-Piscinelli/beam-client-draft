/**
 * Talks to the preview over postMessage (see templates/draft/src/shell/studio-bridge.tsx).
 * The iframe has an opaque origin: the target is "*", and a reply only counts if it comes from the iframe's own window.
 */
import type { Bounds } from './geometry';
import type { ScreenRef } from './store';

const FROM_STUDIO = 'beam-studio';
const FROM_PREVIEW = 'beam-preview';
/** Images up to ~8 MB as a data URL; anything else is refused (the preview runs generated code). */
const MAX_IMAGE_CHARS = 8_000_000;

export interface CaptureResult {
  screen: ScreenRef | null;
  viewport: { width: number; height: number };
  /** What is under each area, in the same order as the request. */
  anchors: string[][];
  /** data:image/png;base64,… or null if the preview could not capture. */
  image: string | null;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

function readScreen(value: unknown): ScreenRef | null {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.title !== 'string') return null;
  return { id: value.id.slice(0, 80), title: value.title.slice(0, 120) };
}

/** A message from the preview, or null if it is not from it. */
export function previewMessage(event: MessageEvent, frame: Window | null | undefined): Record<string, unknown> | null {
  if (!frame || event.source !== frame || !isRecord(event.data) || event.data.source !== FROM_PREVIEW) return null;
  return event.data;
}

/** The screen announced by the preview ("screen" message), or undefined for any other message. */
export function announcedScreen(data: Record<string, unknown>): ScreenRef | null | undefined {
  return data.type === 'screen' ? readScreen(data.screen) : undefined;
}

function readResult(data: Record<string, unknown>, regions: number, fallback: CaptureResult['viewport']): CaptureResult {
  const viewport = isRecord(data.viewport) ? data.viewport : {};
  const width = Number(viewport.width);
  const height = Number(viewport.height);
  const list = Array.isArray(data.regions) ? data.regions : [];
  const anchors = Array.from({ length: regions }, (_, index) => {
    const item = list[index];
    const values = isRecord(item) && Array.isArray(item.anchors) ? item.anchors : [];
    return values
      .filter((anchor): anchor is string => typeof anchor === 'string' && anchor.trim().length > 0)
      .slice(0, 8)
      .map((anchor) => anchor.trim().slice(0, 160));
  });
  const image =
    typeof data.image === 'string' && data.image.startsWith('data:image/png;base64,') && data.image.length < MAX_IMAGE_CHARS
      ? data.image
      : null;
  return {
    screen: readScreen(data.screen),
    viewport:
      width > 0 && height > 0 && width <= 10_000 && height <= 10_000 ? { width: Math.round(width), height: Math.round(height) } : fallback,
    anchors,
    image,
  };
}

/**
 * Asks the preview for the screen image and what is under each area. If the preview does not answer (an
 * old build, without the bridge), returns the empty result: the sketch goes without background or anchors.
 */
export function requestCapture(
  frame: Window,
  regions: Bounds[],
  viewport: CaptureResult['viewport'],
  timeoutMs: number,
): Promise<CaptureResult> {
  const id = crypto.randomUUID();
  const empty: CaptureResult = { screen: null, viewport, anchors: regions.map(() => []), image: null };
  return new Promise((resolve) => {
    const finish = (result: CaptureResult) => {
      window.removeEventListener('message', onMessage);
      window.clearTimeout(timer);
      resolve(result);
    };
    const onMessage = (event: MessageEvent) => {
      const data = previewMessage(event, frame);
      if (data?.type === 'capture-result' && data.id === id) finish(readResult(data, regions.length, viewport));
    };
    const timer = window.setTimeout(() => finish(empty), timeoutMs);
    window.addEventListener('message', onMessage);
    frame.postMessage({ source: FROM_STUDIO, type: 'capture', id, regions }, '*');
  });
}
