import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { useSelector } from '@tanstack/react-store';
import { MAX_SKETCH_REGIONS } from '@beam/contracts';
import { Button, IconButton, Icon, Text } from '@beam/ds';
import { Check, Eraser, PenLine, Undo2 } from '@beam/ds/icons';
import { requestCapture } from './bridge';
import { composeSketch } from './compose';
import { drawSketch, inkColor, regionsOf, type Point, type Stroke } from './geometry';
import { sketchStore } from './store';

/** Without the bridge (a preview built before it existed), there is no point waiting for the capture. */
const CAPTURE_TIMEOUT_MS = 15_000;
const NO_BRIDGE_TIMEOUT_MS = 1_500;

/** Freehand drawing over the preview. Sits on top of the iframe and hands the sketch to the composer. */
export function SketchOverlay({ draftId, frameRef }: { draftId: string; frameRef: RefObject<HTMLIFrameElement | null> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const active = useRef<Point[] | null>(null);
  const frameRequest = useRef(0);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const screen = useSelector(sketchStore, (state) => state.screens[draftId] ?? null);
  const bridged = useSelector(sketchStore, (state) => draftId in state.screens);
  const regions = useMemo(() => regionsOf(strokes), [strokes]);
  const full = regions.length >= MAX_SKETCH_REGIONS;

  // The canvas follows the preview size (device switch, resized panel).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || size.width === 0) return;
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(size.width * ratio);
    const height = Math.round(size.height * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    context.clearRect(0, 0, width, height);
    const all = active.current ? [...strokes, active.current] : strokes;
    drawSketch(context, all, regionsOf(all), ratio, inkColor());
  }, [strokes, size]);

  useEffect(redraw, [redraw]);

  const undo = useCallback(() => setStrokes((current) => current.slice(0, -1)), []);
  const cancel = useCallback(() => sketchStore.actions.stopDrawing(), []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') cancel();
      else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        undo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cancel, undo]);

  const pointAt = (event: PointerEvent<HTMLCanvasElement>): Point => {
    const box = event.currentTarget.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };

  const onPointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (event.button !== 0 || capturing) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    active.current = [pointAt(event)];
    redraw();
  };

  const onPointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const stroke = active.current;
    if (!stroke) return;
    const point = pointAt(event);
    const last = stroke[stroke.length - 1]!;
    if (Math.hypot(point[0] - last[0], point[1] - last[1]) < 1.5) return;
    stroke.push(point);
    cancelAnimationFrame(frameRequest.current);
    frameRequest.current = requestAnimationFrame(redraw);
  };

  const onPointerUp = () => {
    const stroke = active.current;
    active.current = null;
    if (!stroke) return;
    const next = [...strokes, stroke];
    // At the area limit, a stroke that would open a new area is dropped.
    if (regionsOf(next).length > MAX_SKETCH_REGIONS) redraw();
    else setStrokes(next);
  };

  const attach = async () => {
    const frame = frameRef.current;
    if (!frame?.contentWindow || strokes.length === 0) return;
    setCapturing(true);
    setError(null);
    try {
      const viewport = { width: Math.round(frame.clientWidth), height: Math.round(frame.clientHeight) };
      const capture = await requestCapture(
        frame.contentWindow,
        regions.map((region) => region.bounds),
        viewport,
        bridged ? CAPTURE_TIMEOUT_MS : NO_BRIDGE_TIMEOUT_MS,
      );
      const { upload, blob } = await composeSketch(strokes, size, { ...capture, screen: capture.screen ?? screen });
      sketchStore.actions.attach(draftId, { upload, thumbnail: URL.createObjectURL(blob), withScreen: capture.image !== null });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not put the sketch together.');
    } finally {
      setCapturing(false);
    }
  };

  const hint =
    strokes.length === 0
      ? `Sketch where you want something${screen ? ` on "${screen.title}"` : ''}. Separate areas get numbers.`
      : full
        ? `Limit of ${regions.length} areas. Merge or undo a stroke.`
        : `${regions.length === 1 ? '1 area' : `${regions.length} areas`}. Then say in the chat what goes ${regions.length === 1 ? 'in it' : 'in each one'}.`;

  return (
    <div className="absolute inset-0 z-10">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 size-full cursor-crosshair touch-none"
        aria-label="Drawing area over the preview"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />
      <div className="pointer-events-none absolute inset-x-0 top-2 flex justify-center px-2">
        <div
          role="toolbar"
          aria-label="Sketch"
          className="pointer-events-auto flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-line bg-surface py-1.5 pr-1.5 pl-3 shadow-md"
        >
          <Icon icon={PenLine} tone="negative" />
          <Text as="span" size="sm" tone={error ? 'negative' : 'default'} className="min-w-0">
            {error ?? hint}
          </Text>
          <div className="ml-auto flex items-center gap-1">
            <IconButton icon={Undo2} variant="ghost" size="sm" label="Undo the last stroke" disabled={strokes.length === 0 || capturing} onClick={undo} />
            <IconButton icon={Eraser} variant="ghost" size="sm" label="Clear all" disabled={strokes.length === 0 || capturing} onClick={() => setStrokes([])} />
            <Button variant="ghost" size="sm" disabled={capturing} onClick={cancel}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" icon={Check} loading={capturing} disabled={strokes.length === 0} onClick={() => void attach()}>
              Use in chat
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
