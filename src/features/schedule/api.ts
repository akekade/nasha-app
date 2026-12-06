import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import type { Audience } from '@/lib/audience';
import { supabase, unwrap } from '@/lib/supabase';
import type { AlertSeverity, ScheduleChange } from '@/lib/types';
import { useActive } from '@/providers/CompetitionProvider';

export const scheduleKey = (competitionId: string) => ['schedule', competitionId] as const;
export const changesKey = (competitionId: string) => ['schedule-changes', competitionId] as const;

export function useSchedule() {
  const { competition } = useActive();
  return useQuery({
    queryKey: scheduleKey(competition.id),
    queryFn: async () =>
      unwrap(
        await supabase
          .from('schedule_items')
          .select('*')
          .eq('competition_id', competition.id)
          .order('starts_at')
          .order('title'),
      ),
  });
}

export function useScheduleChanges() {
  const { competition } = useActive();
  return useQuery({
    queryKey: changesKey(competition.id),
    queryFn: async () =>
      unwrap(
        await supabase
          .from('schedule_changes')
          .select('*')
          .eq('competition_id', competition.id)
          .order('changed_at', { ascending: false }),
      ),
  });
}

/** Most recent change per schedule item, for "moved" badges. */
export function useLatestChanges(): Record<string, ScheduleChange> {
  const { data } = useScheduleChanges();
  return useMemo(() => {
    const latest: Record<string, ScheduleChange> = {};
    for (const change of data ?? []) {
      latest[change.schedule_item_id] ??= change;
    }
    return latest;
  }, [data]);
}

export type ScheduleDraft = {
  title: string;
  description: string;
  location: string;
  startsAt: string;
  endsAt: string | null;
  audience: Audience;
};

function toRow(d: ScheduleDraft) {
  return {
    title: d.title.trim(),
    description: d.description.trim() || null,
    location: d.location.trim() || null,
    starts_at: d.startsAt,
    ends_at: d.endsAt,
    audience_roles: d.audience.roles,
    audience_team_ids: d.audience.teamIds,
  };
}

function useInvalidateSchedule() {
  const qc = useQueryClient();
  const { competition } = useActive();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: scheduleKey(competition.id) }),
      qc.invalidateQueries({ queryKey: changesKey(competition.id) }),
      qc.invalidateQueries({ queryKey: ['alerts', competition.id] }),
    ]);
}

export function useCreateScheduleItem() {
  const { competition } = useActive();
  const invalidate = useInvalidateSchedule();
  return useMutation({
    mutationFn: async (d: ScheduleDraft) =>
      unwrap(
        await supabase
          .from('schedule_items')
          .insert({ ...toRow(d), competition_id: competition.id })
          .select()
          .single(),
      ),
    onSuccess: invalidate,
  });
}

/**
 * Saves edits. Time/location changes go through reschedule_item so they are
 * logged with a reason and can notify the item's audience.
 */
export function useUpdateScheduleItem() {
  const invalidate = useInvalidateSchedule();
  return useMutation({
    mutationFn: async ({
      id,
      draft,
      timeChanged,
      reason,
      alertSeverity,
    }: {
      id: string;
      draft: ScheduleDraft;
      timeChanged: boolean;
      reason: string;
      alertSeverity: AlertSeverity | null;
    }) => {
      const row = toRow(draft);
      unwrap(
        await supabase
          .from('schedule_items')
          .update({
            title: row.title,
            description: row.description,
            audience_roles: row.audience_roles,
            audience_team_ids: row.audience_team_ids,
          })
          .eq('id', id)
          .select()
          .single(),
      );
      if (timeChanged) {
        const { error } = await supabase.rpc('reschedule_item', {
          p_item_id: id,
          p_starts_at: row.starts_at,
          p_ends_at: row.ends_at ?? undefined,
          p_location: row.location ?? undefined,
          p_reason: reason.trim() || undefined,
          p_alert_severity: alertSeverity ?? undefined,
        });
        if (error) throw new Error(error.message);
      }
    },
    onSuccess: invalidate,
  });
}

export function useDeleteScheduleItem() {
  const invalidate = useInvalidateSchedule();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(await supabase.from('schedule_items').delete().eq('id', id).select()),
    onSuccess: invalidate,
  });
}
