/**
 * The Beam team's schedule: call slots on weekdays, in the team's time zone. Pure functions: the clock
 * and the calls already booked come from outside, so tests can pin "now".
 */

/** A booking window, in minutes since 00:00 in the schedule's time zone. */
export interface AgendaWindow {
  start: number;
  end: number;
}

export interface Agenda {
  timeZone: string;
  windows: AgendaWindow[];
  slotMinutes: number;
  /** Calendar days from today shown to the client. */
  daysAhead: number;
  /** Minimum notice: time for the team to open the draft before the call. */
  minNoticeHours: number;
  /** Days without calls (holidays, breaks), as YYYY-MM-DD in the schedule's time zone. */
  closedDates: string[];
}

/** A call already booked, in ms since the epoch. */
export interface Busy {
  start: number;
  end: number;
}

export type SlotStatus = 'free' | 'taken' | 'outside';

const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;

/** Start of every slot in the schedule, from now + notice to the last day. */
export function agendaSlots(agenda: Agenda, now: Date): Date[] {
  const earliest = now.getTime() + agenda.minNoticeHours * HOUR_MS;
  const today = zonedDate(now, agenda.timeZone);
  const slots: Date[] = [];
  for (let offset = 0; offset < agenda.daysAhead; offset += 1) {
    // Date.UTC rolls day 32 over to the next month; getUTCDay is the calendar weekday.
    const day = new Date(Date.UTC(today.year, today.month - 1, today.day + offset));
    const weekday = day.getUTCDay();
    if (weekday === 0 || weekday === 6 || agenda.closedDates.includes(day.toISOString().slice(0, 10))) continue;
    for (const window of agenda.windows) {
      for (let minute = window.start; minute + agenda.slotMinutes <= window.end; minute += agenda.slotMinutes) {
        const start = zonedTimeToUtc(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), minute, agenda.timeZone);
        // When daylight saving time ends the same local time happens twice: keep one.
        if (start.getTime() >= earliest && start.getTime() !== slots.at(-1)?.getTime()) slots.push(start);
      }
    }
  }
  return slots;
}

/** Schedule slots that do not collide with any booked call. */
export function freeSlots(agenda: Agenda, now: Date, busy: Busy[]): Date[] {
  return agendaSlots(agenda, now).filter((start) => !collides(agenda, start, busy));
}

/** Whether the requested slot can be booked: free, taken by another call, or outside the schedule. */
export function slotStatus(agenda: Agenda, now: Date, start: Date, busy: Busy[]): SlotStatus {
  const inAgenda = agendaSlots(agenda, now).some((slot) => slot.getTime() === start.getTime());
  if (!inAgenda) return 'outside';
  return collides(agenda, start, busy) ? 'taken' : 'free';
}

export function slotEnd(agenda: Agenda, start: Date): Date {
  return new Date(start.getTime() + agenda.slotMinutes * MINUTE_MS);
}

/** Intervals overlap. By interval, not by equal start: the slot length can change in .env. */
function collides(agenda: Agenda, start: Date, busy: Busy[]): boolean {
  const from = start.getTime();
  const to = slotEnd(agenda, start).getTime();
  return busy.some((call) => from < call.end && call.start < to);
}

/* ---------- time zones (Intl, no dependencies) ---------- */

const formatters = new Map<string, Intl.DateTimeFormat>();

function partsFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

function zonedParts(instant: number, timeZone: string) {
  const parts = partsFormatter(timeZone).formatToParts(new Date(instant));
  const value = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
  return {
    year: value('year'),
    month: value('month'),
    day: value('day'),
    hour: value('hour'),
    minute: value('minute'),
    second: value('second'),
  };
}

/** Calendar date in that time zone. */
export function zonedDate(instant: Date, timeZone: string): { year: number; month: number; day: number } {
  const { year, month, day } = zonedParts(instant.getTime(), timeZone);
  return { year, month, day };
}

/** Offset between the zone's local time and UTC at that instant, in ms (São Paulo: -3 h). */
function offsetAt(instant: number, timeZone: string): number {
  const local = zonedParts(instant, timeZone);
  const asUtc = Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute, local.second);
  return asUtc - Math.floor(instant / 1000) * 1000;
}

/** The (UTC) instant of a local time in the zone. Two passes get daylight saving transition days right. */
export function zonedTimeToUtc(year: number, month: number, day: number, minutes: number, timeZone: string): Date {
  const asUtc = Date.UTC(year, month - 1, day, 0, minutes);
  const first = asUtc - offsetAt(asUtc, timeZone);
  return new Date(asUtc - offsetAt(first, timeZone));
}

export function isTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** "2026-12-24,2026-12-25" → list of dates. null if any is not YYYY-MM-DD. */
export function parseDates(value: string): string[] | null {
  const dates = value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return dates.every((date) => DATE.test(date)) ? dates : null;
}

const HOURS = /^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-4]):([0-5]\d)$/;

/** "09:00-12:00,14:00-18:00" → windows in minutes. null if the text makes no sense. */
export function parseHours(value: string): AgendaWindow[] | null {
  const windows: AgendaWindow[] = [];
  for (const piece of value.split(',').map((item) => item.trim())) {
    const match = HOURS.exec(piece);
    if (!match) return null;
    const start = Number(match[1]) * 60 + Number(match[2]);
    const end = Number(match[3]) * 60 + Number(match[4]);
    if (end <= start || end > 24 * 60) return null;
    windows.push({ start, end });
  }
  windows.sort((a, b) => a.start - b.start);
  // Overlapping windows would produce the same slot twice.
  if (windows.some((window, index) => index > 0 && window.start < windows[index - 1]!.end)) return null;
  return windows;
}
