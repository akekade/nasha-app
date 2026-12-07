-- Demo data: "Nasha 2027" with board members, two teams and a realistic day.
-- Sign in locally with any of these emails; codes arrive in Mailpit (http://127.0.0.1:54324).
--   director@nasha.test   - Director
--   liaison@nasha.test    - Liaison for Team Tarang
--   production@nasha.test - Production
--   captain@nasha.test    - Captain, Team Tarang
--   dancer@nasha.test     - Dancer, Team Tarang
--   dancer2@nasha.test    - Dancer, Team Laya
--   invited@nasha.test    - Not signed up yet; invited by email to Team Laya

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email, '', now(),
  '{"provider": "email", "providers": ["email"]}', jsonb_build_object('full_name', u.full_name), now(), now(),
  '', '', '', ''
from (values
  ('11111111-1111-4111-8111-000000000001'::uuid, 'director@nasha.test', 'Priya Sharma'),
  ('11111111-1111-4111-8111-000000000002'::uuid, 'liaison@nasha.test', 'Arjun Mehta'),
  ('11111111-1111-4111-8111-000000000003'::uuid, 'production@nasha.test', 'Kavya Iyer'),
  ('11111111-1111-4111-8111-000000000004'::uuid, 'captain@nasha.test', 'Rohan Patel'),
  ('11111111-1111-4111-8111-000000000005'::uuid, 'dancer@nasha.test', 'Ananya Rao'),
  ('11111111-1111-4111-8111-000000000006'::uuid, 'dancer2@nasha.test', 'Vikram Nair')
) as u(id, email, full_name);

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), id, id::text, jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true),
       'email', now(), now(), now()
from auth.users where email like '%@nasha.test';

update public.profiles set phone = '+1 555 010 0001', discord_handle = 'priya.directs' where id = '11111111-1111-4111-8111-000000000001';
update public.profiles set phone = '+1 555 010 0002', discord_handle = 'arjun.liaison' where id = '11111111-1111-4111-8111-000000000002';
update public.profiles set phone = '+1 555 010 0003', discord_handle = 'kavya.prod' where id = '11111111-1111-4111-8111-000000000003';
update public.profiles set phone = '+1 555 010 0004', discord_handle = 'rohan.cap' where id = '11111111-1111-4111-8111-000000000004';

insert into public.competitions (id, name, venue_name, venue_address, starts_on, ends_on, timezone, created_by)
values (
  '22222222-2222-4222-8222-000000000001', 'Nasha 2027', 'Riverside Performing Arts Center',
  '400 Riverside Dr, Philadelphia, PA 19104', '2027-02-20', '2027-02-21', 'America/New_York',
  '11111111-1111-4111-8111-000000000001'
);

insert into public.teams (id, competition_id, name) values
  ('33333333-3333-4333-8333-000000000001', '22222222-2222-4222-8222-000000000001', 'Team Tarang'),
  ('33333333-3333-4333-8333-000000000002', '22222222-2222-4222-8222-000000000001', 'Team Laya');

-- Stable, readable codes for the demo (real competitions get random ones).
delete from public.invite_codes where competition_id = '22222222-2222-4222-8222-000000000001';
insert into public.invite_codes (code, competition_id, team_id, role) values
  ('NASHAB', '22222222-2222-4222-8222-000000000001', null, 'board'),
  ('TARANG', '22222222-2222-4222-8222-000000000001', '33333333-3333-4333-8333-000000000001', 'dancer'),
  ('TARCAP', '22222222-2222-4222-8222-000000000001', '33333333-3333-4333-8333-000000000001', 'captain'),
  ('LAYAAA', '22222222-2222-4222-8222-000000000001', '33333333-3333-4333-8333-000000000002', 'dancer'),
  ('LAYCAP', '22222222-2222-4222-8222-000000000001', '33333333-3333-4333-8333-000000000002', 'captain');

