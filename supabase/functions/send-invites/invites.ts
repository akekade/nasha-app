// Pure helpers for send-invites, kept free of I/O so they can be unit tested.

export type MemberRole = 'director' | 'board' | 'liaison' | 'production' | 'captain' | 'dancer';

export type InviteRequest = {
  competition_id: string;
  emails: string[];
  role: MemberRole;
  team_id: string | null;
};

/** What happened to one address, as the app shows it. */
export type InviteStatus =
  | 'emailed' // invitation saved and the email sent
  | 'has_account' // invitation saved; they already use Nasha and join next time they open it
  | 'email_failed' // invitation saved, but the email could not be sent
  | 'member' // already in this competition
  | 'taken' // someone else's pending invitation the caller may not change
  | 'invalid'; // not an email address

export type InviteResult = { email: string; status: InviteStatus };

const ROLES: readonly MemberRole[] = [
  'director',
  'board',
  'liaison',
  'production',
  'captain',
  'dancer',
];

export const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

/** Validates the request body; returns an error message for anything malformed. */
export function parseRequest(body: unknown): InviteRequest | string {
  if (typeof body !== 'object' || body === null) return 'Expected a JSON body';
  const b = body as Record<string, unknown>;
  if (typeof b.competition_id !== 'string') return 'competition_id is required';
  if (!Array.isArray(b.emails) || !b.emails.every((e) => typeof e === 'string'))
    return 'emails must be a list of addresses';
  if (b.emails.length === 0) return 'Add at least one email address';
  if (typeof b.role !== 'string' || !ROLES.includes(b.role as MemberRole))
    return 'role is not valid';
  if (b.team_id != null && typeof b.team_id !== 'string') return 'team_id is not valid';
  return {
    competition_id: b.competition_id,
    emails: b.emails as string[],
    role: b.role as MemberRole,
    team_id: (b.team_id as string | null | undefined) ?? null,
  };
}

/** "a dancer on Team Tarang", used in the email: "... invited you to join X as <this>". */
export function describeInvite(role: MemberRole, teamName: string | null): string {
  switch (role) {
    case 'dancer':
      return teamName ? `a dancer on ${teamName}` : 'a dancer';
    case 'captain':
      return teamName ? `captain of ${teamName}` : 'a captain';
    case 'director':
      return 'a director';
    case 'board':
      return 'a board member';
    case 'liaison':
      return 'a liaison';
    case 'production':
      return 'part of the production crew';
  }
}

/** Metadata the invite email template reads as {{ .Data.* }}. */
export function inviteEmailData(args: {
  competitionName: string;
  role: MemberRole;
  teamName: string | null;
  inviterName: string;
}) {
  return {
    competition_name: args.competitionName,
    invite_as: describeInvite(args.role, args.teamName),
    invited_by: args.inviterName.trim() || `The ${args.competitionName} board`,
  };
}
