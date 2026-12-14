import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { AlertTriangle, CircleCheck, CircleX, Inbox, Info, X } from 'lucide-react';
import { cn } from '../lib/cn';
import { Icon } from './Icon';
import { IconButton } from './Button';

export { Spinner, type SpinnerProps } from './Spinner';

/* ---------- EmptyState ---------- */

export interface EmptyStateProps {
  title: ReactNode;
  description?: ReactNode;
  icon?: LucideIcon;
  /** Usually a <Button variant="primary">. */
  action?: ReactNode;
  /** Without the dashed border (inside cards and tables). */
  plain?: boolean;
  className?: string;
}

export function EmptyState({ title, description, icon = Inbox, action, plain = false, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-2 rounded-lg px-6 py-10 text-center text-fg-muted',
        !plain && 'border border-dashed border-line',
        className,
      )}
    >
      <span className="mb-1 grid size-12 place-items-center rounded-full bg-surface-muted text-icon">
        <Icon icon={icon} size={20} tone="inherit" />
      </span>
      <p className="text-lg font-semibold text-fg-heading">{title}</p>
      {description && <div className="max-w-[48ch]">{description}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/* ---------- Banner ---------- */

export type BannerTone = 'info' | 'positive' | 'warning' | 'negative';

const BANNER_ICONS: Record<BannerTone, LucideIcon> = {
  info: Info,
  positive: CircleCheck,
  warning: AlertTriangle,
  negative: CircleX,
};

const BANNER_TONES: Record<BannerTone, string> = {
  info: 'border-blue-200 bg-blue-50 text-blue-600',
  positive: 'border-green-200 bg-green-50 text-green-500',
  warning: 'border-yellow-200 bg-yellow-50 text-yellow-600',
  negative: 'border-red-200 bg-red-50 text-red-500',
};

export interface BannerProps {
  tone?: BannerTone;
  title?: ReactNode;
  children?: ReactNode;
  icon?: LucideIcon;
  /** Buttons on the right. */
  actions?: ReactNode;
  onDismiss?: () => void;
  dismissLabel?: string;
  className?: string;
}

/** In-page notice: contract renewal, overdue maintenance, successful import. */
export function Banner({
  tone = 'info',
  title,
  children,
  icon,
  actions,
  onDismiss,
  dismissLabel = 'Dismiss',
  className,
}: BannerProps) {
  return (
    <div
      className={cn('flex items-start gap-2.5 rounded-lg border p-4', BANNER_TONES[tone], className)}
      role={tone === 'negative' ? 'alert' : 'status'}
    >
      <Icon icon={icon ?? BANNER_ICONS[tone]} tone="inherit" className="mt-[3px]" />
      <div className="min-w-0 flex-1">
        {title && <b className="block font-semibold">{title}</b>}
        {children && <div className="text-fg">{children}</div>}
      </div>
      {(actions || onDismiss) && (
        <div className="flex flex-none items-center gap-2">
          {actions}
          {onDismiss && <IconButton icon={X} label={dismissLabel} className="-my-1.5" onClick={onDismiss} />}
        </div>
      )}
    </div>
  );
}
