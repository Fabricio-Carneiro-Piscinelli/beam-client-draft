// Bridge between the preview and the Studio (the window that opens this iframe). Managed by the Studio: do not edit.
//
// The preview runs in an opaque (sandboxed) origin, so the Studio cannot see the DOM here. For sketches
// it asks over postMessage: this bridge describes what is under each sketched area and returns an
// image of the visible part of the screen. It also tells the Studio whenever the screen changes.
import { useEffect } from 'react';
import { createContext, domToPng } from 'modern-screenshot';
import { usePrototype } from './prototype';

const FROM_STUDIO = 'beam-studio';
const FROM_PREVIEW = 'beam-preview';

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface CaptureRequest {
  source: typeof FROM_STUDIO;
  type: 'capture';
  id: string;
  regions: Rect[];
}

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

function isCaptureRequest(data: unknown): data is CaptureRequest {
  if (typeof data !== 'object' || data === null) return false;
  const request = data as Partial<CaptureRequest>;
  return (
    request.source === FROM_STUDIO &&
    request.type === 'capture' &&
    typeof request.id === 'string' &&
    Array.isArray(request.regions) &&
    request.regions.length <= 20 &&
    request.regions.every((rect) => isNumber(rect?.x) && isNumber(rect.y) && isNumber(rect.width) && isNumber(rect.height))
  );
}

/* ---------- what is under the sketch ---------- */

const MAX_TEXT = 60;
const MAX_ANCHORS = 8;

const clean = (text: string | null | undefined) => {
  const value = (text ?? '').replace(/\s+/g, ' ').trim();
  return value.length > MAX_TEXT ? `${value.slice(0, MAX_TEXT - 1)}…` : value;
};

function nameOf(element: Element): string {
  const labelledBy = element.getAttribute('aria-labelledby');
  const byId = labelledBy ? document.getElementById(labelledBy)?.textContent : null;
  return clean(element.getAttribute('aria-label') ?? byId ?? element.getAttribute('title') ?? element.textContent);
}

function fieldName(element: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement): string {
  const label = element.labels?.[0]?.textContent ?? element.getAttribute('aria-label') ?? element.getAttribute('placeholder');
  return clean(label ?? element.name);
}

const quoted = (kind: string, name: string) => (name ? `${kind} "${name}"` : kind);

const CELLS = 'td, th, [role=cell], [role=gridcell], [role=columnheader]';
const ROWS = 'tr, [role=row]';

/** A cell becomes its column (column "Status" of table "Bookings"): the column is what the client marks. */
function cellColumn(cell: Element): string {
  const row = cell.closest(ROWS);
  const table = cell.closest('table, [role=table], [role=grid]');
  const tableName = table?.getAttribute('aria-label');
  const suffix = tableName ? ` of table "${clean(tableName)}"` : '';
  if (!row || !table) return 'table cell';
  const index = [...row.querySelectorAll(CELLS)].filter((item) => item.closest(ROWS) === row).indexOf(cell);
  const header = [...table.querySelectorAll('th, [role=columnheader]')][index];
  return header ? `column "${nameOf(header)}"${suffix}` : `table cell${suffix}`;
}

/** Describes an element in terms that mean something to whoever reads the screen code, or null if it is just a box. */
function describe(element: Element): string | null {
  const tag = element.tagName.toLowerCase();
  const role = element.getAttribute('role');
  if (/^h[1-6]$/.test(tag)) return quoted('title', nameOf(element));
  if (tag === 'button' || role === 'button') return quoted('button', nameOf(element));
  if (role === 'tab') return quoted('tab', nameOf(element));
  if (tag === 'a') return quoted('link', nameOf(element));
  if (element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement) {
    return quoted('field', fieldName(element));
  }
  if (tag === 'th' || role === 'columnheader') return quoted('column', nameOf(element));
  if (tag === 'td' || role === 'cell' || role === 'gridcell') return cellColumn(element);
  if (tag === 'table' || role === 'table' || role === 'grid') {
    const headers = [...element.querySelectorAll('th, [role=columnheader]')].map(nameOf).filter(Boolean).slice(0, 5);
    const label = element.getAttribute('aria-label');
    return `table${label ? ` "${clean(label)}"` : ''}${headers.length ? ` (columns: ${headers.join(', ')})` : ''}`;
  }
  if (tag === 'img' || role === 'img') return quoted('image', clean(element.getAttribute('alt') ?? element.getAttribute('aria-label')));
  if (tag === 'nav' || role === 'navigation') return quoted('navigation', clean(element.getAttribute('aria-label')));
  if (role === 'dialog') return quoted('dialog', nameOf(element.querySelector('h1, h2, h3') ?? element));
  if (tag === 'label') return quoted('label', nameOf(element));
  if (tag === 'p' || tag === 'li' || tag === 'dt' || tag === 'dd') return quoted('text', nameOf(element));
  return null;
}

/** Walks up from the point until it finds something describable (a few levels at most: past that it is layout). */
function meaningfulAt(element: Element | null): string | null {
  let current = element;
  for (let depth = 0; current && depth < 5; depth += 1) {
    const description = describe(current);
    if (description) return description;
    current = current.parentElement;
  }
  return null;
}

