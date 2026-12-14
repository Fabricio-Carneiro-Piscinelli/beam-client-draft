import { cn } from '../lib/cn';

const SIZES = { sm: 'size-3.5', md: 'size-5', lg: 'size-8 border-3' } as const;

export interface SpinnerProps {
  size?: keyof typeof SIZES;
  /** Text for screen readers. Without it the spinner is decorative. */
  label?: string;
  className?: string;
}

/** Loading indicator; uses the surrounding text color. */
export function Spinner({ size = 'md', label, className }: SpinnerProps) {
  return (
    <span
      className={cn('inline-block flex-none animate-spin rounded-full border-2 border-current border-r-transparent', SIZES[size], className)}
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
