import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { Audience } from '@/lib/audience';
import { supabase, unwrap } from '@/lib/supabase';
import type { InfoCategory } from '@/lib/types';
import { useActive } from '@/providers/CompetitionProvider';

export const infoKey = (competitionId: string) => ['info', competitionId] as const;

export function useInfoPages() {
  const { competition } = useActive();
  return useQuery({
    queryKey: infoKey(competition.id),
    queryFn: async () =>
      unwrap(
        await supabase
          .from('info_pages')
          .select('*')
          .eq('competition_id', competition.id)
          .order('pinned', { ascending: false })
          .order('sort_order')
          .order('title'),
      ),
  });
}

export type InfoDraft = {
  category: InfoCategory;
  title: string;
  body: string;
  pinned: boolean;
  audience: Audience;
};

function toRow(d: InfoDraft) {
  return {
    category: d.category,
    title: d.title.trim(),
    body: d.body.trim(),
    pinned: d.pinned,
    audience_roles: d.audience.roles,
    audience_team_ids: d.audience.teamIds,
  };
}

export function useSaveInfoPage() {
  const { competition } = useActive();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, draft }: { id: string | null; draft: InfoDraft }) =>
      id
        ? unwrap(
            await supabase.from('info_pages').update(toRow(draft)).eq('id', id).select().single(),
          )
        : unwrap(
            await supabase
              .from('info_pages')
              .insert({ ...toRow(draft), competition_id: competition.id })
              .select()
              .single(),
          ),
    onSuccess: () => qc.invalidateQueries({ queryKey: infoKey(competition.id) }),
  });
}

export function useDeleteInfoPage() {
  const { competition } = useActive();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(await supabase.from('info_pages').delete().eq('id', id).select()),
    onSuccess: () => qc.invalidateQueries({ queryKey: infoKey(competition.id) }),
  });
}
