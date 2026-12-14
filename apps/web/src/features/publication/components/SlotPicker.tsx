import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Banner, cn, Spinner, Text } from '@beam/ds';
import { slotsQuery } from '../queries';
import { browserZoneName, dayOf, formatTime, groupByDay } from '../time';

const DAY = 'flex min-w-16 flex-none cursor-pointer flex-col items-center rounded-md border px-3 py-1.5 transition-colors';
const SLOT = 'h-9 cursor-pointer rounded-md border text-ui font-medium tabular-nums transition-colors';

/**
 * Free days and slots on the Beam schedule, in the booker's time zone. `current` is the slot the draft
 * already has (shown as "current").
 */
export function SlotPicker({
  draftId,
  value,
  current,
  error,
  onChange,
}: {
  draftId: string;
  value: string;
  current: string | null;
  error?: string;
  onChange: (slot: string) => void;
}) {
  const slots = useQuery(slotsQuery(draftId));
  const days = useMemo(() => groupByDay(slots.data?.slots ?? []), [slots.data]);
  const [chosenDay, setChosenDay] = useState<string | null>(null);
  const day = days.find((item) => item.key === (chosenDay ?? (value ? dayOf(value) : null))) ?? days[0];

  // If the chosen slot left the schedule (someone else booked it), the choice resets to empty.
  useEffect(() => {
    if (slots.data && value && !slots.data.slots.includes(value)) onChange('');
  }, [slots.data, value, onChange]);

  if (slots.isPending) {
    return (
      <div className="flex justify-center py-8 text-fg-muted">
        <Spinner label="Loading the schedule" />
      </div>
    );
  }
  if (slots.error) {
    return (
      <Banner tone="negative" title="Could not load the schedule">
        {slots.error.message}
      </Banner>
    );
  }
  if (!day) {
    return (
      <Banner tone="warning" title="No free slots">
        The Beam schedule is full for the coming weeks. Try again later or contact the team.
      </Banner>
    );
  }

  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="contents">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <Text weight="medium" tone="heading">
            Call time
          </Text>
          <Text size="sm" tone="subtle">
            {slots.data.durationMinutes} min · in your time zone ({browserZoneName})
          </Text>
        </div>
      </legend>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Day">
        {days.map((item) => {
          const active = item.key === day.key;
          return (
            <button
              key={item.key}
              type="button"
              aria-pressed={active}
              className={cn(
                DAY,
                active ? 'border-action bg-surface-selected text-fg-heading' : 'border-line bg-surface text-fg hover:border-line-strong',
              )}
              onClick={() => setChosenDay(item.key)}
            >
              <span className="text-xs font-medium uppercase text-fg-muted">{item.weekday}</span>
              <span className="font-semibold tabular-nums">{item.date}</span>
            </button>
          );
        })}
      </div>

      <div
        role="radiogroup"
        aria-label={`Slots on ${day.weekday}, ${day.date}`}
        aria-invalid={Boolean(error)}
        className="grid grid-cols-3 gap-2 sm:grid-cols-5"
      >
        {day.slots.map((slot) => {
          const checked = slot === value;
          return (
            <button
              key={slot}
              type="button"
              role="radio"
              aria-checked={checked}
              className={cn(
                SLOT,
                checked
                  ? 'border-action bg-action text-fg-on-action'
                  : 'border-line bg-surface text-fg hover:border-line-strong hover:text-fg-heading',
              )}
              onClick={() => onChange(slot)}
            >
              {formatTime(slot)}
              {slot === current && <span className={cn('ml-1 text-xs', checked ? 'text-fg-on-action' : 'text-fg-muted')}>current</span>}
            </button>
          );
        })}
      </div>
      {error && (
        <Text size="sm" tone="negative" role="alert">
          {error}
        </Text>
      )}
    </fieldset>
  );
}
