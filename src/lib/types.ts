import type { Enums, Tables } from './database.types';

export type MemberRole = Enums<'member_role'>;
export type AlertSeverity = Enums<'alert_severity'>;
export type InfoCategory = Enums<'info_category'>;

export type Competition = Tables<'competitions'>;
export type Team = Tables<'teams'>;
export type Membership = Tables<'memberships'>;
export type Profile = Tables<'profiles'>;
export type ScheduleItem = Tables<'schedule_items'>;
export type ScheduleChange = Tables<'schedule_changes'>;
export type Alert = Tables<'alerts'>;
export type InfoPage = Tables<'info_pages'>;
export type InviteCode = Tables<'invite_codes'>;
export type Invitation = Tables<'invitations'>;

export const STAFF_ROLES = [
  'director',
  'board',
  'liaison',
  'production',
] as const satisfies readonly MemberRole[];
export const ALL_ROLES = [
  ...STAFF_ROLES,
  'captain',
  'dancer',
] as const satisfies readonly MemberRole[];
export const TEAM_ROLES = ['captain', 'dancer'] as const satisfies readonly MemberRole[];

export const ROLE_LABELS: Record<MemberRole, string> = {
  director: 'Director',
  board: 'Board',
  liaison: 'Liaison',
  production: 'Production',
  captain: 'Captain',
  dancer: 'Dancer',
};

export const ROLE_LABELS_PLURAL: Record<MemberRole, string> = {
  director: 'Directors',
  board: 'Board',
  liaison: 'Liaisons',
  production: 'Production',
  captain: 'Captains',
  dancer: 'Dancers',
};

export const INFO_CATEGORY_LABELS: Record<InfoCategory, string> = {
  directions: 'Directions',
  day_of_workflow: 'Competition day',
  mixer: 'Mixer',
  after_party: 'After party',
  faq: 'What to expect',
  other: 'Other',
};

export const SEVERITY_LABELS: Record<AlertSeverity, string> = {
  info: 'Info',
  important: 'Important',
  urgent: 'Urgent',
};

export function isStaffRole(role: MemberRole | null | undefined): boolean {
  return role != null && (STAFF_ROLES as readonly MemberRole[]).includes(role);
}
