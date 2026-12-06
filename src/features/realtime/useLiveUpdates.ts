import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { supabase } from '@/lib/supabase';
import { alertsKey } from '@/features/alerts/api';
import { changesKey, scheduleKey } from '@/features/schedule/api';

/**
 * Keeps schedule and alerts fresh while the app is open. Changes only trigger
 * a refetch; RLS on the refetch decides what this user actually sees.
 */
export function useLiveUpdates(competitionId: string) {
  const qc = useQueryClient();

  useEffect(() => {
    const filter = `competition_id=eq.${competitionId}`;
    const channel = supabase
      .channel(`competition:${competitionId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'schedule_items', filter },
        () => {
          void qc.invalidateQueries({ queryKey: scheduleKey(competitionId) });
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'schedule_changes', filter },
        () => {
          void qc.invalidateQueries({ queryKey: changesKey(competitionId) });
        },
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'alerts', filter }, () => {
        void qc.invalidateQueries({ queryKey: alertsKey(competitionId) });
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [competitionId, qc]);
}
