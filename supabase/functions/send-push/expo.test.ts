import { assertEquals } from 'jsr:@std/assert@1';

import { buildMessages, chunk, deadTokens, type AlertPayload } from './expo.ts';

const alert: AlertPayload = {
  id: 'a1',
  competition_id: 'c1',
  title: 'Show delayed',
  body: '',
  severity: 'urgent',
};

Deno.test('buildMessages dedupes tokens and marks urgent alerts', () => {
  const messages = buildMessages(alert, ['t1', 't1', 't2']);
  assertEquals(messages.length, 2);
  assertEquals(messages[0].title, 'URGENT: Show delayed');
  assertEquals(messages[0].body, 'Open the app for details.');
  assertEquals(messages[0].priority, 'high');
  assertEquals(messages[0].channelId, 'urgent');
  assertEquals(messages[0].data, { alertId: 'a1', competitionId: 'c1' });
});

Deno.test('info alerts are quiet', () => {
  const [m] = buildMessages({ ...alert, severity: 'info', body: 'Hi' }, ['t']);
  assertEquals(
    [m.title, m.sound, m.priority, m.channelId],
    ['Show delayed', null, 'default', 'alerts'],
  );
});

Deno.test('chunk splits into batches of 100', () => {
  const batches = chunk(Array.from({ length: 250 }, (_, i) => i));
  assertEquals(
    batches.map((b) => b.length),
    [100, 100, 50],
  );
});

Deno.test('deadTokens finds unregistered devices by ticket position', () => {
  const messages = buildMessages(alert, ['t1', 't2', 't3']);
  const dead = deadTokens(messages, [
    { status: 'ok', id: 'x' },
    { status: 'error', message: 'gone', details: { error: 'DeviceNotRegistered' } },
    { status: 'error', message: 'rate', details: { error: 'MessageRateExceeded' } },
  ]);
  assertEquals(dead, ['t2']);
});
