-- Who gets a push for an alert, and push token ownership.
begin;
create extension if not exists pgtap with schema extensions;

select plan(8);

insert into auth.users (id, email) values
  ('b0000000-0000-4000-8000-000000000001', 'p-director@test'),
  ('b0000000-0000-4000-8000-000000000002', 'p-liaison@test'),
  ('b0000000-0000-4000-8000-000000000003', 'p-captain-a@test'),
  ('b0000000-0000-4000-8000-000000000004', 'p-dancer-a@test'),
  ('b0000000-0000-4000-8000-000000000005', 'p-dancer-b@test');

insert into public.competitions (id, name) values ('c0000000-0000-4000-8000-000000000001', 'Push Comp');
insert into public.teams (id, competition_id, name) values
  ('d0000000-0000-4000-8000-00000000000a', 'c0000000-0000-4000-8000-000000000001', 'A'),
  ('d0000000-0000-4000-8000-00000000000b', 'c0000000-0000-4000-8000-000000000001', 'B');
insert into public.memberships (competition_id, user_id, role, team_id) values
  ('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'director', null),
  ('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002', 'liaison', null),
  ('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000003', 'captain', 'd0000000-0000-4000-8000-00000000000a'),
  ('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000004', 'dancer', 'd0000000-0000-4000-8000-00000000000a'),
  ('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000005', 'dancer', 'd0000000-0000-4000-8000-00000000000b');
insert into public.team_liaisons (team_id, competition_id, user_id) values
  ('d0000000-0000-4000-8000-00000000000a', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002');

-- Alerts authored by the director (created_by is set from the session).
set local role authenticated;
set local request.jwt.claims = '{"sub": "b0000000-0000-4000-8000-000000000001", "role": "authenticated"}';
insert into public.alerts (id, competition_id, title) values
  ('e0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'Everyone');
insert into public.alerts (id, competition_id, title, audience_team_ids) values
  ('e0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000001', 'Team A', '{d0000000-0000-4000-8000-00000000000a}');
insert into public.alerts (id, competition_id, title, audience_roles) values
  ('e0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000001', 'Captains', '{captain}');
reset role;

select set_eq(
  $$ select user_id from public.alert_recipients('e0000000-0000-4000-8000-000000000001') $$,
  $$ values ('b0000000-0000-4000-8000-000000000002'::uuid), ('b0000000-0000-4000-8000-000000000003'),
            ('b0000000-0000-4000-8000-000000000004'), ('b0000000-0000-4000-8000-000000000005') $$,
  'an everyone alert reaches all members except its author');

select set_eq(
  $$ select user_id from public.alert_recipients('e0000000-0000-4000-8000-000000000002') $$,
  $$ values ('b0000000-0000-4000-8000-000000000002'::uuid), ('b0000000-0000-4000-8000-000000000003'),
            ('b0000000-0000-4000-8000-000000000004') $$,
  'a team alert reaches that team and its liaison only');

select set_eq(
  $$ select user_id from public.alert_recipients('e0000000-0000-4000-8000-000000000003') $$,
  $$ values ('b0000000-0000-4000-8000-000000000003'::uuid) $$,
  'a captains alert reaches captains only');

-- Token registration.
set local role authenticated;
set local request.jwt.claims = '{"sub": "b0000000-0000-4000-8000-000000000004", "role": "authenticated"}';
select lives_ok($$ select public.register_push_token('ExponentPushToken[shared]', 'ios') $$,
  'members can register a device');
set local request.jwt.claims = '{"sub": "b0000000-0000-4000-8000-000000000005", "role": "authenticated"}';
select public.register_push_token('ExponentPushToken[shared]', 'ios');
select is((select count(*)::int from public.push_tokens), 1, 'a user only sees their own tokens');
select throws_ok($$ select * from public.alert_push_tokens('e0000000-0000-4000-8000-000000000001') $$,
  '42501', null, 'clients cannot list push tokens for an alert');
reset role;

select is(
  (select user_id from public.push_tokens where token = 'ExponentPushToken[shared]'),
  'b0000000-0000-4000-8000-000000000005'::uuid,
  'a re-registered device belongs to its newest user');
select results_eq(
  $$ select token from public.alert_push_tokens('e0000000-0000-4000-8000-000000000002') $$,
  $$ values (null::text) limit 0 $$,
  'the handed-over device no longer receives the old owner''s team alerts');

select * from finish();
rollback;
