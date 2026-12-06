// Pure helpers for the Expo Push API (https://docs.expo.dev/push-notifications/sending-notifications/).

export const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
export const MAX_BATCH = 100;

export type AlertPayload = {
  id: string;
  competition_id: string;
  title: string;
  body: string;
  severity: 'info' | 'important' | 'urgent';
};

export type ExpoMessage = {
  to: string;
  title: string;
  body: string;
  data: { alertId: string; competitionId: string };
  sound: 'default' | null;
  priority: 'high' | 'default';
  channelId: string;
};

export type ExpoTicket =
  | { status: 'ok'; id: string }
  | { status: 'error'; message: string; details?: { error?: string } };

export function buildMessages(alert: AlertPayload, tokens: string[]): ExpoMessage[] {
  const urgent = alert.severity === 'urgent';
  const prefix = urgent ? 'URGENT: ' : '';
  return [...new Set(tokens)].map((to) => ({
    to,
    title: `${prefix}${alert.title}`,
    body: alert.body || 'Open the app for details.',
    data: { alertId: alert.id, competitionId: alert.competition_id },
    sound: alert.severity === 'info' ? null : 'default',
    priority: urgent || alert.severity === 'important' ? 'high' : 'default',
    channelId: urgent ? 'urgent' : 'alerts',
  }));
}

export function chunk<T>(items: T[], size = MAX_BATCH): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** Tokens Expo reports as uninstalled; they should be deleted. Tickets are in message order. */
export function deadTokens(messages: ExpoMessage[], tickets: ExpoTicket[]): string[] {
  return tickets.flatMap((ticket, i) =>
    ticket.status === 'error' && ticket.details?.error === 'DeviceNotRegistered' && messages[i]
      ? [messages[i].to]
      : [],
  );
}
