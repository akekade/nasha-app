/** Routing data attached to every alert push (see supabase/functions/send-push). */
export type AlertNotificationData = { alertId: string; competitionId: string };

export function alertDataFrom(data: unknown): AlertNotificationData | null {
  if (typeof data !== 'object' || data === null) return null;
  const { alertId, competitionId } = data as Record<string, unknown>;
  return typeof alertId === 'string' && typeof competitionId === 'string'
    ? { alertId, competitionId }
    : null;
}
