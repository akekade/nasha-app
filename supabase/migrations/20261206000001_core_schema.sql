-- Core schema for competitions, membership, schedule, alerts and info pages.
-- Every table has RLS; visibility rules live in the helper functions below so the
-- app can never show (or post) something a role is not allowed to.

create extension if not exists pgcrypto with schema extensions;

create type public.member_role as enum ('director', 'board', 'liaison', 'production', 'captain', 'dancer');
create type public.alert_severity as enum ('info', 'important', 'urgent');
create type public.info_category as enum ('directions', 'day_of_workflow', 'mixer', 'after_party', 'faq', 'other');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  phone text check (char_length(phone) <= 40),
  discord_handle text check (char_length(discord_handle) <= 64),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.competitions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  venue_name text check (char_length(venue_name) <= 160),
  venue_address text check (char_length(venue_address) <= 300),
  starts_on date,
  ends_on date,
  timezone text not null default 'America/New_York',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_on is null or starts_on is null or ends_on >= starts_on)
);

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  created_at timestamptz not null default now(),
  unique (competition_id, name),
  -- Target of composite foreign keys so a team can never leak across competitions.
  unique (id, competition_id)
);

create table public.memberships (
  competition_id uuid not null references public.competitions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.member_role not null,
  team_id uuid,
  created_at timestamptz not null default now(),
  primary key (competition_id, user_id),
  foreign key (team_id, competition_id) references public.teams (id, competition_id) on delete set null (team_id),
  -- Captains and dancers belong to a team; board roles do not.
  check (role in ('captain', 'dancer') or team_id is null)
);

create index memberships_user_idx on public.memberships (user_id);
create index memberships_team_idx on public.memberships (team_id);

create table public.team_liaisons (
  team_id uuid not null,
  competition_id uuid not null,
  user_id uuid not null,
  primary key (team_id, user_id),
  foreign key (team_id, competition_id) references public.teams (id, competition_id) on delete cascade,
  foreign key (competition_id, user_id) references public.memberships (competition_id, user_id) on delete cascade
);

-- A code grants membership with a role (and team for captains/dancers).
create table public.invite_codes (
  code text primary key check (code ~ '^[A-Z0-9]{6,12}$'),
  competition_id uuid not null references public.competitions (id) on delete cascade,
  team_id uuid,
  role public.member_role not null,
  created_at timestamptz not null default now(),
  foreign key (team_id, competition_id) references public.teams (id, competition_id) on delete cascade,
  check ((role in ('captain', 'dancer')) = (team_id is not null))
);

create index invite_codes_competition_idx on public.invite_codes (competition_id);

-- Audience: null arrays mean "everyone"; otherwise a member must match both filters.
create table public.schedule_items (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  description text check (char_length(description) <= 4000),
  location text check (char_length(location) <= 160),
  starts_at timestamptz not null,
  ends_at timestamptz,
  audience_roles public.member_role[],
  audience_team_ids uuid[],
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at)
);

create index schedule_items_competition_idx on public.schedule_items (competition_id, starts_at);

create table public.schedule_changes (
  id uuid primary key default gen_random_uuid(),
  schedule_item_id uuid not null references public.schedule_items (id) on delete cascade,
  competition_id uuid not null references public.competitions (id) on delete cascade,
  changed_by uuid references public.profiles (id) on delete set null,
  changed_at timestamptz not null default now(),
  old_starts_at timestamptz not null,
  new_starts_at timestamptz not null,
  old_ends_at timestamptz,
  new_ends_at timestamptz,
  old_location text,
  new_location text,
  reason text check (char_length(reason) <= 500)
);

create index schedule_changes_item_idx on public.schedule_changes (schedule_item_id, changed_at desc);

