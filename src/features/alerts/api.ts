import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { Audience } from '@/lib/audience';
import { supabase, unwrap } from '@/lib/supabase';
import type { AlertSeverity } from '@/lib/types';
import { useUserId } from '@/providers/AuthProvider';
import { useActive } from '@/providers/CompetitionProvider';

export const alertsKey = (competitionId: string) => ['alerts', competitionId] as const;

/** Alerts newest first, each with its acknowledgements (own only, or all for staff). */
export function useAlerts() {
  const { competition } = useActive();
  return useQuery({
    queryKey: alertsKey(competition.id),
    queryFn: async () =>
      unwrap(
        await supabase
          .from('alerts')
          .select('*, alert_acks(user_id, acked_at)')
          .eq('competition_id', competition.id)
          .order('created_at', { ascending: false })
          .limit(200),
      ),
  });
}

export type AlertWithAcks = NonNullable<ReturnType<typeof useAlerts>['data']>[number];

export function useAcknowledge() {
  const userId = useUserId();
  const { competition } = useActive();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (alertId: string) =>
      unwrap(
        await supabase.from('alert_acks').insert({ alert_id: alertId, user_id: userId }).select(),
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: alertsKey(competition.id) }),
  });
}

export type AlertDraft = {
  title: string;
  body: string;
  severity: AlertSeverity;
  audience: Audience;
  sendPush: boolean;
};

export function useCreateAlert() {
  const { competition } = useActive();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (d: AlertDraft) =>
      unwrap(
        await supabase
          .from('alerts')
          .insert({
            competition_id: competition.id,
            title: d.title.trim(),
            body: d.body.trim(),
            severity: d.severity,
            audience_roles: d.audience.roles,
            audience_team_ids: d.audience.teamIds,
            send_push: d.sendPush,
          })
          .select()
          .single(),
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: alertsKey(competition.id) }),
  });
}

export function useDeleteAlert() {
  const { competition } = useActive();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(await supabase.from('alerts').delete().eq('id', id).select()),
    onSuccess: () => qc.invalidateQueries({ queryKey: alertsKey(competition.id) }),
  });
}
