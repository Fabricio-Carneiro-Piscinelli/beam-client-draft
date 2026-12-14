// Prototype navigation. Managed by the Studio: do not edit.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ComponentType, type ReactNode } from 'react';
import type { LucideIcon } from '@beam/ds/icons';

export interface ScreenDefinition {
  /** kebab-case and unique. Shows up in the preview URL: #/asset-list. */
  id: string;
  /** Screen name in the prototype selector. */
  title: string;
  /** One sentence: what the screen shows and which part of the need it covers. */
  description?: string;
  component: ComponentType;
  /** Main screens: an item in the product rail (icon + label). */
  rail?: { label: string; icon: LucideIcon };
  /** Detail screens: id of the main screen whose rail item stays active. */
  railParent?: string;
  /** app (default): inside the Beam frame. none: full screen (login, external portal, email). */
  frame?: 'app' | 'none';
}

export type ScreenParams = Record<string, string>;

interface PrototypeState {
  screens: ScreenDefinition[];
  current: ScreenDefinition | undefined;
  params: ScreenParams;
  /** Goes to another screen: go('asset-detail', { id: 'AST-0142' }). */
  go: (screenId: string, params?: ScreenParams) => void;
  back: () => void;
}

const PrototypeContext = createContext<PrototypeState | null>(null);

function parseHash(): { id: string | undefined; params: ScreenParams } {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [id, query = ''] = raw.split('?');
  return { id: id ? decodeURIComponent(id) : undefined, params: Object.fromEntries(new URLSearchParams(query)) };
}

function toHash(id: string, params: ScreenParams = {}): string {
  const query = new URLSearchParams(params).toString();
  return `#/${encodeURIComponent(id)}${query ? `?${query}` : ''}`;
}

export function PrototypeProvider({ screens, children }: { screens: ScreenDefinition[]; children: ReactNode }) {
  const [location, setLocation] = useState(parseHash);

  useEffect(() => {
    const update = () => setLocation(parseHash());
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  const go = useCallback((screenId: string, params?: ScreenParams) => {
    window.location.hash = toHash(screenId, params);
  }, []);
  const back = useCallback(() => window.history.back(), []);

  const value = useMemo<PrototypeState>(() => {
    const current = screens.find((screen) => screen.id === location.id) ?? screens[0];
    return { screens, current, params: current?.id === location.id ? location.params : {}, go, back };
  }, [screens, location, go, back]);

  return <PrototypeContext.Provider value={value}>{children}</PrototypeContext.Provider>;
}

/**
 * Navigation between the draft screens.
 *
 *   const { go, params } = usePrototype();
 *   <Button onClick={() => go('asset-detail', { id: asset.id })}>Open</Button>
 *   const asset = assets.find((item) => item.id === params.id) ?? assets[0];
 */
export function usePrototype(): PrototypeState {
  const state = useContext(PrototypeContext);
  if (!state) throw new Error('usePrototype must be used inside PreviewShell.');
  return state;
}