create table public.alerts (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  body text not null default '' check (char_length(body) <= 4000),
  severity public.alert_severity not null default 'info',
  audience_roles public.member_role[],
  audience_team_ids uuid[],
  schedule_item_id uuid references public.schedule_items (id) on delete set null,
  send_push boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index alerts_competition_idx on public.alerts (competition_id, created_at desc);

create table public.alert_acks (
  alert_id uuid not null references public.alerts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  acked_at timestamptz not null default now(),
  primary key (alert_id, user_id)
);

create table public.info_pages (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions (id) on delete cascade,
  category public.info_category not null,
  title text not null check (char_length(title) between 1 and 160),
  body text not null default '' check (char_length(body) <= 20000),
  audience_roles public.member_role[],
  audience_team_ids uuid[],
  sort_order integer not null default 0,
  pinned boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index info_pages_competition_idx on public.info_pages (competition_id, category, sort_order);

create table public.push_tokens (
  token text primary key check (char_length(token) <= 255),
  user_id uuid not null references public.profiles (id) on delete cascade,
  platform text not null check (platform in ('ios', 'android', 'web')),
  updated_at timestamptz not null default now()
);

create index push_tokens_user_idx on public.push_tokens (user_id);

-- ---------------------------------------------------------------------------
-- Access helpers. SECURITY DEFINER so policies can consult memberships without
-- recursing into the memberships policy itself.
-- ---------------------------------------------------------------------------

create function public.my_role(comp uuid)
returns public.member_role
language sql stable security definer set search_path = ''
as $$
  select m.role from public.memberships m
  where m.competition_id = comp and m.user_id = (select auth.uid());
$$;

create function public.my_team(comp uuid)
returns uuid
language sql stable security definer set search_path = ''
as $$
  select m.team_id from public.memberships m
  where m.competition_id = comp and m.user_id = (select auth.uid());
$$;

create function public.is_member(comp uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.my_role(comp) is not null;
$$;

create function public.is_staff(comp uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(public.my_role(comp) in ('director', 'board', 'liaison', 'production'), false);
$$;

create function public.is_director(comp uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(public.my_role(comp) = 'director', false);
$$;

-- Staff see everything in their competition; everyone else sees content that
-- matches their role and team.
create function public.can_see(comp uuid, roles public.member_role[], team_ids uuid[])
returns boolean
language sql stable security definer set search_path = ''
as $$
  select case
    when public.my_role(comp) is null then false
    when public.is_staff(comp) then true
    else (roles is null or public.my_role(comp) = any (roles))
     and (team_ids is null or public.my_team(comp) = any (team_ids))
  end;
$$;

-- Contact details are visible to: yourself, anyone sharing a competition with a
-- staff member on either side, and teammates.
create function public.can_view_profile(target uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select target = (select auth.uid()) or exists (
    select 1
    from public.memberships me
    join public.memberships them on them.competition_id = me.competition_id
    where me.user_id = (select auth.uid())
      and them.user_id = target
      and (
        me.role in ('director', 'board', 'liaison', 'production')
        or them.role in ('director', 'board', 'liaison', 'production')
        or (me.team_id is not null and me.team_id = them.team_id)
      )
  );
$$;

-- ---------------------------------------------------------------------------
-- Integrity triggers
-- ---------------------------------------------------------------------------

create function public.touch_updated_at()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
create trigger schedule_items_touch before update on public.schedule_items
  for each row execute function public.touch_updated_at();
create trigger info_pages_touch before update on public.info_pages
  for each row execute function public.touch_updated_at();

-- Audience team ids are an array (no FK), so validate them explicitly.
create function public.validate_audience()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.audience_team_ids is not null then
    if cardinality(new.audience_team_ids) = 0 then
      raise exception 'audience_team_ids must be null (everyone) or non-empty' using errcode = '22023';
    end if;
    if exists (
      select 1 from unnest(new.audience_team_ids) as t(id)
      where not exists (
        select 1 from public.teams where id = t.id and competition_id = new.competition_id
      )
    ) then
      raise exception 'audience_team_ids contains a team outside this competition' using errcode = '23503';
    end if;
  end if;
  if new.audience_roles is not null and cardinality(new.audience_roles) = 0 then
    raise exception 'audience_roles must be null (everyone) or non-empty' using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger schedule_items_audience before insert or update on public.schedule_items
  for each row execute function public.validate_audience();
create trigger alerts_audience before insert or update on public.alerts
  for each row execute function public.validate_audience();
create trigger info_pages_audience before insert or update on public.info_pages
  for each row execute function public.validate_audience();

-- Authorship comes from the session, never from the client.
create function public.set_created_by()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.created_by = (select auth.uid());
  return new;
end;
$$;

create trigger schedule_items_author before insert on public.schedule_items
  for each row execute function public.set_created_by();
create trigger alerts_author before insert on public.alerts
  for each row execute function public.set_created_by();
create trigger info_pages_author before insert on public.info_pages
  for each row execute function public.set_created_by();

-- Every time or location change is recorded. The reason comes from the
-- transaction-local setting written by reschedule_item().
create function public.log_schedule_change()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.starts_at is distinct from old.starts_at
     or new.ends_at is distinct from old.ends_at
     or new.location is distinct from old.location then
    insert into public.schedule_changes (
      schedule_item_id, competition_id, changed_by,
      old_starts_at, new_starts_at, old_ends_at, new_ends_at, old_location, new_location, reason
    ) values (
      new.id, new.competition_id, (select auth.uid()),
      old.starts_at, new.starts_at, old.ends_at, new.ends_at, old.location, new.location,
      nullif(current_setting('nasha.change_reason', true), '')
    );
  end if;
  return new;
end;
$$;

create trigger schedule_items_log_change after update on public.schedule_items
  for each row execute function public.log_schedule_change();

-- Never leave a competition without a director.
create function public.keep_a_director()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if old.role = 'director'
     and (tg_op = 'DELETE' or new.role <> 'director')
     and exists (select 1 from public.competitions where id = old.competition_id)
     and not exists (
       select 1 from public.memberships
       where competition_id = old.competition_id and role = 'director' and user_id <> old.user_id
     ) then
    raise exception 'A competition must keep at least one director' using errcode = 'P0001';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger memberships_keep_director before update or delete on public.memberships
  for each row execute function public.keep_a_director();

-- Profiles are created with the auth user.
create function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- RPCs
-- ---------------------------------------------------------------------------

-- Unambiguous alphabet (no 0/O, 1/I) since codes are read aloud and typed on phones.
create function public.generate_invite_code()
returns text
language plpgsql volatile set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  candidate text;
begin
  loop
    select string_agg(substr(alphabet, 1 + (get_byte(extensions.gen_random_bytes(1), 0) % 32), 1), '')
      into candidate
      from generate_series(1, 6);
    exit when not exists (select 1 from public.invite_codes where code = candidate);
  end loop;
  return candidate;
end;
$$;

create function public.create_competition(
  p_name text,
  p_venue_name text default null,
  p_venue_address text default null,
  p_starts_on date default null,
  p_ends_on date default null,
  p_timezone text default 'America/New_York'
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  comp_id uuid;
begin
  if uid is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  insert into public.competitions (name, venue_name, venue_address, starts_on, ends_on, timezone, created_by)
  values (p_name, p_venue_name, p_venue_address, p_starts_on, p_ends_on, p_timezone, uid)
  returning id into comp_id;
  insert into public.memberships (competition_id, user_id, role) values (comp_id, uid, 'director');
  insert into public.invite_codes (code, competition_id, role)
  values (public.generate_invite_code(), comp_id, 'board');
  return comp_id;
end;
$$;

-- Teams get a dancer code and a captain code.
create function public.create_team_invite_codes()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.invite_codes (code, competition_id, team_id, role) values
    (public.generate_invite_code(), new.competition_id, new.id, 'dancer'),
    (public.generate_invite_code(), new.competition_id, new.id, 'captain');
  return new;
end;
$$;

create trigger teams_invite_codes after insert on public.teams
  for each row execute function public.create_team_invite_codes();

-- Joining with a code never downgrades an existing role.
create function public.join_with_code(p_code text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  invite public.invite_codes;
begin
  if uid is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  select * into invite from public.invite_codes where code = upper(trim(p_code));
  if not found then
    raise exception 'That code is not valid' using errcode = 'P0002';
  end if;
  insert into public.memberships (competition_id, user_id, role, team_id)
  values (invite.competition_id, uid, invite.role, invite.team_id)
  on conflict (competition_id, user_id) do nothing;
  return invite.competition_id;
end;
$$;

create function public.reschedule_item(
  p_item_id uuid,
  p_starts_at timestamptz,
  p_ends_at timestamptz default null,
  p_location text default null,
  p_reason text default null,
  p_alert_severity public.alert_severity default null
)
returns void
language plpgsql security invoker set search_path = ''
as $$
declare
  item public.schedule_items;
begin
  perform set_config('nasha.change_reason', coalesce(p_reason, ''), true);
  update public.schedule_items
     set starts_at = p_starts_at, ends_at = p_ends_at, location = p_location
   where id = p_item_id
  returning * into item;
  if not found then
    raise exception 'Schedule item not found or not editable' using errcode = 'P0002';
  end if;
  -- Optionally tell the affected people right away.
  if p_alert_severity is not null then
    insert into public.alerts (competition_id, title, body, severity, audience_roles, audience_team_ids, schedule_item_id)
    values (
      item.competition_id,
      'Schedule change: ' || item.title,
      coalesce(nullif(p_reason, ''), 'The time or location has changed. Check the schedule.'),
      p_alert_severity, item.audience_roles, item.audience_team_ids, item.id
    );
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.competitions enable row level security;
alter table public.teams enable row level security;
alter table public.memberships enable row level security;
alter table public.team_liaisons enable row level security;
alter table public.invite_codes enable row level security;
alter table public.schedule_items enable row level security;
alter table public.schedule_changes enable row level security;
alter table public.alerts enable row level security;
alter table public.alert_acks enable row level security;
alter table public.info_pages enable row level security;
alter table public.push_tokens enable row level security;

create policy "profiles: visible to people you work with" on public.profiles
  for select to authenticated using (public.can_view_profile(id));
create policy "profiles: edit your own" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "competitions: members read" on public.competitions
  for select to authenticated using (public.is_member(id));
create policy "competitions: directors update" on public.competitions
  for update to authenticated using (public.is_director(id)) with check (public.is_director(id));
create policy "competitions: directors delete" on public.competitions
  for delete to authenticated using (public.is_director(id));

create policy "teams: members read" on public.teams
  for select to authenticated using (public.is_member(competition_id));
create policy "teams: directors insert" on public.teams
  for insert to authenticated with check (public.is_director(competition_id));
create policy "teams: directors update" on public.teams
  for update to authenticated using (public.is_director(competition_id)) with check (public.is_director(competition_id));
create policy "teams: directors delete" on public.teams
  for delete to authenticated using (public.is_director(competition_id));

create policy "memberships: staff, yourself, staff rows and teammates" on public.memberships
  for select to authenticated using (
    user_id = (select auth.uid())
    or public.is_staff(competition_id)
    or role in ('director', 'board', 'liaison', 'production')
    or (team_id is not null and team_id = public.my_team(competition_id))
  );
create policy "memberships: directors manage roles" on public.memberships
  for update to authenticated using (public.is_director(competition_id)) with check (public.is_director(competition_id));
create policy "memberships: directors remove, members leave" on public.memberships
  for delete to authenticated using (public.is_director(competition_id) or user_id = (select auth.uid()));

create policy "team_liaisons: members read" on public.team_liaisons
  for select to authenticated using (public.is_member(competition_id));
create policy "team_liaisons: directors insert" on public.team_liaisons
  for insert to authenticated with check (public.is_director(competition_id));
create policy "team_liaisons: directors delete" on public.team_liaisons
  for delete to authenticated using (public.is_director(competition_id));

-- Captains can share their team's dancer code; only staff see the rest.
create policy "invite_codes: staff, and captains for their team's dancer code" on public.invite_codes
  for select to authenticated using (
    public.is_staff(competition_id)
    or (
      role = 'dancer'
      and public.my_role(competition_id) = 'captain'
      and team_id = public.my_team(competition_id)
    )
  );

create policy "schedule_items: audience reads" on public.schedule_items
  for select to authenticated using (public.can_see(competition_id, audience_roles, audience_team_ids));
create policy "schedule_items: staff insert" on public.schedule_items
  for insert to authenticated with check (public.is_staff(competition_id));
create policy "schedule_items: staff update" on public.schedule_items
  for update to authenticated using (public.is_staff(competition_id)) with check (public.is_staff(competition_id));
create policy "schedule_items: staff delete" on public.schedule_items
  for delete to authenticated using (public.is_staff(competition_id));

create policy "schedule_changes: readable with the item" on public.schedule_changes
  for select to authenticated using (
    exists (
      select 1 from public.schedule_items i
      where i.id = schedule_item_id
        and public.can_see(i.competition_id, i.audience_roles, i.audience_team_ids)
    )
  );

create policy "alerts: audience reads" on public.alerts
  for select to authenticated using (public.can_see(competition_id, audience_roles, audience_team_ids));
create policy "alerts: staff insert" on public.alerts
  for insert to authenticated with check (public.is_staff(competition_id));
create policy "alerts: staff update" on public.alerts
  for update to authenticated using (public.is_staff(competition_id)) with check (public.is_staff(competition_id));
create policy "alerts: staff delete" on public.alerts
  for delete to authenticated using (public.is_staff(competition_id));

create policy "alert_acks: own, or staff of the competition" on public.alert_acks
  for select to authenticated using (
    user_id = (select auth.uid())
    or exists (select 1 from public.alerts a where a.id = alert_id and public.is_staff(a.competition_id))
  );
create policy "alert_acks: acknowledge alerts you can see" on public.alert_acks
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.alerts a
      where a.id = alert_id and public.can_see(a.competition_id, a.audience_roles, a.audience_team_ids)
    )
  );

create policy "info_pages: audience reads" on public.info_pages
  for select to authenticated using (public.can_see(competition_id, audience_roles, audience_team_ids));
create policy "info_pages: staff insert" on public.info_pages
  for insert to authenticated with check (public.is_staff(competition_id));
create policy "info_pages: staff update" on public.info_pages
  for update to authenticated using (public.is_staff(competition_id)) with check (public.is_staff(competition_id));
create policy "info_pages: staff delete" on public.info_pages
  for delete to authenticated using (public.is_staff(competition_id));

create policy "push_tokens: own" on public.push_tokens
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Grants. Lock down what clients may write directly.
-- ---------------------------------------------------------------------------

revoke all on all tables in schema public from anon;
revoke execute on all functions in schema public from anon, authenticated, public;
grant execute on function
  public.my_role(uuid), public.my_team(uuid), public.is_member(uuid), public.is_staff(uuid),
  public.is_director(uuid), public.can_see(uuid, public.member_role[], uuid[]),
  public.can_view_profile(uuid),
  public.create_competition(text, text, text, date, date, text),
  public.join_with_code(text),
  public.reschedule_item(uuid, timestamptz, timestamptz, text, text, public.alert_severity)
to authenticated;

-- Clients may not choose ids/authorship/timestamps or move rows between competitions.
revoke insert, update on public.profiles from authenticated;
grant update (full_name, phone, discord_handle) on public.profiles to authenticated;
revoke insert, update on public.competitions from authenticated;
grant update (name, venue_name, venue_address, starts_on, ends_on, timezone) on public.competitions to authenticated;
revoke insert, update on public.memberships from authenticated;
grant update (role, team_id) on public.memberships to authenticated;
revoke insert, update, delete on public.invite_codes from authenticated;
revoke insert, update, delete on public.schedule_changes from authenticated;
revoke update on public.teams from authenticated;
grant update (name) on public.teams to authenticated;
revoke update on public.schedule_items from authenticated;
grant update (title, description, location, starts_at, ends_at, audience_roles, audience_team_ids)
  on public.schedule_items to authenticated;
revoke update on public.alerts from authenticated;
grant update (title, body, severity, audience_roles, audience_team_ids) on public.alerts to authenticated;
revoke update, delete on public.alert_acks from authenticated;
revoke update on public.info_pages from authenticated;
grant update (category, title, body, audience_roles, audience_team_ids, sort_order, pinned)
  on public.info_pages to authenticated;

-- Live updates for the screens that change on competition day.
alter publication supabase_realtime add table public.schedule_items, public.schedule_changes, public.alerts;
