/** Call times in the viewer's time zone (the API sends everything in UTC). */
import type { Meeting } from '@beam/contracts';

export const browserTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

// en-CA formats as YYYY-MM-DD: it works as the day key in the browser's time zone.
const dayKey = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' });
const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
const dayMonth = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
const longDay = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
const shortDay = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

export interface SlotDay {
  key: string;
  /** "Tue" */
  weekday: string;
  /** "Dec 15" */
  date: string;
  slots: string[];
}

export function groupByDay(slots: string[]): SlotDay[] {
  const days = new Map<string, SlotDay>();
  for (const slot of slots) {
    const date = new Date(slot);
    const key = dayKey.format(date);
    let day = days.get(key);
    if (!day) {
      day = { key, weekday: weekday.format(date), date: dayMonth.format(date), slots: [] };
      days.set(key, day);
    }
    day.slots.push(slot);
  }
  return [...days.values()];
}

export const dayOf = (slot: string) => dayKey.format(new Date(slot));
export const formatTime = (iso: string) => time.format(new Date(iso));
/** "9:00 – 9:30 AM" */
export const formatTimeRange = (start: string, end: string) => time.formatRange(new Date(start), new Date(end));
/** "Tue, Dec 15" */
export const formatShortDay = (iso: string) => shortDay.format(new Date(iso));

/** "Tuesday, December 15 · 9:00 – 9:30 AM" */
export function describeMeeting(meeting: Pick<Meeting, 'start' | 'end'>): string {
  return `${longDay.format(new Date(meeting.start))} · ${formatTimeRange(meeting.start, meeting.end)}`;
}

/** "Tue, Dec 15 · 9:00 AM": for tight spots (header, table). */
export function describeMeetingShort(meeting: Pick<Meeting, 'start'>): string {
  return `${formatShortDay(meeting.start)} · ${formatTime(meeting.start)}`;
}

export const isUpcoming = (meeting: Pick<Meeting, 'end'> | null | undefined): meeting is Meeting =>
  Boolean(meeting && Date.parse(meeting.end) > Date.now());

/** "Brasilia Standard Time": the browser's time zone spelled out. */
export const browserZoneName =
  new Intl.DateTimeFormat('en-US', { timeZoneName: 'long' }).formatToParts(new Date()).find((part) => part.type === 'timeZoneName')
    ?.value ?? browserTimeZone;
