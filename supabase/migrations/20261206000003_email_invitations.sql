-- Email invitations. Teams send their roster as email addresses (Gmail,
-- Outlook, anything); the board or a captain invites each address with a role
-- and team, and signing in with that address joins the competition. Invite
-- codes keep working alongside this.

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions (id) on delete cascade,
  email text not null check (
    char_length(email) <= 254
    and email = lower(email)
    and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  ),
  role public.member_role not null,
  team_id uuid,
  invited_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  emailed_at timestamptz,
  accepted_at timestamptz,
  unique (competition_id, email),
  foreign key (team_id, competition_id) references public.teams (id, competition_id) on delete cascade,
  check ((role in ('captain', 'dancer')) = (team_id is not null))
);

create index invitations_pending_email_idx on public.invitations (email) where accepted_at is null;

-- Directors invite anyone; the rest of the board invites captains and dancers;
-- captains invite dancers to their own team. Mirrors who can share which code.
create function public.can_invite(comp uuid, p_role public.member_role, p_team uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    case public.my_role(comp)
      when 'director' then true
      when 'board' then p_role in ('captain', 'dancer')
      when 'liaison' then p_role in ('captain', 'dancer')
      when 'production' then p_role in ('captain', 'dancer')
      when 'captain' then p_role = 'dancer' and p_team is not distinct from public.my_team(comp)
      else false
    end,
    false
  );
$$;

-- Invites a batch of addresses and reports what happened to each, so the app
-- can show it and the send-invites function knows whom to email:
--   invited  - new or refreshed pending invitation
--   member   - already in this competition
--   taken    - pending invitation someone else made that the caller may not change
--   invalid  - not an email address
create function public.create_invitations(
  p_competition_id uuid,
  p_emails text[],
  p_role public.member_role,
  p_team_id uuid default null
)
returns table (email text, status text, invitation_id uuid)
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  addr text;
  new_id uuid;
begin
  if uid is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if not public.can_invite(p_competition_id, p_role, p_team_id) then
    raise exception 'You can''t invite people with that role' using errcode = '42501';
  end if;
  if coalesce(array_length(p_emails, 1), 0) > 200 then
    raise exception 'Invite at most 200 people at a time' using errcode = '22023';
  end if;

  for addr in select distinct lower(trim(e)) from unnest(p_emails) as e where trim(e) <> '' loop
    email := addr;
    invitation_id := null;
    if addr !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(addr) > 254 then
      status := 'invalid';
    elsif exists (
      select 1 from public.memberships m join auth.users u on u.id = m.user_id
      where m.competition_id = p_competition_id and lower(u.email) = addr
    ) then
      status := 'member';
    else
      new_id := null;
      insert into public.invitations as i (competition_id, email, role, team_id, invited_by)
      values (p_competition_id, addr, p_role, p_team_id, uid)
      on conflict on constraint invitations_competition_id_email_key do update
        set role = excluded.role, team_id = excluded.team_id, invited_by = excluded.invited_by,
            created_at = now(), emailed_at = null, accepted_at = null
        where public.can_invite(i.competition_id, i.role, i.team_id)
      returning i.id into new_id;
      if new_id is null then
        status := 'taken';
      else
        status := 'invited';
        invitation_id := new_id;
      end if;
    end if;
    return next;
  end loop;
end;
$$;

-- Turns the signed-in user's pending invitations into memberships. Like
-- join_with_code it never changes an existing membership. Returns how many
-- competitions were joined.
create function public.claim_invitations()
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  my_email text;
  joined integer := 0;
  inv public.invitations;
begin
  if uid is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  select lower(u.email) into my_email from auth.users u where u.id = uid;
  if my_email is null then
    return 0;
  end if;
  for inv in
    select * from public.invitations i
    where i.email = my_email and i.accepted_at is null
    for update
  loop
    insert into public.memberships (competition_id, user_id, role, team_id)
    values (inv.competition_id, uid, inv.role, inv.team_id)
    on conflict (competition_id, user_id) do nothing;
    if found then
      joined := joined + 1;
    end if;
    update public.invitations set accepted_at = now() where id = inv.id;
  end loop;
  return joined;
end;
$$;

alter table public.invitations enable row level security;

create policy "invitations: staff, and captains for their team" on public.invitations
  for select to authenticated using (
    public.is_staff(competition_id)
    or (public.my_role(competition_id) = 'captain' and team_id = public.my_team(competition_id))
  );
create policy "invitations: whoever may invite that role can withdraw it" on public.invitations
  for delete to authenticated using (public.can_invite(competition_id, role, team_id));

revoke all on public.invitations from anon;
revoke insert, update on public.invitations from authenticated;

revoke execute on function
  public.can_invite(uuid, public.member_role, uuid),
  public.create_invitations(uuid, text[], public.member_role, uuid),
  public.claim_invitations()
from anon, authenticated, public;
grant execute on function
  public.can_invite(uuid, public.member_role, uuid),
  public.create_invitations(uuid, text[], public.member_role, uuid),
  public.claim_invitations()
to authenticated;
