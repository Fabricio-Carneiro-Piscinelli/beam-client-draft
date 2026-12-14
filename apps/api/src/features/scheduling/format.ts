/** Call dates as text, in the Beam schedule's time zone (the chat and the notifications do not know the reader's zone). */

const cache = new Map<string, { when: Intl.DateTimeFormat; zone: Intl.DateTimeFormat }>();

function formattersFor(timeZone: string) {
  let entry = cache.get(timeZone);
  if (!entry) {
    entry = {
      when: new Intl.DateTimeFormat('en-US', {
        timeZone,
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        hour: 'numeric',
        minute: '2-digit',
      }),
      zone: new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'long' }),
    };
    cache.set(timeZone, entry);
  }
  return entry;
}

/** "Tuesday, December 15 at 9:00 AM (Brasilia Standard Time)". */
export function describeSlot(start: Date | string, timeZone: string): string {
  const date = typeof start === 'string' ? new Date(start) : start;
  const { when, zone } = formattersFor(timeZone);
  const zoneName = zone.formatToParts(date).find((part) => part.type === 'timeZoneName')?.value ?? timeZone;
  // Some ICU versions put a narrow no-break space before AM/PM: plain text is friendlier in chat and webhooks.
  return `${when.format(date)} (${zoneName})`.replace(/\u202f/g, ' ');
}
