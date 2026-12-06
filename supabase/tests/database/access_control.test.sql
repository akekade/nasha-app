-- Access-control tests: who can see and change what. Run with `npm run db:test`.
begin;
create extension if not exists pgtap with schema extensions;

select plan(38);

-- Fixtures --------------------------------------------------------------------
insert into auth.users (id, email) values
  ('a0000000-0000-4000-8000-000000000001', 't-director@test'),
  ('a0000000-0000-4000-8000-000000000002', 't-liaison@test'),
  ('a0000000-0000-4000-8000-000000000003', 't-captain-a@test'),
  ('a0000000-0000-4000-8000-000000000004', 't-dancer-a@test'),
  ('a0000000-0000-4000-8000-000000000005', 't-dancer-b@test'),
  ('a0000000-0000-4000-8000-000000000006', 't-outsider@test'),
  ('a0000000-0000-4000-8000-000000000007', 't-other-director@test');

set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select lives_ok(
  $$ select public.create_competition('Test Comp', 'Hall', '1 Main St', '2027-01-01', '2027-01-02') $$,
  'a signed-in user can create a competition');

reset role;
create temp table ids as
  select id as comp from public.competitions where name = 'Test Comp';
grant select on ids to authenticated;

select is(
  (select role::text from public.memberships where user_id = 'a0000000-0000-4000-8000-000000000001'),
  'director', 'the creator becomes director');
select is(
  (select count(*)::int from public.invite_codes where competition_id = (select comp from ids) and role = 'board'),
  1, 'a staff invite code is created with the competition');

set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000001", "role": "authenticated"}';
insert into public.teams (competition_id, name) select comp, 'Team A' from ids;
insert into public.teams (competition_id, name) select comp, 'Team B' from ids;

reset role;
alter table ids add column team_a uuid, add column team_b uuid;
update ids set
  team_a = (select id from public.teams where name = 'Team A'),
  team_b = (select id from public.teams where name = 'Team B');
select is(
  (select count(*)::int from public.invite_codes where team_id = (select team_a from ids)),
  2, 'each team gets a dancer and a captain code');

-- Join via codes, as each user would from the app.
create function pg_temp.code_for(r public.member_role, t uuid) returns text language sql as $$
  select code from public.invite_codes
  where competition_id = (select comp from ids) and role = r and team_id is not distinct from t;
$$;
create temp table codes as select
  pg_temp.code_for('board', null) as staff,
  pg_temp.code_for('captain', (select team_a from ids)) as captain_a,
  pg_temp.code_for('dancer', (select team_a from ids)) as dancer_a,
  pg_temp.code_for('dancer', (select team_b from ids)) as dancer_b;
grant select on codes to authenticated;

set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select is(public.join_with_code(lower((select staff from codes))), (select comp from ids),
  'codes are case-insensitive and return the competition');
set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000003", "role": "authenticated"}';
select public.join_with_code((select captain_a from codes));
set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000004", "role": "authenticated"}';
select public.join_with_code((select dancer_a from codes));
set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000005", "role": "authenticated"}';
select public.join_with_code((select dancer_b from codes));
select throws_ok($$ select public.join_with_code('NOPE99') $$, 'P0002', 'That code is not valid',
  'an unknown code is rejected');

set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000004", "role": "authenticated"}';
select public.join_with_code((select staff from codes));
select is((select role::text from public.memberships where user_id = 'a0000000-0000-4000-8000-000000000004'),
  'dancer', 'joining with another code never changes an existing role');

-- Director promotes the board member to liaison for Team A.
set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000001", "role": "authenticated"}';
update public.memberships set role = 'liaison' where user_id = 'a0000000-0000-4000-8000-000000000002';
insert into public.team_liaisons (team_id, competition_id, user_id)
  select team_a, comp, 'a0000000-0000-4000-8000-000000000002' from ids;
select is((select role::text from public.memberships where user_id = 'a0000000-0000-4000-8000-000000000002'),
  'liaison', 'directors can change roles');

-- Non-directors cannot change roles.
set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000004", "role": "authenticated"}';
update public.memberships set role = 'director' where user_id = 'a0000000-0000-4000-8000-000000000004';
select is((select role::text from public.memberships where user_id = 'a0000000-0000-4000-8000-000000000004'),
  'dancer', 'a dancer cannot promote themselves');
select throws_ok(
  $$ insert into public.memberships (competition_id, user_id, role) select comp, 'a0000000-0000-4000-8000-000000000004', 'director' from ids $$,
  '42501', null, 'memberships cannot be inserted directly');

-- Content ---------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select lives_ok($$
  insert into public.schedule_items (competition_id, title, starts_at, audience_team_ids)
    select comp, 'Tech A', '2027-01-01 11:00Z', array[team_a] from ids;
  insert into public.schedule_items (competition_id, title, starts_at, audience_team_ids)
    select comp, 'Tech B', '2027-01-01 12:00Z', array[team_b] from ids;
  insert into public.schedule_items (competition_id, title, starts_at)
    select comp, 'Show', '2027-01-01 18:00Z' from ids;
  insert into public.schedule_items (competition_id, title, starts_at, audience_roles)
    select comp, 'Captains meeting', '2027-01-01 10:00Z', '{captain}' from ids;
  insert into public.alerts (competition_id, title, severity, audience_team_ids)
    select comp, 'Team A delayed', 'urgent', array[team_a] from ids;
  insert into public.alerts (competition_id, title) select comp, 'Welcome' from ids;
  insert into public.info_pages (competition_id, category, title) select comp, 'mixer', 'Mixer rules' from ids;
$$, 'staff can publish schedule items, alerts and info pages');

