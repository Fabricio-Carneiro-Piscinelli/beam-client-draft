import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../lib/cn';
import { Icon } from './Icon';
import { Spinner } from './Spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'link';
/** sm 32px (toolbars, tables), md 36px, lg 42px (main page action). */
export type ButtonSize = 'sm' | 'md' | 'lg';

const BASE =
  'inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap border border-transparent font-medium no-underline transition-[background-color,border-color,color,box-shadow] duration-150 disabled:cursor-not-allowed disabled:opacity-50';

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 min-w-8 gap-1.5 rounded-sm px-2.5 text-sm',
  md: 'h-9 min-w-9 rounded-md px-3.5 text-ui',
  lg: 'h-10.5 min-w-10.5 rounded-md px-4 text-md',
};

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-action text-fg-on-action enabled:hover:bg-action-hover enabled:active:bg-action-pressed',
  secondary: 'border-line bg-surface text-fg enabled:hover:border-line-strong enabled:hover:text-fg-heading',
  ghost: 'bg-transparent text-fg enabled:hover:bg-surface-muted enabled:hover:text-fg-heading',
  danger: 'bg-negative text-white enabled:hover:bg-red-500',
  link: 'h-auto min-w-0 border-0 bg-transparent p-0 text-link enabled:hover:underline enabled:hover:underline-offset-3',
};

/** Classes of a DS button, for links or elements that need to look like a button. */
export function buttonClasses({ variant = 'secondary', size = 'md' }: { variant?: ButtonVariant; size?: ButtonSize } = {}) {
  return cn(BASE, SIZES[size], VARIANTS[variant]);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  loading?: boolean;
  fullWidth?: boolean;
  children?: ReactNode;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  iconRight,
  loading = false,
  fullWidth = false,
  disabled,
  type = 'button',
  className,
  children,
  ...props
}: ButtonProps) {
  const iconSize = size === 'sm' ? 14 : 16;
  return (
    <button
      type={type}
      className={cn(buttonClasses({ variant, size }), fullWidth && 'w-full', className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Spinner size="sm" /> : icon && <Icon icon={icon} size={iconSize} tone="inherit" />}
      {children}
      {iconRight && <Icon icon={iconRight} size={iconSize} tone="inherit" />}
    </button>
  );
}

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: LucideIcon;
  /** Required: the button's name for screen readers and its tooltip. */
  label: string;
  variant?: Exclude<ButtonVariant, 'link'>;
  size?: ButtonSize;
}

export function IconButton({
  icon,
  label,
  variant = 'ghost',
  size = 'sm',
  type = 'button',
  className,
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonClasses({ variant, size }), 'p-0', className)}
      aria-label={label}
      title={label}
      {...props}
    >
      <Icon icon={icon} size={size === 'lg' ? 20 : 16} tone="inherit" />
    </button>
  );
}
