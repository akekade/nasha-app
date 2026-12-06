import { useMutation, useQueryClient } from '@tanstack/react-query';

import { supabase, unwrap } from '@/lib/supabase';
import { useCompetitions } from '@/providers/CompetitionProvider';

/** After joining or creating, refresh memberships and switch to that competition. */
function useAfterMembershipChange() {
  const qc = useQueryClient();
  const { setActiveId } = useCompetitions();
  return async (competitionId: string) => {
    setActiveId(competitionId);
    await qc.invalidateQueries({ queryKey: ['memberships'] });
  };
}

export function useJoinWithCode() {
  const after = useAfterMembershipChange();
  return useMutation({
    mutationFn: async (code: string) =>
      unwrap(await supabase.rpc('join_with_code', { p_code: code.trim().toUpperCase() })),
    onSuccess: after,
  });
}

export type NewCompetition = {
  name: string;
  venueName: string;
  venueAddress: string;
  startsOn: string;
  endsOn: string;
  timezone: string;
};

export function useCreateCompetition() {
  const after = useAfterMembershipChange();
  return useMutation({
    mutationFn: async (c: NewCompetition) =>
      unwrap(
        await supabase.rpc('create_competition', {
          p_name: c.name.trim(),
          p_venue_name: c.venueName.trim() || undefined,
          p_venue_address: c.venueAddress.trim() || undefined,
          p_starts_on: c.startsOn.trim() || undefined,
          p_ends_on: c.endsOn.trim() || undefined,
          p_timezone: c.timezone.trim() || undefined,
        }),
      ),
    onSuccess: after,
  });
}

export type CompetitionDetails = {
  name: string;
  venue_name: string | null;
  venue_address: string | null;
  starts_on: string | null;
  ends_on: string | null;
  timezone: string;
};

export function useUpdateCompetition(competitionId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: CompetitionDetails) =>
      unwrap(
        await supabase.from('competitions').update(patch).eq('id', competitionId).select().single(),
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['memberships'] }),
  });
}
