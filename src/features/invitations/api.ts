import { FunctionsHttpError } from '@supabase/supabase-js';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { supabase, unwrap } from '@/lib/supabase';
import type { MemberRole } from '@/lib/types';
import { useActive } from '@/providers/CompetitionProvider';

export const invitationsKey = (competitionId: string) => ['invitations', competitionId] as const;

/** Invitations the viewer may see: all for staff, their own team's for captains. */
export function useInvitations() {
  const { competition } = useActive();
  return useQuery({
    queryKey: invitationsKey(competition.id),
    queryFn: async () =>
      unwrap(
        await supabase
          .from('invitations')
          .select('*')
          .eq('competition_id', competition.id)
          .order('created_at', { ascending: false }),
      ),
  });
}

/** Mirrors InviteStatus in supabase/functions/send-invites/invites.ts. */
export type InviteStatus =
  'emailed' | 'has_account' | 'email_failed' | 'member' | 'taken' | 'invalid';
export type InviteResult = { email: string; status: InviteStatus };

export type InviteInput = { emails: string[]; role: MemberRole; teamId: string | null };

/** The function's own error message (e.g. a permission error) instead of a generic one. */
async function functionError(error: unknown): Promise<Error> {
  if (error instanceof FunctionsHttpError) {
    const body = (await error.context.json().catch(() => null)) as { error?: string } | null;
    if (body?.error) return new Error(body.error);
  }
  return error instanceof Error ? error : new Error('Could not send the invites');
}

export function useSendInvites() {
  const { competition } = useActive();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ emails, role, teamId }: InviteInput): Promise<InviteResult[]> => {
      const { data, error } = await supabase.functions.invoke<{ results: InviteResult[] }>(
        'send-invites',
        { body: { competition_id: competition.id, emails, role, team_id: teamId } },
      );
      if (error) throw await functionError(error);
      return data?.results ?? [];
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: invitationsKey(competition.id) }),
  });
}

export function useWithdrawInvitation() {
  const { competition } = useActive();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      unwrap(await supabase.from('invitations').delete().eq('id', id).select('id').single());
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: invitationsKey(competition.id) }),
  });
}
