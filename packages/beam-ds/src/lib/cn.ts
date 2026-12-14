import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/** tailwind-merge needs to know the Beam scale names that differ from Tailwind's defaults. */
const merge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['ui'],
      shadow: ['drawer', 'modal', 'action'],
    },
  },
});

/**
 * Joins Tailwind classes and resolves conflicts (the last one wins):
 * cn('px-4 text-fg', active && 'text-action', className).
 */
export function cn(...classes: ClassValue[]): string {
  return merge(clsx(classes));
}
