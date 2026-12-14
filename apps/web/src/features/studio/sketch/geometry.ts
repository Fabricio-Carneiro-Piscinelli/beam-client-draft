/** Strokes, areas and drawing the sketch (used in the overlay and in the final image). */
export type Point = readonly [x: number, y: number];
export type Stroke = Point[];

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Region {
  number: number;
  bounds: Bounds;
}

/** Strokes closer than this to each other form a single area (an X, a circle drawn in two strokes). */
const MERGE_GAP = 28;

function boundsOf(stroke: Stroke): Bounds {
  const xs = stroke.map(([x]) => x);
  const ys = stroke.map(([, y]) => y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

const near = (a: Bounds, b: Bounds) =>
  a.x - MERGE_GAP <= b.x + b.width && b.x - MERGE_GAP <= a.x + a.width && a.y - MERGE_GAP <= b.y + b.height && b.y - MERGE_GAP <= a.y + a.height;

const union = (a: Bounds, b: Bounds): Bounds => {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { x, y, width: Math.max(a.x + a.width, b.x + b.width) - x, height: Math.max(a.y + a.height, b.y + b.height) - y };
};

/**
 * Groups the strokes into areas, in the order the client started each one: the first sketched area
 * is number 1. Merges again until stable, because one stroke can join two areas.
 */
export function regionsOf(strokes: Stroke[]): Region[] {
  let groups = strokes.filter((stroke) => stroke.length > 0).map(boundsOf);
  let merged = true;
  while (merged) {
    merged = false;
    const next: Bounds[] = [];
    for (const bounds of groups) {
      const index = next.findIndex((other) => near(other, bounds));
      if (index === -1) next.push(bounds);
      else {
        next[index] = union(next[index]!, bounds);
        merged = true;
      }
    }
    groups = next;
  }
  return groups.map((bounds, index) => ({ number: index + 1, bounds }));
}

const INK_FALLBACK = '#d34343';

/** DS red for the stroke (the canvas cannot read classes; it reads the theme variable). */
export function inkColor(): string {
  return getComputedStyle(document.documentElement).getPropertyValue('--color-red-400').trim() || INK_FALLBACK;
}

/** Draws strokes and numbers. `scale` converts from overlay coordinates to canvas ones. */
export function drawSketch(context: CanvasRenderingContext2D, strokes: Stroke[], regions: Region[], scale: number, ink: string): void {
  context.save();
  context.lineCap = 'round';
  context.lineJoin = 'round';
  const path = (stroke: Stroke) => {
    context.beginPath();
    stroke.forEach(([x, y], index) => (index === 0 ? context.moveTo(x * scale, y * scale) : context.lineTo(x * scale, y * scale)));
    if (stroke.length === 1) context.lineTo(stroke[0]![0] * scale + 0.1, stroke[0]![1] * scale);
    context.stroke();
  };
  // White outline underneath: the stroke shows on light and dark backgrounds.
  context.strokeStyle = 'rgba(255,255,255,0.85)';
  context.lineWidth = 8 * scale;
  strokes.forEach(path);
  context.strokeStyle = ink;
  context.lineWidth = 4 * scale;
  strokes.forEach(path);

  const radius = 11 * scale;
  const width = context.canvas.width;
  const height = context.canvas.height;
  context.font = `600 ${12 * scale}px Poppins, system-ui, sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  for (const region of regions) {
    const cx = Math.min(Math.max(region.bounds.x * scale - 4 * scale, radius + 2), width - radius - 2);
    const cy = Math.min(Math.max(region.bounds.y * scale - 4 * scale, radius + 2), height - radius - 2);
    context.beginPath();
    context.arc(cx, cy, radius, 0, Math.PI * 2);
    context.fillStyle = ink;
    context.fill();
    context.lineWidth = 2 * scale;
    context.strokeStyle = '#ffffff';
    context.stroke();
    context.fillStyle = '#ffffff';
    context.fillText(String(region.number), cx, cy + 0.5 * scale);
  }
  context.restore();
}
