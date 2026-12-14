import type { ElementType, HTMLAttributes, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../lib/cn';
import { GAP, type Space } from '../lib/types';
import { Icon } from './Icon';
import { Badge } from './display';

/* ---------- AppShell: headbar + rail + main area ---------- */

export interface AppShellProps {
  /** Usually a <Rail>. */
  rail?: ReactNode;
  /** The gradient strip at the top of the product. Default true. */
  headbar?: boolean;
  /** No padding in the main area (for layouts that fill the screen). */
  flush?: boolean;
  children: ReactNode;
}

export function AppShell({ rail, headbar = true, flush = false, children }: AppShellProps) {
  return (
    <div className="flex h-full flex-col overflow-hidden bg-surface">
      {headbar && <div className="h-1.5 flex-none bg-headbar" />}
      <div className="flex min-h-0 flex-1">
        {rail}
        <main className={cn('min-w-0 flex-1', flush ? 'flex flex-col overflow-hidden' : 'overflow-auto px-10 pt-9 pb-6')}>
          {children}
        </main>
      </div>
    </div>
  );
}

export interface RailProps {
  /** Top of the rail (logo or mark). */
  logo?: ReactNode;
  /** Items at the bottom of the rail (help, settings, user). */
  footer?: ReactNode;
  label?: string;
  children: ReactNode;
}

export function Rail({ logo, footer, label = 'Main navigation', children }: RailProps) {
  return (
    <nav className="flex w-14 flex-none flex-col items-center gap-1 bg-surface-muted py-3" aria-label={label}>
      {logo && <div className="mb-2 grid h-10 place-items-center">{logo}</div>}
      <div className="flex flex-1 flex-col items-center gap-1">{children}</div>
      {footer && <div className="flex flex-col items-center gap-1">{footer}</div>}
    </nav>
  );
}

export interface RailItemProps {
  icon: LucideIcon;
  /** Shown as a tooltip and to screen readers. */
  label: string;
  active?: boolean;
  onClick?: () => void;
}

/** Classes of a rail item, for rendering the item as a link (e.g. the router's <Link>). */
export function railItemClasses(active = false): string {
  return cn(
    'relative grid size-10 cursor-pointer place-items-center rounded-lg text-icon transition-colors hover:bg-surface-strong hover:text-fg-heading',
    active &&
      'bg-surface text-action shadow-sm hover:bg-surface hover:text-action before:absolute before:inset-y-2.5 before:-left-2 before:w-[3px] before:rounded-r-[3px] before:bg-action',
  );
}

export function RailItem({ icon, label, active = false, onClick }: RailItemProps) {
  return (
    <button
      type="button"
      className={railItemClasses(active)}
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      title={label}
      onClick={onClick}
    >
      <Icon icon={icon} size={20} tone="inherit" />
    </button>
  );
}

/* ---------- Page header ---------- */

export interface PageHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Marks the feature as beta, as in the product. */
  beta?: boolean;
  /** Usually <Breadcrumbs>. */
  breadcrumbs?: ReactNode;
  /** Buttons to the right of the title. */
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, beta, breadcrumbs, actions }: PageHeaderProps) {
  return (
    <header className="flex items-start gap-4">
      <div className="min-w-0 flex-1">
        {breadcrumbs}
        <h1 className="flex min-h-10.5 items-center gap-2 text-2xl font-semibold text-fg-strong">
          {title}
          {beta && <Badge>Beta</Badge>}
        </h1>
        {subtitle && <p className="mt-1 text-fg-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex min-h-10.5 flex-none items-center gap-2">{actions}</div>}
    </header>
  );
}

/* ---------- Layout primitives ---------- */

const ALIGN = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
  baseline: 'items-baseline',
} as const;
const JUSTIFY = { start: 'justify-start', center: 'justify-center', end: 'justify-end', between: 'justify-between' } as const;

export interface StackProps extends HTMLAttributes<HTMLElement> {
  gap?: Space;
  direction?: 'column' | 'row';
  align?: keyof typeof ALIGN;
  justify?: keyof typeof JUSTIFY;
  wrap?: boolean;
  /** Takes the remaining space of the flex parent. */
  grow?: boolean;
  as?: ElementType;
}

/** Column flex with a scale gap. Same as `flex flex-col gap-4`; use the classes directly if you prefer. */
export function Stack({
  gap = 4,
  direction = 'column',
  align,
  justify,
  wrap,
  grow,
  as: Element = 'div',
  className,
  ...props
}: StackProps) {
  return (
    <Element
      className={cn(
        'flex',
        direction === 'row' ? 'flex-row' : 'flex-col',
        GAP[gap],
        align && ALIGN[align],
        justify && JUSTIFY[justify],
        wrap && 'flex-wrap',
        grow && 'min-w-0 flex-1',
        className,
      )}
      {...props}
    />
  );
}

/** Row stack, center aligned: toolbars, button groups, chips. */
export function Inline({ gap = 2, align = 'center', ...props }: Omit<StackProps, 'direction'>) {
  return <Stack direction="row" gap={gap} align={align} {...props} />;
}

const COLUMNS: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  5: 'grid-cols-5',
  6: 'grid-cols-6',
  7: 'grid-cols-7',
  8: 'grid-cols-8',
  9: 'grid-cols-9',
  10: 'grid-cols-10',
  11: 'grid-cols-11',
  12: 'grid-cols-12',
};

export interface GridProps extends HTMLAttributes<HTMLElement> {
  /** Number of equal columns (1 to 12) or a grid-template-columns value, e.g. "2fr 1fr". */
  columns?: number | string;
  gap?: Space;
  as?: ElementType;
}

export function Grid({ columns = 2, gap = 4, as: Element = 'div', className, style, ...props }: GridProps) {
  const preset = typeof columns === 'number' ? COLUMNS[columns] : undefined;
  const template = preset ? undefined : typeof columns === 'number' ? `repeat(${columns}, minmax(0, 1fr))` : columns;
  return (
    <Element
      className={cn('grid', preset, GAP[gap], className)}
      style={template ? { gridTemplateColumns: template, ...style } : style}
      {...props}
    />
  );
}

export function Divider({ vertical = false, className }: { vertical?: boolean; className?: string }) {
  return vertical ? (
    <span className={cn('mx-2 w-px self-stretch bg-line-subtle', className)} role="separator" aria-orientation="vertical" />
  ) : (
    <hr className={cn('my-4 h-px border-0 bg-line-subtle', className)} />
  );
}
