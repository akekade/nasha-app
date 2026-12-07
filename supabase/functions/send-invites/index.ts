// Invites people to a competition by email. Called by the app with the
// signed-in user's token: the database decides whether they may invite that
// role and team (create_invitations), then this function sends each new
// invitee an email through Supabase Auth, so invites use the same mail setup
// as sign-in codes.
import { createClient } from 'npm:@supabase/supabase-js@2';

import {
  CORS_HEADERS,
  inviteEmailData,
  parseRequest,
  type InviteResult,
  type InviteStatus,
} from './invites.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });

type CreatedInvitation = { email: string; status: string; invitation_id: string | null };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (req.method !== 'POST') return json(405, { error: 'POST only' });

  const authorization = req.headers.get('Authorization');
  if (!authorization) return json(401, { error: 'Sign in to invite people' });

  const parsed = parseRequest(await req.json().catch(() => null));
  if (typeof parsed === 'string') return json(400, { error: parsed });

  // As the caller, so create_invitations checks their own permissions.
  const asCaller = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  });
  const { data: caller } = await asCaller.auth.getUser();
  if (!caller.user) return json(401, { error: 'Sign in to invite people' });

  const { data: created, error: createError } = await asCaller.rpc('create_invitations', {
    p_competition_id: parsed.competition_id,
    p_emails: parsed.emails,
    p_role: parsed.role,
    p_team_id: parsed.team_id,
  });
  if (createError) {
    return json(createError.code === '42501' ? 403 : 400, { error: createError.message });
  }

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const [competition, team, inviter] = await Promise.all([
    admin.from('competitions').select('name').eq('id', parsed.competition_id).single(),
    parsed.team_id
      ? admin.from('teams').select('name').eq('id', parsed.team_id).single()
      : Promise.resolve({ data: null }),
    admin.from('profiles').select('full_name').eq('id', caller.user.id).single(),
  ]);
  const data = inviteEmailData({
    competitionName: competition.data?.name ?? 'Nasha',
    role: parsed.role,
    teamName: team.data?.name ?? null,
    inviterName: inviter.data?.full_name ?? '',
  });

  const results: InviteResult[] = [];
  const emailed: string[] = [];
  for (const row of (created ?? []) as CreatedInvitation[]) {
    if (row.status !== 'invited') {
      results.push({ email: row.email, status: row.status as InviteStatus });
      continue;
    }
    const { error } = await admin.auth.admin.inviteUserByEmail(row.email, { data });
    if (!error) {
      emailed.push(row.invitation_id!);
      results.push({ email: row.email, status: 'emailed' });
    } else if (error.code === 'email_exists') {
      // A confirmed account: the invitation is claimed when they next open the app.
      results.push({ email: row.email, status: 'has_account' });
    } else {
      console.error('Invite email failed', row.email, error.message);
      results.push({ email: row.email, status: 'email_failed' });
    }
  }

  if (emailed.length > 0) {
    await admin
      .from('invitations')
      .update({ emailed_at: new Date().toISOString() })
      .in('id', emailed);
  }
  return json(200, { results });
});
