import type { HTMLAttributes, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../lib/cn';
import type { StatusTone, Tone } from '../lib/types';
import { Icon } from './Icon';

/* ---------- Tag ---------- */

const TAG_TONES: Record<Tone, string> = {
  neutral: 'bg-neutral-200 text-neutral-800',
  blue: 'bg-blue-100 text-blue-600',
  violet: 'bg-violet-100 text-violet-600',
  yellow: 'bg-yellow-100 text-yellow-600',
  green: 'bg-green-200 text-green-600',
  red: 'bg-red-100 text-red-600',
  teal: 'bg-teal-100 text-teal-600',
  orange: 'bg-orange-100 text-orange-600',
  pink: 'bg-pink-100 text-pink-600',
};

export interface TagProps {
  tone?: Tone;
  icon?: LucideIcon;
  className?: string;
  children: ReactNode;
}

/** Category, type or short label (e.g. "Camera", "Annual contract"). For state, use Status. */
export function Tag({ tone = 'neutral', icon, className, children }: TagProps) {
  return (
    <span
      className={cn(
        'inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-[3px] text-sm font-medium',
        TAG_TONES[tone],
        className,
      )}
    >
      {icon && <Icon icon={icon} size={12} tone="inherit" />}
      {children}
    </span>
  );
}

/** Groups several Tags with spacing and wrapping. */
export function TagList({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex flex-wrap gap-2', className)}>{children}</div>;
}

/* ---------- Status ---------- */

const STATUS_DOTS: Record<StatusTone, string> = {
  positive: 'bg-positive ring-green-200',
  warning: 'bg-warning ring-yellow-200',
  negative: 'bg-negative ring-red-200',
  info: 'bg-info ring-blue-200',
  off: 'bg-neutral-600 ring-neutral-300',
};

export interface StatusProps {
  /** positive: in use/ok. warning: attention. negative: failed/overdue. info: in progress. off: inactive. */
  tone?: StatusTone;
  className?: string;
  children: ReactNode;
}

export function Status({ tone = 'positive', className, children }: StatusProps) {
  return (
    <span className={cn('inline-flex items-center gap-2 whitespace-nowrap font-medium text-fg-heading', className)}>
      <span className={cn('mx-[3px] size-2 flex-none rounded-full ring-3', STATUS_DOTS[tone])} aria-hidden />
      {children}
    </span>
  );
}

/** Color dot for legends and KPIs. `color` is a CSS value, e.g. var(--color-positive). */
export function Dot({ color = 'var(--color-positive)' }: { color?: string }) {
  return <span className="inline-block size-2 flex-none rounded-full" style={{ background: color }} aria-hidden />;
}

/* ---------- Avatar ---------- */

export type AvatarTone = 'blue' | 'violet' | 'green' | 'yellow' | 'neutral';

const AVATAR_SIZES = {
  sm: 'size-4 text-[7px]',
  md: 'size-6 text-[10px]',
  lg: 'size-8 text-[12px]',
  xl: 'size-10 text-[14px]',
} as const;

const AVATAR_TONES: Record<AvatarTone, string> = {
  blue: 'bg-blue-100 text-blue-600',
  violet: 'bg-violet-100 text-violet-600',
  green: 'bg-green-100 text-green-600',
  yellow: 'bg-yellow-100 text-yellow-600',
  neutral: 'border-transparent bg-neutral-200 text-neutral-800',
};

export interface AvatarProps {
  /** Full name: the initials are computed. */
  name: string;
  src?: string;
  size?: keyof typeof AVATAR_SIZES;
  tone?: AvatarTone;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0]![0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]![0] ?? '') : '';
  return (first + last).toUpperCase();
}

export function Avatar({ name, src, size = 'md', tone = 'blue' }: AvatarProps) {
  return (
    <span
      className={cn(
        'inline-grid flex-none place-items-center overflow-hidden rounded-full border border-line font-semibold uppercase leading-none',
        AVATAR_SIZES[size],
        AVATAR_TONES[tone],
      )}
      title={name}
    >
      {src ? <img src={src} alt={name} className="size-full object-cover" /> : <span aria-hidden>{initials(name)}</span>}
      {!src && <span className="sr-only">{name}</span>}
    </span>
  );
}

export interface UserLabelProps {
  name: string;
  tone?: AvatarTone;
  /** Secondary text next to the name (role, email). */
  detail?: ReactNode;
}

/** Avatar + name, as in the "Owner" columns of tables. */
export function UserLabel({ name, tone, detail }: UserLabelProps) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <Avatar name={name} tone={tone} />
      <span className="min-w-0 truncate">{name}</span>
      {detail && <span className="text-fg-subtle">{detail}</span>}
    </span>
  );
}

/* ---------- Count, Badge, Code, Thumbnail ---------- */

/** Counter next to tabs and titles. */
export function Count({ children, active = false }: { children: ReactNode; active?: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center rounded-sm px-1.5 text-sm font-medium',
        active ? 'bg-action text-white' : 'bg-surface-strong text-fg',
      )}
    >
      {children}
    </span>
  );
}

const BADGE_TONES = {
  beta: 'bg-beta text-white',
  blue: 'bg-blue-100 text-blue-600',
  neutral: 'bg-surface-strong text-fg-muted',
} as const;

export interface BadgeProps {
  /** beta: brand gradient (default). blue and neutral: subtle ("New", "Coming soon"). */
  tone?: keyof typeof BADGE_TONES;
  children: ReactNode;
}

export function Badge({ tone = 'beta', children }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-lg px-[7px] text-[9px] leading-4 font-semibold uppercase tracking-[0.04em]',
        BADGE_TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

/** Code, serial number, ID: monospace font on a gray background. */
export function Code({ children, className, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <code
      className={cn(
        'inline-flex h-6 items-center whitespace-nowrap rounded-sm bg-surface-strong px-2 font-mono text-sm font-medium text-fg',
        className,
      )}
      {...props}
    >
      {children}
    </code>
  );
}

const THUMB_SIZES = { sm: 'size-7 rounded-sm', md: 'size-10 rounded-md', lg: 'size-[82px] rounded-lg' } as const;

export interface ThumbnailProps {
  icon?: LucideIcon;
  src?: string;
  alt?: string;
  /** sm 28px (table rows), md 40px, lg 82px (record header). */
  size?: keyof typeof THUMB_SIZES;
}

/** Asset/equipment thumbnail: image or icon inside a bordered box. */
export function Thumbnail({ icon, src, alt = '', size = 'sm' }: ThumbnailProps) {
  const iconSize = size === 'lg' ? 32 : size === 'md' ? 20 : 16;
  return (
    <span className={cn('grid flex-none place-items-center overflow-hidden border border-line bg-surface text-neutral-800', THUMB_SIZES[size])}>
      {src ? (
        <img src={src} alt={alt} className="size-full object-contain" />
      ) : icon ? (
        <Icon icon={icon} size={iconSize} tone="inherit" />
      ) : null}
    </span>
  );
}
