import { ROLE_LABELS_PLURAL, type MemberRole } from './types';

/** Who a piece of content is for. `null` on either axis means "everyone". */
export type Audience = {
  roles: MemberRole[] | null;
  teamIds: string[] | null;
};

export const EVERYONE: Audience = { roles: null, teamIds: null };

export type Viewer = { role: MemberRole; teamId: string | null };

/**
 * Mirrors the database's can_see() for content filtering in the UI ("My team"
 * view). The database remains the source of truth for access.
 */
export function targetsViewer(audience: Audience, viewer: Viewer): boolean {
  const roleOk = audience.roles === null || audience.roles.includes(viewer.role);
  const teamOk =
    audience.teamIds === null ||
    (viewer.teamId !== null && audience.teamIds.includes(viewer.teamId));
  return roleOk && teamOk;
}

/** Normalizes picker state: empty selections mean "everyone" on that axis. */
export function toAudience(roles: MemberRole[], teamIds: string[]): Audience {
  return {
    roles: roles.length > 0 ? [...roles] : null,
    teamIds: teamIds.length > 0 ? [...teamIds] : null,
  };
}

/** Human summary such as "Captains · Team Tarang" or "Everyone". */
export function describeAudience(audience: Audience, teamNames: Record<string, string>): string {
  const parts: string[] = [];
  if (audience.roles) {
    parts.push(audience.roles.map((r) => ROLE_LABELS_PLURAL[r]).join(', '));
  }
  if (audience.teamIds) {
    parts.push(audience.teamIds.map((id) => teamNames[id] ?? 'Unknown team').join(', '));
  }
  return parts.length > 0 ? parts.join(' · ') : 'Everyone';
}

export function audienceOf(row: {
  audience_roles: MemberRole[] | null;
  audience_team_ids: string[] | null;
}): Audience {
  return { roles: row.audience_roles, teamIds: row.audience_team_ids };
}
