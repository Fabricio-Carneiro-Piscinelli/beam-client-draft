import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { ArrowRight } from 'lucide-react';
import { Icon } from './Icon';
import { Avatar, type AvatarTone } from './display';

export interface TimelineItem {
  id: string;
  /** Event sentence; use <b> for the author: <><b>Ana Souza</b> changed the status</>. */
  title: ReactNode;
  time: ReactNode;
  /** Day separator: a new separator appears when the value changes between items. */
  day?: string;
  /** Author avatar. Without it, `icon` is used. */
  actor?: string;
  actorTone?: AvatarTone;
  icon?: LucideIcon;
  /** Detail below the title: text, <ValueChange>, attachments. */
  body?: ReactNode;
}

/** History of a record (who did what and when). */
export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className="flex flex-col">
      {items.map((item, index) => {
        const showDay = item.day && item.day !== items[index - 1]?.day;
        return (
          <li key={item.id}>
            {showDay && (
              <div className="mt-2.5 flex justify-center border-b border-line-subtle pb-1.5 text-sm text-fg-placeholder">{item.day}</div>
            )}
            <div className="mt-3.5 grid grid-cols-[24px_minmax(0,1fr)] gap-x-2.5">
              {item.actor ? (
                <Avatar name={item.actor} tone={item.actorTone} />
              ) : (
                <span className="grid size-6 place-items-center rounded-full bg-surface-strong text-icon">
                  {item.icon && <Icon icon={item.icon} size={12} tone="inherit" />}
                </span>
              )}
              <div className="min-w-0">
                <p className="flex items-baseline gap-1.5 text-sm text-fg-muted [&_b]:font-medium [&_b]:text-fg">
                  <span>{item.title}</span>
                  <time className="ml-auto whitespace-nowrap text-2xs text-fg-muted">{item.time}</time>
                </p>
                {item.body && <div className="mt-2 text-ui text-fg">{item.body}</div>}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Change of a field's value: old (struck through) → new. */
export function ValueChange({ from, to }: { from?: ReactNode; to: ReactNode }) {
  const value = 'inline-flex h-7 items-center rounded-sm px-2';
  return (
    <span className="inline-flex flex-wrap items-center gap-2 text-ui">
      {from !== undefined && <span className={`${value} bg-neutral-300 text-fg-subtle line-through`}>{from}</span>}
      {from !== undefined && <Icon icon={ArrowRight} size={12} tone="muted" />}
      <span className={`${value} bg-surface-strong font-medium text-fg-heading`}>{to}</span>
    </span>
  );
}