/** Heading of the block that contains the element: the card, section or page the sketch landed on. */
function containerHeading(element: Element | null): string | null {
  let current = element;
  while (current && current !== document.body) {
    const heading = current.querySelector(':scope > h1, :scope > h2, :scope > h3, :scope > h4, :scope > * > h1, :scope > * > h2, :scope > * > h3, :scope > * > h4');
    if (heading && nameOf(heading)) return `inside the "${nameOf(heading)}" block`;
    current = current.parentElement;
  }
  return null;
}

/** The closest heading above the area and in the same horizontal band. */
function headingAbove(rect: Rect): string | null {
  let best: { name: string; bottom: number } | null = null;
  for (const heading of document.querySelectorAll('h1, h2, h3, h4')) {
    const box = heading.getBoundingClientRect();
    const overlaps = box.left < rect.x + rect.width && box.right > rect.x;
    if (!overlaps || box.bottom > rect.y + 4 || box.width === 0) continue;
    if (!best || box.bottom > best.bottom) best = { name: nameOf(heading), bottom: box.bottom };
  }
  return best?.name ? `below the title "${best.name}"` : null;
}

function describeRegion(rect: Rect): string[] {
  const counts = new Map<string, number>();
  const hits: Element[] = [];
  const steps = 4;
  for (let row = 0; row <= steps; row += 1) {
    for (let column = 0; column <= steps; column += 1) {
      const x = rect.x + (rect.width * column) / steps;
      const y = rect.y + (rect.height * row) / steps;
      const element = document.elementFromPoint(Math.min(x, innerWidth - 1), Math.min(y, innerHeight - 1));
      if (!element) continue;
      hits.push(element);
      const description = meaningfulAt(element);
      if (description) counts.set(description, (counts.get(description) ?? 0) + 1);
    }
  }
  const anchors = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([description]) => description);
  if (anchors.length === 0) anchors.push('empty area');

  const center = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) ?? hits[0] ?? null;
  const context = [containerHeading(center), headingAbove(rect)].filter((item): item is string => Boolean(item));
  for (const item of context) if (!anchors.includes(item)) anchors.push(item);
  return anchors.slice(0, MAX_ANCHORS).map((anchor) => anchor.slice(0, 160));
}

/* ---------- image ---------- */

/**
 * modern-screenshot reads the browser default styles from a helper iframe, but here (sandbox without
 * allow-same-origin) that iframe gets another origin and cannot be read. A shadow root with
 * `all: initial` on the host gives the same result without leaving this document: none of the app CSS reaches it.
 */
function defaultStylesSandbox(): HTMLIFrameElement {
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'all: initial; position: fixed; top: 0; left: -10000px; width: 0; height: 0; overflow: hidden;';
  const body = document.createElement('div');
  host.attachShadow({ mode: 'closed' }).appendChild(body);
  document.body.appendChild(host);
  const sandbox = {
    contentWindow: {
      document: {
        body,
        createElement: (name: string) => document.createElement(name),
        createElementNS: (namespace: string, name: string) => document.createElementNS(namespace, name),
      },
      getComputedStyle: (element: Element, pseudo?: string | null) => getComputedStyle(element, pseudo),
    },
    remove: () => host.remove(),
  };
  return sandbox as unknown as HTMLIFrameElement;
}

async function captureViewport(): Promise<string | null> {
  const root = document.getElementById('root') ?? document.body;
  try {
    const context = await createContext(root, {
      width: innerWidth,
      height: innerHeight,
      scale: 1,
      backgroundColor: getComputedStyle(document.body).backgroundColor || '#ffffff',
      timeout: 10_000,
      // Scrolling areas (the page content) come out at the position the client was looking at.
      features: { restoreScrollPosition: true },
      autoDestruct: true,
    });
    context.sandbox = defaultStylesSandbox();
    return await domToPng(context);
  } catch (error) {
    console.warn('Could not capture the screen for the sketch.', error);
    return null;
  }
}

/* ---------- bridge ---------- */

const toStudio = (message: Record<string, unknown>) => window.parent.postMessage({ source: FROM_PREVIEW, ...message }, '*');

export function StudioBridge() {
  const { current } = usePrototype();
  const screenId = current?.id;
  const screenTitle = current?.title;
  const embedded = window.parent !== window;

  useEffect(() => {
    if (embedded) toStudio({ type: 'screen', screen: screenId ? { id: screenId, title: screenTitle } : null });
  }, [embedded, screenId, screenTitle]);

  useEffect(() => {
    if (!embedded) return;
    const screen = screenId ? { id: screenId, title: screenTitle } : null;
    const onMessage = async (event: MessageEvent) => {
      if (event.source !== window.parent || !isCaptureRequest(event.data)) return;
      const { id, regions } = event.data;
      const described = regions.map(describeRegion);
      const image = await captureViewport();
      toStudio({
        type: 'capture-result',
        id,
        screen,
        viewport: { width: innerWidth, height: innerHeight },
        regions: described.map((anchors) => ({ anchors })),
        image,
      });
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [embedded, screenId, screenTitle]);

  return null;
}
