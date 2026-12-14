import { describe, expect, it } from 'vitest';
import { agendaSlots, freeSlots, parseDates, parseHours, slotStatus, type Agenda } from '../src/features/scheduling/agenda.ts';
import { escapeText, fold, inviteCalendar } from '../src/features/publication/ics.ts';

const SAO_PAULO: Agenda = {
  timeZone: 'America/Sao_Paulo',
  windows: parseHours('09:00-12:00,14:00-18:00')!,
  slotMinutes: 30,
  daysAhead: 14,
  minNoticeHours: 24,
  closedDates: ['2026-12-25'],
};

// Monday, 2026-12-14, 09:00 in São Paulo (UTC-3, no daylight saving time).
const NOW = new Date('2026-12-14T12:00:00Z');
const iso = (dates: Date[]) => dates.map((date) => date.toISOString());

describe('Beam schedule', () => {
  it('generates weekday slots, in the zone windows, after the minimum notice', () => {
    const slots = iso(agendaSlots(SAO_PAULO, NOW));
    // Tuesday 09:00 local is the first: all of Monday falls within the 24 h.
    expect(slots[0]).toBe('2026-12-15T12:00:00.000Z');
    expect(slots).toContain('2026-12-15T14:30:00.000Z'); // 11:30, last of the morning
    expect(slots).not.toContain('2026-12-15T15:00:00.000Z'); // 12:00, lunch
    expect(slots).toContain('2026-12-15T17:00:00.000Z'); // 14:00
    expect(slots).toContain('2026-12-15T20:30:00.000Z'); // 17:30, last of the day
    expect(slots).not.toContain('2026-12-15T21:00:00.000Z'); // 18:00
    // Weekends and the closed day (Dec 25) are left out: 8 weekdays × 14 slots.
    expect(slots.some((slot) => slot.startsWith('2026-12-19') || slot.startsWith('2026-12-20'))).toBe(false);
    expect(slots.some((slot) => slot.startsWith('2026-12-25'))).toBe(false);
    expect(slots).toHaveLength(8 * 14);
  });

  it('follows the zone daylight saving time', () => {
    const newYork: Agenda = { ...SAO_PAULO, timeZone: 'America/New_York', minNoticeHours: 0, closedDates: [] };
    // New York daylight saving time starts on Sunday, 2026-03-08.
    const slots = iso(agendaSlots(newYork, new Date('2026-03-06T00:00:00Z')));
    expect(slots).toContain('2026-03-06T14:00:00.000Z'); // Friday 09:00 EST (UTC-5)
    expect(slots).toContain('2026-03-09T13:00:00.000Z'); // Monday 09:00 EDT (UTC-4)
    expect(slots).not.toContain('2026-03-09T12:00:00.000Z'); // would be 09:00 if the offset did not change
  });

  it('removes slots that collide with booked calls', () => {
    const start = Date.parse('2026-12-15T12:00:00Z');
    // A 1 h call takes both 30 min slots.
    const busy = [{ start, end: start + 3_600_000 }];
    const free = iso(freeSlots(SAO_PAULO, NOW, busy));
    expect(free[0]).toBe('2026-12-15T13:00:00.000Z');
    expect(slotStatus(SAO_PAULO, NOW, new Date('2026-12-15T12:30:00Z'), busy)).toBe('taken');
    expect(slotStatus(SAO_PAULO, NOW, new Date('2026-12-15T13:00:00Z'), busy)).toBe('free');
    expect(slotStatus(SAO_PAULO, NOW, new Date('2026-12-15T15:00:00Z'), busy)).toBe('outside');
    expect(slotStatus(SAO_PAULO, NOW, new Date('2026-12-14T17:00:00Z'), busy)).toBe('outside'); // before the 24 h
    expect(slotStatus(SAO_PAULO, NOW, new Date('2026-12-15T12:10:00Z'), [])).toBe('outside'); // off the grid
  });

  it('parses the windows and dates from .env', () => {
    expect(parseHours('14:00-18:00, 09:00-12:00')).toEqual([
      { start: 540, end: 720 },
      { start: 840, end: 1080 },
    ]);
    expect(parseHours('09:00-24:00')).toEqual([{ start: 540, end: 1440 }]);
    expect(parseHours('9h-12h')).toBeNull();
    expect(parseHours('12:00-09:00')).toBeNull();
    expect(parseHours('09:00-12:00,11:00-13:00')).toBeNull();
    expect(parseDates('')).toEqual([]);
    expect(parseDates('2026-12-24, 2026-12-25')).toEqual(['2026-12-24', '2026-12-25']);
    expect(parseDates('25/12/2026')).toBeNull();
  });
});

describe('.ics invite', () => {
  it('escapes text and folds long lines without splitting characters', () => {
    expect(escapeText('a;b,c\\d\ne')).toBe('a\\;b\\,c\\\\d\\ne');

    const long = `DESCRIPTION:${'Café meeting about the naïve résumé flow — '.repeat(6)}`;
    const folded = fold(long);
    const lines = folded.split('\r\n');
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(lines.slice(1).every((line) => line.startsWith(' '))).toBe(true);
    expect(folded.replace(/\r\n /g, '')).toBe(long);
  });

  it('builds the event in UTC with CRLF', () => {
    const ics = inviteCalendar({
      uid: 'draft-abc@beam-client-draft',
      stamp: new Date('2026-12-14T12:00:00Z'),
      start: new Date('2026-12-15T12:00:00Z'),
      end: new Date('2026-12-15T12:30:00Z'),
      summary: 'Beam · Bookings, studio',
      description: 'Line 1\nLine 2',
      location: null,
      url: 'https://studio.example.com/published/abc',
    });
    expect(ics.endsWith('\r\n')).toBe(true);
    expect(ics.split('\r\n')).toEqual(
      expect.arrayContaining([
        'BEGIN:VEVENT',
        'DTSTART:20261215T120000Z',
        'DTEND:20261215T123000Z',
        'SUMMARY:Beam · Bookings\\, studio',
        'DESCRIPTION:Line 1\\nLine 2',
        'URL:https://studio.example.com/published/abc',
      ]),
    );
    expect(ics).not.toContain('LOCATION');
  });
});
