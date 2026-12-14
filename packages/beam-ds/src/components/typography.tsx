import type { ButtonHTMLAttributes, ElementType, HTMLAttributes, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../lib/cn';
import { Icon } from './Icon';

export type TextTone = 'default' | 'heading' | 'muted' | 'subtle' | 'link' | 'positive' | 'warning' | 'negative' | 'inverse';

/** Text color per tone: `text-fg`, `text-fg-muted`… */
export const TEXT_TONES: Record<TextTone, string> = {
  default: 'text-fg',
  heading: 'text-fg-heading',
  muted: 'text-fg-muted',
  subtle: 'text-fg-subtle',
  link: 'text-link',
  positive: 'text-green-500',
  warning: 'text-yellow-500',
  negative: 'text-negative',
  inverse: 'text-white',
};

const HEADING_LEVELS = {
  1: 'text-2xl text-fg-strong',
  2: 'text-xl',
  3: 'text-lg',
  4: 'text-md',
} as const;

export interface HeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  /** 1 = 24px (page title), 2 = 18px, 3 = 16px (section/panel title), 4 = 14px. */
  level?: 1 | 2 | 3 | 4;
  /** HTML element, if different from the level (e.g. level 3 rendered as h2). */
  as?: ElementType;
}

export function Heading({ level = 2, as, className, ...props }: HeadingProps) {
  const Element = as ?? (`h${level}` as ElementType);
  return <Element className={cn('font-semibold text-fg-heading', HEADING_LEVELS[level], className)} {...props} />;
}

const TEXT_SIZES = { xs: 'text-xs', sm: 'text-sm', md: 'text-md', lg: 'text-lg' } as const;
const WEIGHTS = { regular: 'font-normal', medium: 'font-medium', semibold: 'font-semibold', bold: 'font-bold' } as const;

export interface TextProps extends HTMLAttributes<HTMLElement> {
  /** xs 11px, sm 12px, md 14px (default), lg 16px. */
  size?: keyof typeof TEXT_SIZES;
  tone?: TextTone;
  weight?: keyof typeof WEIGHTS;
  mono?: boolean;
  /** Truncates to one line with an ellipsis. */
  truncate?: boolean;
  as?: ElementType;
}

export function Text({
  size = 'md',
  tone = 'default',
  weight,
  mono,
  truncate,
  as: Element = 'p',
  className,
  ...props
}: TextProps) {
  return (
    <Element
      className={cn(TEXT_SIZES[size], TEXT_TONES[tone], weight && WEIGHTS[weight], mono && 'font-mono', truncate && 'truncate', className)}
      {...props}
    />
  );
}

/** Uppercase label, 10px: group and metric headers. */
export function Overline({ children, className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span className={cn('text-2xs font-medium uppercase tracking-[0.04em] text-fg-muted', className)} {...props}>
      {children}
    </span>
  );
}

export interface LinkProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  children: ReactNode;
}

/** Action that looks like a link ("View all", "Open contract"). For prototype navigation, use onClick. */
export function Link({ icon, iconRight, children, className, type = 'button', ...props }: LinkProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex cursor-pointer items-center gap-1.5 font-medium text-link hover:underline hover:underline-offset-3',
        className,
      )}
      {...props}
    >
      {icon && <Icon icon={icon} size={14} tone="inherit" />}
      {children}
      {iconRight && <Icon icon={iconRight} size={14} tone="inherit" />}
    </button>
  );
}
