// Sends an alert to its recipients' devices. Invoked by the alerts_push
// database trigger with the service role key; nobody else may call it.
import { createClient } from 'npm:@supabase/supabase-js@2';

import {
  buildMessages,
  chunk,
  deadTokens,
  EXPO_PUSH_URL,
  type AlertPayload,
  type ExpoTicket,
} from './expo.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'POST only' });
  if (req.headers.get('Authorization') !== `Bearer ${SERVICE_ROLE_KEY}`)
    return json(401, { error: 'Unauthorized' });

  const { alert_id: alertId } = (await req.json().catch(() => ({}))) as { alert_id?: string };
  if (!alertId) return json(400, { error: 'alert_id is required' });

  const db = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });

  const { data: alert, error: alertError } = await db
    .from('alerts')
    .select('id, competition_id, title, body, severity')
    .eq('id', alertId)
    .maybeSingle<AlertPayload>();
  if (alertError) return json(500, { error: alertError.message });
  if (!alert) return json(404, { error: 'Alert not found' });

  const { data: rows, error: tokenError } = await db.rpc('alert_push_tokens', {
    p_alert_id: alertId,
  });
  if (tokenError) return json(500, { error: tokenError.message });

  const messages = buildMessages(
    alert,
    (rows ?? []).map((r: { token: string }) => r.token),
  );
  let sent = 0;
  const dead: string[] = [];
  for (const batch of chunk(messages)) {
    const res = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(batch),
    });
    if (!res.ok) {
      console.error('Expo push failed', res.status, await res.text());
      continue;
    }
    const { data: tickets } = (await res.json()) as { data: ExpoTicket[] };
    sent += tickets.filter((t) => t.status === 'ok').length;
    dead.push(...deadTokens(batch, tickets));
  }

  if (dead.length > 0) {
    await db.from('push_tokens').delete().in('token', dead);
  }
  return json(200, { recipients: messages.length, sent, removed: dead.length });
});
