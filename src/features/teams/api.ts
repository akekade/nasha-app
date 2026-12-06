import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { supabase, unwrap } from '@/lib/supabase';
import type { MemberRole } from '@/lib/types';
import { useActive } from '@/providers/CompetitionProvider';

export const teamsKey = (competitionId: string) => ['teams', competitionId] as const;
export const contactsKey = (competitionId: string) => ['contacts', competitionId] as const;
export const codesKey = (competitionId: string) => ['invite-codes', competitionId] as const;

export function useTeams() {
  const { competition } = useActive();
  return useQuery({
    queryKey: teamsKey(competition.id),
    queryFn: async () =>
      unwrap(
        await supabase
          .from('teams')
          .select('*, team_liaisons(user_id)')
          .eq('competition_id', competition.id)
          .order('name'),
      ),
  });
}

/** id -> name, for audience labels. */
export function useTeamNames(): Record<string, string> {
  const { data } = useTeams();
  return useMemo(() => Object.fromEntries((data ?? []).map((t) => [t.id, t.name])), [data]);
}

export type Contact = {
  userId: string;
  role: MemberRole;
  teamId: string | null;
  name: string;
  phone: string | null;
  discord: string | null;
};

/** Everyone the viewer is allowed to see (RLS decides), with contact details. */
export function useContacts() {
  const { competition } = useActive();
  return useQuery({
    queryKey: contactsKey(competition.id),
    queryFn: async (): Promise<Contact[]> => {
      const rows = unwrap(
        await supabase
          .from('memberships')
          .select('user_id, role, team_id, profile:profiles(full_name, phone, discord_handle)')
          .eq('competition_id', competition.id),
      );
      return rows
        .map((r) => ({
          userId: r.user_id,
          role: r.role,
          teamId: r.team_id,
          name: r.profile?.full_name.trim() || 'Unnamed member',
          phone: r.profile?.phone ?? null,
          discord: r.profile?.discord_handle ?? null,
        }))
        .sort((a, b) => a.name.localeCompare(b.name));
    },
  });
}

export function useInviteCodes() {
  const { competition } = useActive();
  return useQuery({
    queryKey: codesKey(competition.id),
    queryFn: async () =>
      unwrap(await supabase.from('invite_codes').select('*').eq('competition_id', competition.id)),
  });
}

function useInvalidateTeamData() {
  const qc = useQueryClient();
  const { competition } = useActive();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: teamsKey(competition.id) }),
      qc.invalidateQueries({ queryKey: contactsKey(competition.id) }),
      qc.invalidateQueries({ queryKey: codesKey(competition.id) }),
    ]);
}

export function useCreateTeam() {
  const { competition } = useActive();
  const invalidate = useInvalidateTeamData();
  return useMutation({
    mutationFn: async (name: string) =>
      unwrap(
        await supabase
          .from('teams')
          .insert({ competition_id: competition.id, name: name.trim() })
          .select()
          .single(),
      ),
    onSuccess: invalidate,
  });
}

export function useDeleteTeam() {
  const invalidate = useInvalidateTeamData();
  return useMutation({
    mutationFn: async (teamId: string) =>
      unwrap(await supabase.from('teams').delete().eq('id', teamId).select()),
    onSuccess: invalidate,
  });
}

export function useUpdateMember() {
  const { competition } = useActive();
  const qc = useQueryClient();
  const invalidate = useInvalidateTeamData();
  return useMutation({
    mutationFn: async (m: { userId: string; role: MemberRole; teamId: string | null }) =>
      unwrap(
        await supabase
          .from('memberships')
          .update({ role: m.role, team_id: m.teamId })
          .eq('competition_id', competition.id)
          .eq('user_id', m.userId)
          .select()
          .single(),
      ),
    onSuccess: async () => {
      await invalidate();
      // The current user's own role may have changed.
      await qc.invalidateQueries({ queryKey: ['memberships'] });
    },
  });
}

export function useRemoveMember() {
  const { competition } = useActive();
  const invalidate = useInvalidateTeamData();
  return useMutation({
    mutationFn: async (userId: string) =>
      unwrap(
        await supabase
          .from('memberships')
          .delete()
          .eq('competition_id', competition.id)
          .eq('user_id', userId)
          .select(),
      ),
    onSuccess: invalidate,
  });
}

export function useSetLiaison() {
  const { competition } = useActive();
  const invalidate = useInvalidateTeamData();
  return useMutation({
    mutationFn: async ({
      teamId,
      userId,
      assigned,
    }: {
      teamId: string;
      userId: string;
      assigned: boolean;
    }) => {
      if (assigned) {
        unwrap(
          await supabase
            .from('team_liaisons')
            .insert({ team_id: teamId, user_id: userId, competition_id: competition.id })
            .select(),
        );
      } else {
        unwrap(
          await supabase
            .from('team_liaisons')
            .delete()
            .eq('team_id', teamId)
            .eq('user_id', userId)
            .select(),
        );
      }
    },
    onSuccess: invalidate,
  });
}
