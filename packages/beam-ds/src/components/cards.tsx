import { Children, type HTMLAttributes, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../lib/cn';
import { chartColor, type ChartColor } from '../lib/types';
import { Icon } from './Icon';
import { Dot } from './display';

/* ---------- Card ---------- */

const CARD_VARIANTS = {
  default: 'border-line-subtle bg-surface',
  muted: 'border-transparent bg-surface-muted',
  selected: 'border-blue-100 bg-surface-selected',
} as const;
const CARD_PADDING = { none: 'p-0', md: 'p-4', lg: 'px-6 pt-[22px] pb-6' } as const;

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: ReactNode;
  /** Gray text after the title (count, period). */
  meta?: ReactNode;
  icon?: LucideIcon;
  /** On the right of the header: links, SegmentedControl, small buttons. */
  actions?: ReactNode;
  /** default: white with a border. muted: gray background. selected: light blue highlight. */
  variant?: keyof typeof CARD_VARIANTS;
  /** md 16px (default), lg 24px (record panels), none (flush content). */
  padding?: keyof typeof CARD_PADDING;
  /** Clickable card (shadow on hover). */
  interactive?: boolean;
}

export function Card({
  title,
  meta,
  icon,
  actions,
  variant = 'default',
  padding = 'md',
  interactive = false,
  className,
  children,
  ...props
}: CardProps) {
  const hasHead = Boolean(title || actions);
  return (
    <section
      className={cn(
        'min-w-0 rounded-lg border',
        CARD_VARIANTS[variant],
        CARD_PADDING[padding],
        interactive && 'cursor-pointer transition-[border-color,box-shadow] hover:border-line hover:shadow-md',
        className,
      )}
      {...props}
    >
      {hasHead && (
        <header className="mb-3 flex min-h-[22px] items-center gap-1.5 text-fg-muted">
          {icon && <Icon icon={icon} tone="heading" />}
          {title && <h3 className={cn('font-semibold text-fg-heading', padding === 'lg' ? 'text-lg' : 'text-md')}>{title}</h3>}
          {meta && <span className="text-fg-placeholder">{meta}</span>}
          {actions && <div className="ml-auto flex items-center gap-2 text-sm">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

/* ---------- KPIs ---------- */

/** Row of KPIs separated by vertical dividers. */
export function KpiGroup({ children }: { children: ReactNode }) {
  const count = Math.max(1, Children.count(children));
  return (
    <div className="grid" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
      {children}
    </div>
  );
}

export interface KpiProps {
  label: ReactNode;
  value: ReactNode;
  /** Text after the value ("assets", "this month"). */
  caption?: ReactNode;
  /** Change, e.g. "+12%". */
  delta?: ReactNode;
  trend?: 'up' | 'down';
  /** Color of the dot before the label. */
  color?: ChartColor;
}

export function Kpi({ label, value, caption, delta, trend, color }: KpiProps) {
  return (
    <div className="min-w-0 border-l border-line-subtle px-4 first:border-l-0 first:pl-0">
      <p className="flex items-center gap-2 text-sm font-medium text-fg-heading">
        {color && <Dot color={chartColor(color, 0)} />}
        {label}
      </p>
      <p className="mt-1.5 flex items-baseline gap-2 whitespace-nowrap text-sm text-fg-muted">
        <b className="text-3xl font-semibold text-fg-heading">{value}</b>
        {delta && (
          <em className={cn('text-md font-medium not-italic', trend === 'up' && 'text-green-500', trend === 'down' && 'text-negative')}>
            {delta}
          </em>
        )}
        {caption}
      </p>
    </div>
  );
}

/* ---------- StatCard ---------- */

const STAT_TONES = {
  teal: 'text-teal-500',
  heading: 'text-fg-heading',
  positive: 'text-green-500',
  blue: 'text-blue-500',
  warning: 'text-yellow-500',
  negative: 'text-negative',
} as const;

export interface StatCardProps {
  label: ReactNode;
  value: ReactNode;
  caption?: ReactNode;
  /** Number color. teal is the dashboard default. */
  tone?: keyof typeof STAT_TONES;
}

/** Centered highlight number, as in the Dashboard and the asset forecast. */
export function StatCard({ label, value, caption, tone = 'teal' }: StatCardProps) {
  return (
    <div className="min-w-0 rounded-lg border border-line-subtle bg-surface px-1.5 pt-4 pb-[18px] text-center">
      <span className="block truncate text-2xs font-medium uppercase tracking-[0.05em] text-fg-muted">{label}</span>
      <b className={cn('mt-1.5 mb-1 block text-2xl font-semibold', STAT_TONES[tone])}>{value}</b>
      {caption && <small className="block text-sm text-fg-muted">{caption}</small>}
    </div>
  );
}

/* ---------- KeyValueList ---------- */

export interface KeyValueItem {
  label: ReactNode;
  value: ReactNode;
  icon?: LucideIcon;
}

export interface KeyValueListProps {
  items: KeyValueItem[];
  /** plain: rows with dividers (summaries). filled: fields in gray blocks (asset record sidebar). */
  variant?: 'plain' | 'filled';
}

export function KeyValueList({ items, variant = 'plain' }: KeyValueListProps) {
  const filled = variant === 'filled';
  return (
    <dl className={cn('flex flex-col', filled ? 'gap-2.5' : 'divide-y divide-line-subtle')}>
      {items.map((item, index) => (
        <div
          key={index}
          className={cn(
            'flex min-w-0 items-center justify-between gap-3',
            filled
              ? 'min-h-10.5 rounded-lg bg-surface-muted px-4 font-medium text-fg-heading'
              : 'py-[5px] text-sm leading-[22px] text-fg-muted',
          )}
        >
          <dt className={cn('flex min-w-0 items-center gap-2.5 truncate', filled && 'font-normal text-fg')}>
            {item.icon && <Icon icon={item.icon} />}
            {item.label}
          </dt>
          <dd className={cn('flex min-w-0 items-center gap-2 text-end', !filled && 'font-semibold text-fg-heading')}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ---------- ProgressBar ---------- */

export interface ProgressBarProps {
  /** 0 to 100. Ignored when `segments` is set. */
  value?: number;
  color?: ChartColor;
  /** Stacked bar: each segment as a % of the total. */
  segments?: Array<{ value: number; color?: ChartColor; label?: string }>;
  label?: ReactNode;
  /** Text to the right of the label (e.g. "72%" or "18 of 25"). */
  valueLabel?: ReactNode;
  size?: 'md' | 'lg';
}

export function ProgressBar({ value = 0, color = 'green', segments, label, valueLabel, size = 'md' }: ProgressBarProps) {
  const parts = segments ?? [{ value, color }];
  return (
    <div className="flex flex-col gap-1.5">
      {(label || valueLabel) && (
        <div className="flex justify-between text-sm text-fg-muted">
          <span>{label}</span>
          <span>{valueLabel}</span>
        </div>
      )}
      <div
        className={cn('flex gap-0.5 overflow-hidden bg-surface-strong', size === 'lg' ? 'h-2 rounded-[4px]' : 'h-1.5 rounded-[3px]')}
        role="progressbar"
        aria-valuenow={segments ? undefined : value}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        {parts.map((part, index) => (
          <i
            key={index}
            className="h-full rounded-[inherit]"
            title={'label' in part ? part.label : undefined}
            style={{ width: `${Math.max(0, Math.min(100, part.value))}%`, background: chartColor(part.color, index) }}
          />
        ))}
      </div>
    </div>
  );
}
