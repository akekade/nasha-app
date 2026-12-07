import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { supabase, unwrap } from '@/lib/supabase';
import { isStaffRole, type Competition, type MemberRole } from '@/lib/types';

import { useAuth } from './AuthProvider';

export type MyMembership = {
  competition: Competition;
  role: MemberRole;
  teamId: string | null;
  teamName: string | null;
};

export type ActiveCompetition = MyMembership & { isStaff: boolean; isDirector: boolean };

type CompetitionState = {
  memberships: MyMembership[];
  active: ActiveCompetition | null;
  loading: boolean;
  error: Error | null;
  setActiveId: (id: string) => void;
  refetch: () => Promise<unknown>;
};

const CompetitionContext = createContext<CompetitionState | null>(null);
const STORAGE_KEY = 'nasha.activeCompetitionId';

export const membershipsQueryKey = (userId: string | undefined) => ['memberships', userId] as const;

export function CompetitionProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const userId = session?.user.id;
  const [storedId, setStoredId] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(setStoredId, () => setStoredId(null));
  }, []);

  const query = useQuery({
    queryKey: membershipsQueryKey(userId),
    enabled: !!userId,
    queryFn: async (): Promise<MyMembership[]> => {
      // Email invitations for this address become memberships before we list them.
      unwrap(await supabase.rpc('claim_invitations'));
      const rows = unwrap(
        await supabase
          .from('memberships')
          .select('role, team_id, competition:competitions!inner(*), team:teams(name)')
          .eq('user_id', userId!)
          .order('created_at', { ascending: false }),
      );
      return rows.map((r) => ({
        competition: r.competition,
        role: r.role,
        teamId: r.team_id,
        teamName: r.team?.name ?? null,
      }));
    },
  });

  const setActiveId = useCallback((id: string) => {
    setStoredId(id);
    AsyncStorage.setItem(STORAGE_KEY, id).catch(() => undefined);
  }, []);

  const value = useMemo<CompetitionState>(() => {
    const memberships = query.data ?? [];
    const current =
      memberships.find((m) => m.competition.id === storedId) ?? memberships[0] ?? null;
    return {
      memberships,
      active: current
        ? {
            ...current,
            isStaff: isStaffRole(current.role),
            isDirector: current.role === 'director',
          }
        : null,
      loading: !!userId && (query.isPending || storedId === undefined),
      error: query.error,
      setActiveId,
      refetch: query.refetch,
    };
  }, [query.data, query.isPending, query.error, query.refetch, storedId, userId, setActiveId]);

  return <CompetitionContext.Provider value={value}>{children}</CompetitionContext.Provider>;
}

export function useCompetitions(): CompetitionState {
  const ctx = useContext(CompetitionContext);
  if (!ctx) throw new Error('useCompetitions must be used inside CompetitionProvider');
  return ctx;
}

/** The active competition. Only call inside the (app) group, which guarantees one. */
export function useActive(): ActiveCompetition {
  const { active } = useCompetitions();
  if (!active) throw new Error('useActive called without an active competition');
  return active;
}
