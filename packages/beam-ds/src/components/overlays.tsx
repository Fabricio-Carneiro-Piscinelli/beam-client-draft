import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Ellipsis, X } from 'lucide-react';
import { cn } from '../lib/cn';
import { Icon } from './Icon';
import { IconButton } from './Button';

function useEscape(active: boolean, onEscape: () => void) {
  useEffect(() => {
    if (!active) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onEscape();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [active, onEscape]);
}

function Overlay({ onClose }: { onClose: () => void }) {
  return <div className="fixed inset-0 z-100 bg-overlay backdrop-blur-[2px]" onClick={onClose} />;
}

const HEAD = 'flex items-center gap-2 px-6 pt-6';
const TITLE = 'min-w-0 flex-1 truncate text-xl font-semibold text-fg-heading';
const FOOT = 'flex justify-end gap-2 border-t border-line-subtle px-6 py-4';

/* ---------- Drawer ---------- */

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  /** Small text before the title (ID, code). */
  meta?: ReactNode;
  /** Width in px. Default 640 (the product's contract drawer is 774). */
  width?: number;
  /** Footer buttons. */
  footer?: ReactNode;
  /** Header buttons, before the close button. */
  actions?: ReactNode;
  closeLabel?: string;
  children: ReactNode;
}

/** Side panel to view or edit an item without leaving the list. */
export function Drawer({ open, onClose, title, meta, width = 640, footer, actions, closeLabel = 'Close', children }: DrawerProps) {
  const titleId = useId();
  useEscape(open, onClose);
  if (!open) return null;
  return (
    <>
      <Overlay onClose={onClose} />
      <aside
        className="fixed inset-y-0 right-0 z-101 flex flex-col bg-surface shadow-drawer"
        style={{ width: `min(${width}px, 100vw)` }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className={HEAD}>
          {meta && <span className="text-sm text-fg-placeholder">{meta}</span>}
          <h2 id={titleId} className={TITLE}>
            {title}
          </h2>
          {actions}
          <IconButton icon={X} label={closeLabel} onClick={onClose} />
        </header>
        <div className="min-h-0 flex-1 overflow-auto px-6 pt-5 pb-6">{children}</div>
        {footer && <footer className={FOOT}>{footer}</footer>}
      </aside>
    </>
  );
}

/* ---------- Modal ---------- */

const MODAL_WIDTHS = { sm: 400, md: 560, lg: 760 } as const;

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  /** sm 400px, md 560px (default), lg 760px. */
  size?: keyof typeof MODAL_WIDTHS;
  footer?: ReactNode;
  closeLabel?: string;
  children?: ReactNode;
}

/** Centered dialog: confirmations and short forms. */
export function Modal({ open, onClose, title, description, size = 'md', footer, closeLabel = 'Close', children }: ModalProps) {
  const titleId = useId();
  useEscape(open, onClose);
  if (!open) return null;
  return (
    <>
      <Overlay onClose={onClose} />
      <div
        className="fixed top-1/2 left-1/2 z-101 flex max-h-[calc(100vh-64px)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-xl bg-surface shadow-modal"
        style={{ width: `min(${MODAL_WIDTHS[size]}px, calc(100vw - 32px))` }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className={HEAD}>
          <h2 id={titleId} className={TITLE}>
            {title}
          </h2>
          <IconButton icon={X} label={closeLabel} onClick={onClose} />
        </header>
        {description && <p className="px-6 pt-1 text-fg-muted">{description}</p>}
        {children && <div className="min-h-0 flex-1 overflow-auto px-6 py-5">{children}</div>}
        {footer && <footer className={FOOT}>{footer}</footer>}
      </div>
    </>
  );
}

/* ---------- ActionMenu ---------- */

export interface ActionMenuItem {
  label: ReactNode;
  icon?: LucideIcon;
  onSelect: () => void;
  danger?: boolean;
  disabled?: boolean;
}

export interface ActionMenuProps {
  items: ActionMenuItem[];
  /** Name of the "…" button. */
  label?: string;
  /** Trigger icon. Default: ellipsis. */
  icon?: LucideIcon;
  /** Opens aligned to the left of the trigger. */
  alignStart?: boolean;
}

/** "…" menu of actions for a row or a record. */
export function ActionMenu({ items, label = 'More actions', icon = Ellipsis, alignStart = false }: ActionMenuProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEscape(open, () => setOpen(false));

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  return (
    <div ref={root} className="relative inline-flex" onClick={(event) => event.stopPropagation()}>
      <IconButton icon={icon} label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((value) => !value)} />
      {open && (
        <div
          className={cn(
            'absolute top-[calc(100%+4px)] z-102 min-w-[180px] rounded-lg border border-line-subtle bg-surface p-1 shadow-md',
            alignStart ? 'left-0' : 'right-0',
          )}
          role="menu"
        >
          {items.map((item, index) => (
            <button
              key={index}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              className={cn(
                'flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-[7px] text-left text-ui hover:bg-surface-muted focus-visible:bg-surface-muted focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
                item.danger ? 'text-negative' : 'text-fg hover:text-fg-heading focus-visible:text-fg-heading',
              )}
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
            >
              {item.icon && <Icon icon={item.icon} size={14} tone="inherit" />}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