insert into public.memberships (competition_id, user_id, role, team_id) values
  ('22222222-2222-4222-8222-000000000001', '11111111-1111-4111-8111-000000000001', 'director', null),
  ('22222222-2222-4222-8222-000000000001', '11111111-1111-4111-8111-000000000002', 'liaison', null),
  ('22222222-2222-4222-8222-000000000001', '11111111-1111-4111-8111-000000000003', 'production', null),
  ('22222222-2222-4222-8222-000000000001', '11111111-1111-4111-8111-000000000004', 'captain', '33333333-3333-4333-8333-000000000001'),
  ('22222222-2222-4222-8222-000000000001', '11111111-1111-4111-8111-000000000005', 'dancer', '33333333-3333-4333-8333-000000000001'),
  ('22222222-2222-4222-8222-000000000001', '11111111-1111-4111-8111-000000000006', 'dancer', '33333333-3333-4333-8333-000000000002');

insert into public.team_liaisons (team_id, competition_id, user_id) values
  ('33333333-3333-4333-8333-000000000001', '22222222-2222-4222-8222-000000000001', '11111111-1111-4111-8111-000000000002');

-- Times are Eastern (UTC-5 in February).
insert into public.schedule_items (id, competition_id, title, description, location, starts_at, ends_at, audience_roles, audience_team_ids) values
  ('44444444-4444-4444-8444-000000000001', '22222222-2222-4222-8222-000000000001', 'Team check-in',
   'Captains collect wristbands and the team packet. Bring your team roster.', 'Main lobby',
   '2027-02-20 09:00-05', '2027-02-20 10:00-05', null, null),
  ('44444444-4444-4444-8444-000000000002', '22222222-2222-4222-8222-000000000001', 'Captains meeting',
   'Run of show, stage dimensions, prop rules and the emergency plan.', 'Green room B',
   '2027-02-20 10:15-05', '2027-02-20 10:45-05', '{captain}', null),
  ('44444444-4444-4444-8444-000000000003', '22222222-2222-4222-8222-000000000001', 'Tech rehearsal: Team Tarang',
   'Spacing run plus one full run with lights. 20 minutes on stage.', 'Main stage',
   '2027-02-20 11:00-05', '2027-02-20 11:20-05', null, '{33333333-3333-4333-8333-000000000001}'),
  ('44444444-4444-4444-8444-000000000004', '22222222-2222-4222-8222-000000000001', 'Tech rehearsal: Team Laya',
   'Spacing run plus one full run with lights. 20 minutes on stage.', 'Main stage',
   '2027-02-20 11:30-05', '2027-02-20 11:50-05', null, '{33333333-3333-4333-8333-000000000002}'),
  ('44444444-4444-4444-8444-000000000005', '22222222-2222-4222-8222-000000000001', 'Mixer',
   'Meet the other teams. Food provided. See the mixer rules in Info.', 'Atrium',
   '2027-02-20 19:00-05', '2027-02-20 21:00-05', null, null),
  ('44444444-4444-4444-8444-000000000006', '22222222-2222-4222-8222-000000000001', 'Doors open',
   null, 'Main lobby', '2027-02-21 17:00-05', null, null, null),
  ('44444444-4444-4444-8444-000000000007', '22222222-2222-4222-8222-000000000001', 'Show',
   'Performance order is posted at check-in. Be in the wings two acts before yours.', 'Main stage',
   '2027-02-21 18:00-05', '2027-02-21 21:30-05', null, null),
  ('44444444-4444-4444-8444-000000000008', '22222222-2222-4222-8222-000000000001', 'After party',
   '21+ with ID. Shuttles leave from the loading dock. See after-party rules in Info.', 'Hotel ballroom',
   '2027-02-21 22:30-05', '2027-02-22 01:00-05', null, null);