select is((select created_by from public.alerts where title = 'Welcome'),
  'a0000000-0000-4000-8000-000000000002'::uuid, 'authorship is taken from the session');

set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000004", "role": "authenticated"}';
select results_eq(
  $$ select title from public.schedule_items order by starts_at $$,
  array['Tech A', 'Show'],
  'a dancer sees everyone items and their own team, not other teams or captain-only items');
select results_eq($$ select title from public.alerts order by title $$, array['Team A delayed', 'Welcome'],
  'a Team A dancer sees Team A alerts');
select throws_ok(
  $$ insert into public.alerts (competition_id, title) select comp, 'Fake' from ids $$,
  '42501', null, 'dancers cannot post alerts');
update public.schedule_items set title = 'Hacked' where title = 'Show';
reset role;
select is((select count(*)::int from public.schedule_items where title = 'Hacked'), 0, 'dancers cannot edit the schedule');

set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000005", "role": "authenticated"}';
select results_eq($$ select title from public.schedule_items order by starts_at $$, array['Tech B', 'Show'],
  'a Team B dancer sees Team B items only');
select results_eq($$ select title from public.alerts $$, array['Welcome'], 'a Team B dancer does not see Team A alerts');

set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000003", "role": "authenticated"}';
select results_eq($$ select title from public.schedule_items order by starts_at $$,
  array['Captains meeting', 'Tech A', 'Show'], 'the captain also sees captain-only items');

set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000006", "role": "authenticated"}';
select is((select count(*)::int from public.competitions), 0, 'outsiders see no competitions');
select is((select count(*)::int from public.schedule_items), 0, 'outsiders see no schedule');
select is((select count(*)::int from public.alerts), 0, 'outsiders see no alerts');
select is((select count(*)::int from public.info_pages), 0, 'outsiders see no info pages');

-- Audience validation: teams must belong to the competition.
set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000007", "role": "authenticated"}';
select public.create_competition('Other Comp');
select throws_ok(
  $$ insert into public.alerts (competition_id, title, audience_team_ids)
     select c.id, 'Cross', array[(select team_a from ids)] from public.competitions c where c.name = 'Other Comp' $$,
  '23503', null, 'audience teams must belong to the same competition');
select is((select count(*)::int from public.schedule_items), 0, 'a director of another competition sees nothing here');

-- Invite codes: staff code stays with staff.
set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000003", "role": "authenticated"}';
select results_eq($$ select role::text from public.invite_codes $$, array['dancer'],
  'a captain sees only their team''s dancer code');
set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000004", "role": "authenticated"}';
select is((select count(*)::int from public.invite_codes), 0, 'dancers see no invite codes');

-- Schedule changes are logged with a reason and can raise an alert.
set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select lives_ok($$
  select public.reschedule_item(
    (select id from public.schedule_items where title = 'Tech A'),
    '2027-01-01 11:30Z', null, 'Main stage', 'Running late', 'urgent')
$$, 'staff can reschedule with a reason and alert');
set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000004", "role": "authenticated"}';
select is((select reason from public.schedule_changes), 'Running late', 'the dancer sees the change and its reason');
select is((select count(*)::int from public.alerts where title = 'Schedule change: Tech A'), 1,
  'the reschedule alert targets the item''s audience');
set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000005", "role": "authenticated"}';
select is((select count(*)::int from public.schedule_changes), 0, 'other teams do not see the change');
select is((select count(*)::int from public.alerts where title like 'Schedule change%'), 0,
  'other teams do not get the reschedule alert');

-- Acknowledgements.
set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000004", "role": "authenticated"}';
select lives_ok($$ insert into public.alert_acks (alert_id, user_id)
  select id, 'a0000000-0000-4000-8000-000000000004' from public.alerts where title = 'Team A delayed' $$,
  'a dancer can acknowledge an alert they can see');
set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000005", "role": "authenticated"}';
select throws_ok($$ insert into public.alert_acks (alert_id, user_id)
  select id, 'a0000000-0000-4000-8000-000000000004' from public.alerts where title = 'Welcome' $$,
  '42501', null, 'nobody can acknowledge on someone else''s behalf');
set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select is((select count(*)::int from public.alert_acks), 1, 'staff see acknowledgements');

-- Contacts: dancers see staff and teammates, not other teams.
set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000004", "role": "authenticated"}';
select set_eq($$ select id from public.profiles $$, $$ values
  ('a0000000-0000-4000-8000-000000000001'::uuid), ('a0000000-0000-4000-8000-000000000002'),
  ('a0000000-0000-4000-8000-000000000003'), ('a0000000-0000-4000-8000-000000000004') $$,
  'a dancer sees board contacts and teammates only');

-- The last director cannot leave.
set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select throws_ok(
  $$ delete from public.memberships where user_id = 'a0000000-0000-4000-8000-000000000001' $$,
  'P0001', 'A competition must keep at least one director', 'the last director cannot leave');
select lives_ok(
  $$ delete from public.competitions where id = (select comp from ids) $$,
  'a director can delete the whole competition');

select * from finish();
rollback;
