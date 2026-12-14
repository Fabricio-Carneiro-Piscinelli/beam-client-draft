import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../lib/cn';
import { Icon } from './Icon';
import { IconButton } from './Button';
import { Count } from './display';

/* ---------- Tabs ---------- */

export interface TabItem<Id extends string = string> {
  id: Id;
  label: ReactNode;
  count?: number;
  icon?: LucideIcon;
}

export interface TabsProps<Id extends string = string> {
  items: TabItem<Id>[];
  value: Id;
  onChange: (id: Id) => void;
  /** view: views of a list (default). underline: tabs of a record or drawer. */
  variant?: 'view' | 'underline';
  label?: string;
  className?: string;
}

export function Tabs<Id extends string = string>({ items, value, onChange, variant = 'view', label, className }: TabsProps<Id>) {
  const underline = variant === 'underline';
  return (
    <div
      className={cn(
        // The baseline is an inset shadow: the active tab's border sits on top of it without a negative margin.
        'flex items-end overflow-x-auto',
        underline ? 'gap-7 shadow-[inset_0_-2px_0_var(--color-line-subtle)]' : 'gap-6 shadow-[inset_0_-1px_0_var(--color-line-subtle)]',
        className,
      )}
      role="tablist"
      aria-label={label}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            className={cn(
              'flex cursor-pointer items-center whitespace-nowrap border-b-2 border-transparent px-1 pb-2 text-fg-muted hover:text-fg-heading',
              underline ? 'gap-2' : 'gap-2.5',
              active && 'border-action font-medium text-fg-heading',
            )}
            onClick={() => onChange(item.id)}
          >
            {item.icon && <Icon icon={item.icon} size={16} tone="inherit" />}
            {item.label}
            {item.count !== undefined && <Count>{item.count}</Count>}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- SegmentedControl ---------- */

export interface SegmentedControlProps<Value extends string = string> {
  options: Array<{ value: Value; label: ReactNode }>;
  value: Value;
  onChange: (value: Value) => void;
  label?: string;
}

/** Switches between a few exclusive options (Month / Quarter / Year). */
export function SegmentedControl<Value extends string = string>({
  options,
  value,
  onChange,
  label,
}: SegmentedControlProps<Value>) {
  return (
    <div className="inline-flex overflow-hidden rounded-sm border border-line bg-surface" role="radiogroup" aria-label={label}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            className={cn(
              'min-h-7 cursor-pointer border-l border-line px-2.5 text-sm font-medium first:border-l-0',
              active ? 'bg-action text-white' : 'text-fg hover:bg-surface-muted',
            )}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Breadcrumbs ---------- */

export interface BreadcrumbItem {
  label: ReactNode;
  onClick?: () => void;
}

export function Breadcrumbs({ items, label = 'Breadcrumb' }: { items: BreadcrumbItem[]; label?: string }) {
  return (
    <nav className="mb-2 flex flex-wrap items-center gap-1 text-ui text-fg-subtle" aria-label={label}>
      {items.map((item, index) => {
        const last = index === items.length - 1;
        return (
          <span key={index} className="contents">
            <button
              type="button"
              className={cn(last ? 'cursor-default font-medium text-fg-heading' : 'cursor-pointer hover:text-link')}
              aria-current={last ? 'page' : undefined}
              onClick={last ? undefined : item.onClick}
            >
              {item.label}
            </button>
            {!last && <Icon icon={ChevronRight} size={12} tone="muted" />}
          </span>
        );
      })}
    </nav>
  );
}

/* ---------- Pagination ---------- */

export interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  /** Text on the left. Default: "1–25 / 240". */
  summary?: ReactNode;
  /** Extra content on the right (e.g. an items-per-page selector). */
  extra?: ReactNode;
  previousLabel?: string;
  nextLabel?: string;
}

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  summary,
  extra,
  previousLabel = 'Previous page',
  nextLabel = 'Next page',
}: PaginationProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <div className="flex min-h-10 items-center justify-between gap-4 whitespace-nowrap border-b border-line-subtle py-2 text-sm text-fg-subtle">
      <span>{summary ?? `${from}–${to} / ${total}`}</span>
      <div className="flex items-center gap-2">
        {extra}
        <IconButton icon={ChevronLeft} label={previousLabel} disabled={page <= 1} onClick={() => onPageChange(page - 1)} />
        <span className="inline-grid h-6 min-w-6 place-items-center rounded-lg border border-line bg-surface px-1.5 text-fg">{page}</span>
        <span>/ {pageCount}</span>
        <IconButton
          icon={ChevronRight}
          label={nextLabel}
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
        />
      </div>
    </div>
  );
}
