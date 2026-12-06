import { zonedToIso } from '@/lib/datetime';

export type ScheduleFormValues = {
  title: string;
  date: string;
  startTime: string;
  endTime: string;
};

/**
 * Validates the editor fields and resolves times in the competition timezone.
 * An end time earlier than the start is treated as past midnight (after parties).
 */
export function resolveTimes(
  v: ScheduleFormValues,
  timeZone: string,
): { startsAt: string; endsAt: string | null } | { error: string } {
  if (!v.title.trim()) return { error: 'Add a title.' };
  try {
    const startsAt = zonedToIso(v.date, v.startTime, timeZone);
    if (!v.endTime.trim()) return { startsAt, endsAt: null };
    let endsAt = zonedToIso(v.date, v.endTime, timeZone);
    if (endsAt <= startsAt) {
      endsAt = new Date(new Date(endsAt).getTime() + 24 * 60 * 60 * 1000).toISOString();
    }
    return { startsAt, endsAt };
  } catch (e) {
    return { error: (e as Error).message };
  }
}
