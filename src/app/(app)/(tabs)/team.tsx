import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { ErrorState, Loading } from '@/components/States';
import { Text } from '@/components/Text';
import {
  useContacts,
  useInviteCodes,
  useTeams,
  useTeamNames,
  type Contact,
} from '@/features/teams/api';
import { ContactCard } from '@/features/teams/ContactCard';
import { InviteCodeCard, inviteLabel } from '@/features/teams/InviteCodeCard';
import { isStaffRole, ROLE_LABELS } from '@/lib/types';
import { useUserId } from '@/providers/AuthProvider';
import { useActive } from '@/providers/CompetitionProvider';
import { spacing } from '@/theme';

const ROLE_ORDER = ['director', 'board', 'liaison', 'production', 'captain', 'dancer'];
const byRole = (a: Contact, b: Contact) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role);

export default function TeamScreen() {
  const userId = useUserId();
  const { competition, isStaff, isDirector, teamId, teamName } = useActive();
  const contacts = useContacts();
  const teams = useTeams();
  const codes = useInviteCodes();
  const teamNames = useTeamNames();

  const data = useMemo(() => {
    const all = contacts.data ?? [];
    const myTeam = teams.data?.find((t) => t.id === teamId);
    const liaisonIds = new Set(myTeam?.team_liaisons.map((l) => l.user_id) ?? []);
    return {
      liaisons: all.filter((c) => liaisonIds.has(c.userId)),
      board: all.filter((c) => isStaffRole(c.role) && !liaisonIds.has(c.userId)).sort(byRole),
      teammates: all
        .filter((c) => teamId && c.teamId === teamId && c.userId !== userId)
        .sort(byRole),
      byTeam: (teams.data ?? []).map((t) => ({
        team: t,
        members: all.filter((c) => c.teamId === t.id).sort(byRole),
        liaisons: all.filter((c) => t.team_liaisons.some((l) => l.user_id === c.userId)),
      })),
      unassignedStaff: all.filter((c) => isStaffRole(c.role)).sort(byRole),
    };
  }, [contacts.data, teams.data, teamId, userId]);

  if (contacts.isPending || teams.isPending) return <Loading />;
  if (contacts.error)
    return <ErrorState error={contacts.error} onRetry={() => contacts.refetch()} />;

  const refresh = () => {
    void contacts.refetch();
    void teams.refetch();
    void codes.refetch();
  };

  return (
    <Screen onRefresh={refresh} refreshing={contacts.isRefetching}>
      {isDirector ? (
        <Button
          title="Manage teams and roles"
          icon="settings"
          onPress={() => router.push('/manage')}
        />
      ) : null}

      {(codes.data?.length ?? 0) > 0 ? (
        <Section title="Invite codes">
          {codes
            .data!.slice()
            .sort((a, b) => inviteLabel(a, teamNames).localeCompare(inviteLabel(b, teamNames)))
            .map((code) => (
              <InviteCodeCard
                key={code.code}
                code={code}
                label={inviteLabel(code, teamNames)}
                competitionName={competition.name}
              />
            ))}
        </Section>
      ) : null}

      {isStaff ? (
        <>
          <Section title="Board">
            {data.unassignedStaff.map((c) => (
              <ContactCard key={c.userId} contact={c} />
            ))}
          </Section>
          {data.byTeam.map(({ team, members, liaisons }) => (
            <Section key={team.id} title={`${team.name} · ${members.length}`}>
              <Card>
                <Text variant="caption" color="textMuted">
                  Liaison:{' '}
                  {liaisons.length > 0 ? liaisons.map((l) => l.name).join(', ') : 'not assigned'}
                </Text>
                {members.length === 0 ? (
                  <Text color="textMuted">No members yet. Share the team&apos;s invite codes.</Text>
                ) : (
                  members.map((m) => (
                    <View key={m.userId} style={styles.member}>
                      <Text style={styles.flex}>{m.name}</Text>
                      <Text
                        variant="caption"
                        color={m.role === 'captain' ? 'primary' : 'textMuted'}>
                        {ROLE_LABELS[m.role]}
                      </Text>
                    </View>
                  ))
                )}
              </Card>
            </Section>
          ))}
        </>
      ) : (
        <>
          <Section title={data.liaisons.length > 1 ? 'Your liaisons' : 'Your liaison'}>
            {data.liaisons.length > 0 ? (
              data.liaisons.map((c) => (
                <ContactCard key={c.userId} contact={c} subtitle={`Liaison for ${teamName}`} />
              ))
            ) : (
              <Card>
                <Text color="textMuted">
                  Your liaison hasn&apos;t been assigned yet. Contact the board below.
                </Text>
              </Card>
            )}
          </Section>
          <Section title="Board">
            {data.board.map((c) => (
              <ContactCard key={c.userId} contact={c} />
            ))}
          </Section>
          {teamName ? (
            <Section title={teamName}>
              <Card>
                {data.teammates.length === 0 ? (
                  <Text color="textMuted">No teammates have joined yet.</Text>
                ) : (
                  data.teammates.map((m) => (
                    <View key={m.userId} style={styles.member}>
                      <Text style={styles.flex}>{m.name}</Text>
                      <Text
                        variant="caption"
                        color={m.role === 'captain' ? 'primary' : 'textMuted'}>
                        {ROLE_LABELS[m.role]}
                      </Text>
                    </View>
                  ))
                )}
              </Card>
            </Section>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  member: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 32 },
  flex: { flex: 1 },
});
