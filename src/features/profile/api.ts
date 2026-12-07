import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { supabase, unwrap } from '@/lib/supabase';
import type { Profile } from '@/lib/types';
import { useUserId } from '@/providers/AuthProvider';

export const profileKey = (userId: string) => ['profile', userId] as const;

export const profileQuery = (userId: string) => ({
  queryKey: profileKey(userId),
  queryFn: async () =>
    unwrap(await supabase.from('profiles').select('*').eq('id', userId).single()),
});

export function useMyProfile() {
  const userId = useUserId();
  return useQuery(profileQuery(userId));
}

export type ProfileUpdate = Pick<Profile, 'full_name' | 'phone' | 'discord_handle'>;

export function useUpdateProfile() {
  const userId = useUserId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: Partial<ProfileUpdate>) =>
      unwrap(await supabase.from('profiles').update(patch).eq('id', userId).select().single()),
    onSuccess: (profile) => {
      qc.setQueryData(profileKey(userId), profile);
      // Names appear in rosters and contacts.
      void qc.invalidateQueries({ queryKey: ['contacts'] });
    },
  });
}