-- A rescheduled rehearsal so the demo shows change history.
select set_config('nasha.change_reason', 'Lighting rig reset after Team Laya''s run', false);
update public.schedule_items
   set starts_at = '2027-02-20 12:00-05', ends_at = '2027-02-20 12:20-05'
 where id = '44444444-4444-4444-8444-000000000003';
select set_config('nasha.change_reason', '', false);

insert into public.alerts (competition_id, title, body, severity, audience_roles, audience_team_ids, schedule_item_id, send_push, created_at) values
  ('22222222-2222-4222-8222-000000000001', 'Welcome to Nasha 2027!',
   'Check the Info tab for directions, parking and the competition-day workflow. Questions go to your liaison.',
   'info', null, null, null, false, now() - interval '2 days'),
  ('22222222-2222-4222-8222-000000000001', 'Tarang tech moved to 12:00 PM',
   'Lighting rig reset after Team Laya''s run. Be in the wings at 11:50.', 'urgent',
   null, '{33333333-3333-4333-8333-000000000001}', '44444444-4444-4444-8444-000000000003', false, now() - interval '20 minutes'),
  ('22222222-2222-4222-8222-000000000001', 'Captains: bring your music files',
   'Bring a backup of your mix on a USB drive to the captains meeting.', 'important',
   '{captain}', null, null, false, now() - interval '3 hours');

insert into public.info_pages (competition_id, category, title, body, sort_order, pinned) values
  ('22222222-2222-4222-8222-000000000001', 'directions', 'Getting to the venue',
   E'**Riverside Performing Arts Center**\n400 Riverside Dr, Philadelphia, PA 19104\n\n- Teams enter through the **stage door** on Walnut St, not the main entrance.\n- Parking: Garage C (enter from 33rd St). Show your team wristband for the discounted rate.\n- Transit: 30th Street Station is a 10 minute walk.\n- Load-in for props is at the loading dock behind the building until 10:30 AM.',
   0, true),
  ('22222222-2222-4222-8222-000000000001', 'day_of_workflow', 'Competition day workflow',
   E'1. **Check in** at the main lobby (captains only) and pick up wristbands.\n2. **Drop bags** in your assigned green room. Room numbers are on your packet.\n3. **Tech rehearsal** at your scheduled time. Be in the wings 10 minutes early.\n4. **Hair, makeup, costumes** in the green room. No food in costume.\n5. **Places**: your liaison walks your team to the wings two acts before you.\n6. **After your set**, clear the stage right side and return to the green room.\n7. **Awards**: all teams on stage after the final act.',
   1, true),
  ('22222222-2222-4222-8222-000000000001', 'mixer', 'Mixer rules',
   E'- Wear your wristband at all times.\n- No outside food or drinks.\n- The mixer is alcohol free.\n- Be respectful of the venue: the atrium closes at 9:00 PM sharp.',
   2, false),
  ('22222222-2222-4222-8222-000000000001', 'after_party', 'After party rules',
   E'- **21+ with a valid photo ID.** No exceptions.\n- Shuttles leave the loading dock every 20 minutes from 10:15 PM.\n- Last shuttle back to the hotel is at 1:15 AM.\n- Any issue: find a board member in a Nasha shirt or call the board line in Contacts.',
   3, false),
  ('22222222-2222-4222-8222-000000000001', 'faq', 'What to expect',
   E'**How long is the show?** About 3.5 hours with one intermission.\n\n**Can family watch tech?** No, tech rehearsals are closed.\n\n**Where do I get updates?** Right here. Turn on notifications so you never miss a schedule change.',
   4, false);

-- A pending email invitation: sign in as invited@nasha.test to see the invited
-- first run (no code; straight into Team Laya after giving a name).
insert into public.invitations (competition_id, email, role, team_id, invited_by, emailed_at) values
  ('22222222-2222-4222-8222-000000000001', 'invited@nasha.test', 'dancer',
   '33333333-3333-4333-8333-000000000002', '11111111-1111-4111-8111-000000000001', now());
