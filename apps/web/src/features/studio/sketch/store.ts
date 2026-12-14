/**
 * Sketch state, shared between the preview (where you draw) and the composer (where it goes along with
 * the message). A module-level TanStack Store: the pending sketch survives a tab switch.
 */
import { Store } from '@tanstack/react-store';
import type { SketchUpload } from '@beam/contracts';

export interface PendingSketch {
  upload: SketchUpload;
  /** Object URL of the image, for the thumbnail in the composer. */
  thumbnail: string;
  /** false when the preview did not return the screen image (the sketch goes on a white background). */
  withScreen: boolean;
}

export interface ScreenRef {
  id: string;
  title: string;
}

interface SketchState {
  /** Draft where drawing mode is on. */
  drawing: string | null;
  pending: Record<string, PendingSketch>;
  /** Screen open in each draft's preview, as the preview itself announces it. */
  screens: Record<string, ScreenRef | null>;
}

const without = <T,>(record: Record<string, T>, key: string): Record<string, T> => {
  const { [key]: _removed, ...rest } = record;
  return rest;
};

export const sketchStore = new Store<SketchState, {
  startDrawing: (draftId: string) => void;
  stopDrawing: () => void;
  attach: (draftId: string, sketch: PendingSketch) => void;
  discard: (draftId: string) => void;
  setScreen: (draftId: string, screen: ScreenRef | null) => void;
  /** The preview reloaded: until it announces itself again, there is no telling whether it has the bridge. */
  forgetScreen: (draftId: string) => void;
}>({ drawing: null, pending: {}, screens: {} }, ({ setState, get }) => ({
  startDrawing: (draftId) => setState((state) => ({ ...state, drawing: draftId })),
  stopDrawing: () => setState((state) => ({ ...state, drawing: null })),
  attach: (draftId, sketch) => {
    const previous = get().pending[draftId];
    if (previous) URL.revokeObjectURL(previous.thumbnail);
    setState((state) => ({ ...state, drawing: null, pending: { ...state.pending, [draftId]: sketch } }));
  },
  discard: (draftId) => {
    const previous = get().pending[draftId];
    if (previous) URL.revokeObjectURL(previous.thumbnail);
    setState((state) => ({ ...state, pending: without(state.pending, draftId) }));
  },
  setScreen: (draftId, screen) => setState((state) => ({ ...state, screens: { ...state.screens, [draftId]: screen } })),
  forgetScreen: (draftId) => setState((state) => ({ ...state, screens: without(state.screens, draftId) })),
}));
