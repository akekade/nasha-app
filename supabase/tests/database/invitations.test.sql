-- Email invitations: who may invite whom, batch results, visibility and claiming.
begin;
create extension if not exists pgtap with schema extensions;

select plan(19);

insert into auth.users (id, email) values
  ('a1000000-0000-4000-8000-000000000001', 'i-director@test.com'),
  ('a1000000-0000-4000-8000-000000000002', 'i-liaison@test.com'),
  ('a1000000-0000-4000-8000-000000000003', 'i-captain-a@test.com'),
  ('a1000000-0000-4000-8000-000000000004', 'i-captain-b@test.com'),
  ('a1000000-0000-4000-8000-000000000005', 'i-dancer-a@test.com');

insert into public.competitions (id, name) values ('c1000000-0000-4000-8000-000000000001', 'Invite Comp');
insert into public.teams (id, competition_id, name) values
  ('d1000000-0000-4000-8000-00000000000a', 'c1000000-0000-4000-8000-000000000001', 'A'),
  ('d1000000-0000-4000-8000-00000000000b', 'c1000000-0000-4000-8000-000000000001', 'B');
insert into public.memberships (competition_id, user_id, role, team_id) values
  ('c1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'director', null),
  ('c1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000002', 'liaison', null),
  ('c1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000003', 'captain', 'd1000000-0000-4000-8000-00000000000a'),
  ('c1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000004', 'captain', 'd1000000-0000-4000-8000-00000000000b'),
  ('c1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000005', 'dancer', 'd1000000-0000-4000-8000-00000000000a');

set local role authenticated;

-- Captain A
set local request.jwt.claims = '{"sub": "a1000000-0000-4000-8000-000000000003", "role": "authenticated"}';

select results_eq(
  $$ select email, status from public.create_invitations(
       'c1000000-0000-4000-8000-000000000001',
       array[' New.Dancer@Gmail.com ', 'new.dancer@gmail.com', 'not-an-email', 'I-Dancer-A@test.com', ''],
       'dancer', 'd1000000-0000-4000-8000-00000000000a')
     order by email $$,
  $$ values ('i-dancer-a@test.com', 'member'), ('new.dancer@gmail.com', 'invited'), ('not-an-email', 'invalid') $$,
  'a captain invites dancers to their team; addresses are trimmed, lowercased and deduplicated');

select throws_ok(
  $$ select * from public.create_invitations('c1000000-0000-4000-8000-000000000001',
       array['x@outlook.com'], 'dancer', 'd1000000-0000-4000-8000-00000000000b') $$,
  '42501', null, 'a captain cannot invite to another team');
select throws_ok(
  $$ select * from public.create_invitations('c1000000-0000-4000-8000-000000000001',
       array['x@outlook.com'], 'captain', 'd1000000-0000-4000-8000-00000000000a') $$,
  '42501', null, 'a captain cannot invite captains');
select throws_ok(
  $$ insert into public.invitations (competition_id, email, role, team_id)
     values ('c1000000-0000-4000-8000-000000000001', 'y@test.com', 'dancer', 'd1000000-0000-4000-8000-00000000000a') $$,
  '42501', null, 'invitations can only be created through create_invitations');

-- Liaison
set local request.jwt.claims = '{"sub": "a1000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select is(
  (select status from public.create_invitations('c1000000-0000-4000-8000-000000000001',
     array['cap.b@outlook.com'], 'captain', 'd1000000-0000-4000-8000-00000000000b')),
  'invited', 'board members invite captains');
select throws_ok(
  $$ select * from public.create_invitations('c1000000-0000-4000-8000-000000000001',
       array['x@outlook.com'], 'board', null) $$,
  '42501', null, 'only directors invite board roles');

-- Director
set local request.jwt.claims = '{"sub": "a1000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select is(
  (select status from public.create_invitations('c1000000-0000-4000-8000-000000000001',
     array['treasurer@yahoo.com'], 'board', null)),
  'invited', 'directors invite board members');
select throws_ok(
  $$ select * from public.create_invitations('c1000000-0000-4000-8000-000000000001',
       array['x@outlook.com'], 'board', 'd1000000-0000-4000-8000-00000000000a') $$,
  '23514', null, 'board invitations have no team');

-- Captain B cannot take over Captain A's pending dancer invitation.
set local request.jwt.claims = '{"sub": "a1000000-0000-4000-8000-000000000004", "role": "authenticated"}';
select is(
  (select status from public.create_invitations('c1000000-0000-4000-8000-000000000001',
     array['new.dancer@gmail.com'], 'dancer', 'd1000000-0000-4000-8000-00000000000b')),
  'taken', 'another team''s pending invitation cannot be redirected');
select is(
  (select count(*)::int from public.invitations), 1,
  'captain B sees only their own team''s invitations (cap.b, not A''s dancer)');

-- Captain A sees their team's invitation and may withdraw it; dancers see nothing.
set local request.jwt.claims = '{"sub": "a1000000-0000-4000-8000-000000000005", "role": "authenticated"}';
select is((select count(*)::int from public.invitations), 0, 'dancers see no invitations');
delete from public.invitations where email = 'new.dancer@gmail.com';

set local request.jwt.claims = '{"sub": "a1000000-0000-4000-8000-000000000003", "role": "authenticated"}';
select is(
  (select team_id from public.invitations where email = 'new.dancer@gmail.com'),
  'd1000000-0000-4000-8000-00000000000a'::uuid,
  'a dancer cannot withdraw invitations, and the taken one still points at team A');

-- The invited person signs up and opens the app.
reset role;
insert into auth.users (id, email) values ('a1000000-0000-4000-8000-000000000009', 'New.Dancer@gmail.com');
set local role authenticated;
set local request.jwt.claims = '{"sub": "a1000000-0000-4000-8000-000000000009", "role": "authenticated"}';
select is(public.claim_invitations(), 1, 'signing in with an invited address joins the competition');
select results_eq(
  $$ select role::text, team_id from public.memberships where user_id = 'a1000000-0000-4000-8000-000000000009' $$,
  $$ values ('dancer', 'd1000000-0000-4000-8000-00000000000a'::uuid) $$,
  'with the invited role and team');
select is(public.claim_invitations(), 0, 'claiming again is a no-op');

-- Captain A again: the invitation is now accepted and can be withdrawn by them.
set local request.jwt.claims = '{"sub": "a1000000-0000-4000-8000-000000000003", "role": "authenticated"}';
select isnt(
  (select accepted_at from public.invitations where email = 'new.dancer@gmail.com'), null,
  'the invitation is marked accepted');
select lives_ok(
  $$ delete from public.invitations where email = 'new.dancer@gmail.com' $$,
  'a captain can withdraw their team''s invitations');
select is(
  (select count(*)::int from public.invitations where email = 'new.dancer@gmail.com'), 0,
  'and it is gone');

-- Nobody signed in cannot claim.
reset role;
set local role anon;
select throws_ok($$ select public.claim_invitations() $$, '42501', null, 'anonymous users cannot claim');

select * from finish();
rollback;
