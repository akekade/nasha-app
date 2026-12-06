/**
 * All competition times are shown in the competition's own timezone, not the
 * device's, so a dancer flying in from another coast sees venue-local times.
 */

function parts(date: Date, timeZone: string): Record<string, string> {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  return Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
}

/** Milliseconds the zone is ahead of UTC at the given instant. */
function zoneOffsetMs(instant: number, timeZone: string): number {
  const p = parts(new Date(instant), timeZone);
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return asUtc - Math.floor(instant / 1000) * 1000;
}

/** "2027-02-20" for grouping schedule items by local day. */
export function dayKey(iso: string, timeZone: string): string {
  const p = parts(new Date(iso), timeZone);
  return `${p.year}-${p.month}-${p.day}`;
}

/** "2:30 PM" */
export function formatTime(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit' }).format(
    new Date(iso),
  );
}

/** "2:30 PM - 3:00 PM", or just the start time when there is no end. */
export function formatTimeRange(startIso: string, endIso: string | null, timeZone: string): string {
  const start = formatTime(startIso, timeZone);
  return endIso ? `${start} - ${formatTime(endIso, timeZone)}` : start;
}

/** "Saturday, Feb 20" */
export function formatDayHeading(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(new Date(iso));
}

/** "Sat, Feb 20, 2:30 PM" */
export function formatDateTime(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso));
}

/** "Feb 20 - 21, 2027" style range for competition dates (plain dates, no zone). */
export function formatDateRange(startsOn: string | null, endsOn: string | null): string | null {
  if (!startsOn) return null;
  const MONTHS = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const split = (d: string) => {
    const [y, m, day] = d.split('-').map(Number);
    return { y, m: MONTHS[m - 1], day };
  };
  const s = split(startsOn);
  if (!endsOn || endsOn === startsOn) return `${s.m} ${s.day}, ${s.y}`;
  const e = split(endsOn);
  if (s.y !== e.y) return `${s.m} ${s.day}, ${s.y} - ${e.m} ${e.day}, ${e.y}`;
  if (s.m !== e.m) return `${s.m} ${s.day} - ${e.m} ${e.day}, ${e.y}`;
  return `${s.m} ${s.day} - ${e.day}, ${e.y}`;
}

/** "just now", "5 min ago", "3 h ago", or a date for older items. */
export function formatRelative(iso: string, timeZone: string, now: Date = new Date()): string {
  const seconds = Math.round((now.getTime() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return formatDateTime(iso, timeZone);
}

/** Converts a wall-clock date + time in `timeZone` to a UTC ISO string. */
export function zonedToIso(date: string, time: string, timeZone: string): string {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim());
  const timeMatch = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!dateMatch || !timeMatch) {
    throw new Error('Use YYYY-MM-DD for the date and HH:MM (24h) for the time.');
  }
  const [, y, mo, d] = dateMatch.map(Number);
  const [, h, mi] = timeMatch.map(Number);
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59) {
    throw new Error('That date or time does not exist.');
  }
  const wallAsUtc = Date.UTC(y, mo - 1, d, h, mi);
  // Two passes settle the offset across DST transitions.
  let instant = wallAsUtc - zoneOffsetMs(wallAsUtc, timeZone);
  instant = wallAsUtc - zoneOffsetMs(instant, timeZone);
  return new Date(instant).toISOString();
}

/** Inverse of zonedToIso, for prefilling editors. */
export function isoToZoned(iso: string, timeZone: string): { date: string; time: string } {
  const p = parts(new Date(iso), timeZone);
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

export type DayGroup<T> = { key: string; title: string; items: T[] };

/** Groups items (already sorted by start) into local days. */
export function groupByDay<T extends { starts_at: string }>(
  items: T[],
  timeZone: string,
): DayGroup<T>[] {
  const groups: DayGroup<T>[] = [];
  for (const item of items) {
    const key = dayKey(item.starts_at, timeZone);
    const last = groups[groups.length - 1];
    if (last && last.key === key) {
      last.items.push(item);
    } else {
      groups.push({ key, title: formatDayHeading(item.starts_at, timeZone), items: [item] });
    }
  }
  return groups;
}
