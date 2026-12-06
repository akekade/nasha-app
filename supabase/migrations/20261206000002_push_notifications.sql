-- Push notifications for alerts.
-- A new alert (with send_push) triggers the send-push Edge Function through
-- pg_net. Who receives it is decided here in SQL, next to the access rules.

create extension if not exists pg_net with schema extensions;

-- Registering a token moves it to the current user: phones get handed over
-- between dancers, and a token must only ever notify its current owner.
create function public.register_push_token(p_token text, p_platform text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  insert into public.push_tokens (token, user_id, platform, updated_at)
  values (p_token, uid, p_platform, now())
  on conflict (token) do update
    set user_id = excluded.user_id, platform = excluded.platform, updated_at = now();
end;
$$;

-- Everyone an alert is for: members matching its audience (the same rule as
-- can_see for non-staff), plus liaisons of targeted teams, minus the author.
create function public.alert_recipients(p_alert_id uuid)
returns table (user_id uuid)
language sql stable security definer set search_path = ''
as $$
  select m.user_id
  from public.alerts a
  join public.memberships m on m.competition_id = a.competition_id
  where a.id = p_alert_id
    and m.user_id is distinct from a.created_by
    and (a.audience_roles is null or m.role = any (a.audience_roles))
    and (a.audience_team_ids is null or m.team_id = any (a.audience_team_ids))
  union
  select l.user_id
  from public.alerts a
  join public.team_liaisons l on l.competition_id = a.competition_id and l.team_id = any (a.audience_team_ids)
  where a.id = p_alert_id
    and l.user_id is distinct from a.created_by;
$$;

create function public.alert_push_tokens(p_alert_id uuid)
returns table (token text)
language sql stable security definer set search_path = ''
as $$
  select t.token
  from public.alert_recipients(p_alert_id) r
  join public.push_tokens t on t.user_id = r.user_id;
$$;

-- Calls the Edge Function if this project has been configured for push:
--   select vault.create_secret('https://<ref>.supabase.co', 'project_url');
--   select vault.create_secret('<service role key>', 'service_role_key');
-- Without those secrets alerts still work, just without push.
create function public.notify_alert_push()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  base_url text;
  service_key text;
begin
  if not new.send_push then
    return new;
  end if;
  select decrypted_secret into base_url from vault.decrypted_secrets where name = 'project_url';
  select decrypted_secret into service_key from vault.decrypted_secrets where name = 'service_role_key';
  if base_url is null or service_key is null then
    return new;
  end if;
  perform net.http_post(
    url := base_url || '/functions/v1/send-push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || service_key),
    body := jsonb_build_object('alert_id', new.id)
  );
  return new;
end;
$$;

create trigger alerts_push after insert on public.alerts
  for each row execute function public.notify_alert_push();

revoke execute on function
  public.register_push_token(text, text),
  public.alert_recipients(uuid),
  public.alert_push_tokens(uuid),
  public.notify_alert_push()
from anon, authenticated, public;
grant execute on function public.register_push_token(text, text) to authenticated;
grant execute on function public.alert_recipients(uuid), public.alert_push_tokens(uuid) to service_role;
