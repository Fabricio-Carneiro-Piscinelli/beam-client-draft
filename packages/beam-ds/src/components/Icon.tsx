import type { LucideIcon } from 'lucide-react';
import { cn } from '../lib/cn';

export type IconTone =
  | 'icon'
  | 'muted'
  | 'default'
  | 'heading'
  | 'action'
  | 'positive'
  | 'warning'
  | 'negative'
  | 'inverse'
  | 'inherit';

const TONES: Record<IconTone, string> = {
  icon: 'text-icon',
  muted: 'text-icon-muted',
  default: 'text-fg',
  heading: 'text-fg-heading',
  action: 'text-action',
  positive: 'text-positive',
  warning: 'text-warning',
  negative: 'text-negative',
  inverse: 'text-white',
  inherit: '',
};

export interface IconProps {
  /** Component from @beam/ds/icons, e.g. icon={Wrench}. */
  icon: LucideIcon;
  /** In px. Default 16 (the product's icon size). */
  size?: 10 | 12 | 14 | 16 | 20 | 24 | 32;
  tone?: IconTone;
  /** Text for screen readers. Without it the icon is decorative. */
  label?: string;
  className?: string;
}

export function Icon({ icon: Glyph, size = 16, tone = 'icon', label, className }: IconProps) {
  return (
    <Glyph
      className={cn('shrink-0', TONES[tone], className)}
      size={size}
      strokeWidth={1.75}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
    />
  );
}
