import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Text } from '@/components/Text';
import { AlertCard } from '@/features/alerts/AlertCard';
import { useAcknowledge, useAlerts } from '@/features/alerts/api';
import { useNow } from '@/hooks/useNow';
import { useInfoPages } from '@/features/info/api';
import { useLatestChanges, useSchedule } from '@/features/schedule/api';
import { ScheduleItemRow } from '@/features/schedule/ScheduleItemRow';
import { useTeamNames } from '@/features/teams/api';
import { formatDateRange, formatDayHeading } from '@/lib/datetime';
import { INFO_CATEGORY_LABELS, ROLE_LABELS } from '@/lib/types';
import { useUserId } from '@/providers/AuthProvider';
import { useActive, useCompetitions } from '@/providers/CompetitionProvider';
import { spacing } from '@/theme';

export default function HomeScreen() {
  const userId = useUserId();
  const active = useActive();
  const { memberships } = useCompetitions();
  const { competition, role, teamId, teamName, isStaff } = active;
  const tz = competition.timezone;

  const schedule = useSchedule();
  const alerts = useAlerts();
  const info = useInfoPages();
  const changes = useLatestChanges();
  const teamNames = useTeamNames();
  const ack = useAcknowledge();

  // "Up next": items not yet finished, earliest first.
  const now = useNow();
  const upNext = useMemo(
    () =>
      (schedule.data ?? [])
        .filter((i) => new Date(i.ends_at ?? i.starts_at).getTime() >= now.getTime())
        .slice(0, 3),
    [schedule.data, now],
  );

  const pinnedAlert = useMemo(() => {
    const list = alerts.data ?? [];
    return (
      list.find(
        (a) =>
          a.severity === 'urgent' && !isStaff && !a.alert_acks.some((x) => x.user_id === userId),
      ) ??
      list[0] ??
      null
    );
  }, [alerts.data, isStaff, userId]);

  const pinnedInfo = (info.data ?? []).filter((p) => p.pinned).slice(0, 4);
  const dates = formatDateRange(competition.starts_on, competition.ends_on);

  const refreshing = schedule.isRefetching || alerts.isRefetching || info.isRefetching;
  const refresh = () => {
    void schedule.refetch();
    void alerts.refetch();
    void info.refetch();
  };

  return (
    <Screen onRefresh={refresh} refreshing={refreshing} edges={['top']}>
      <Card>
        <View style={styles.headerRow}>
          <View style={styles.flex}>
            <Text variant="heading">{competition.name}</Text>
            {dates ? <Text color="textMuted">{dates}</Text> : null}
            {competition.venue_name ? (
              <Text color="textMuted">{competition.venue_name}</Text>
            ) : null}
          </View>
          <Button
            title="Profile"
            variant="ghost"
            compact
            icon="person"
            accessibilityLabel="Your profile"
            onPress={() => router.push('/profile')}
          />
        </View>
        <View style={styles.badges}>
          <Badge label={ROLE_LABELS[role]} color="primary" background="surfaceMuted" />
          {teamName ? <Badge label={teamName} color="secondary" background="surfaceMuted" /> : null}
        </View>
        {memberships.length > 1 ? (
          <Button
            title="Switch competition"
            variant="secondary"
            compact
            icon="swap"
            onPress={() => router.push('/competitions')}
          />
        ) : null}
      </Card>

      {isStaff ? (
        <View style={styles.actions}>
          <View style={styles.flex}>
            <Button title="New alert" icon="alerts" onPress={() => router.push('/alerts/new')} />
          </View>
          <View style={styles.flex}>
            <Button
              title="Add event"
              variant="secondary"
              icon="add"
              onPress={() => router.push('/schedule/edit')}
            />
          </View>
        </View>
      ) : null}

      {pinnedAlert ? (
        <Section
          title="Latest alert"
          action={
            <Button
              title="All alerts"
              variant="ghost"
              compact
              onPress={() => router.push('/alerts')}
            />
          }>
          <AlertCard
            alert={pinnedAlert}
            userId={userId}
            timeZone={tz}
            teamNames={teamNames}
            isStaff={isStaff}
            acknowledging={ack.isPending}
            onAcknowledge={() => ack.mutate(pinnedAlert.id)}
          />
        </Section>
      ) : null}

      <Section
        title={upNext[0] ? `Up next · ${formatDayHeading(upNext[0].starts_at, tz)}` : 'Up next'}
        action={
          <Button
            title="Full schedule"
            variant="ghost"
            compact
            onPress={() => router.push('/schedule')}
          />
        }>
        {upNext.length === 0 ? (
          <Card>
            <Text color="textMuted">
              {schedule.isPending
                ? 'Loading schedule...'
                : 'Nothing else on the schedule. Enjoy the show!'}
            </Text>
          </Card>
        ) : (
          upNext.map((item) => (
            <ScheduleItemRow
              key={item.id}
              item={item}
              change={changes[item.id]}
              timeZone={tz}
              teamNames={teamNames}
              highlight={!!teamId && (item.audience_team_ids?.includes(teamId) ?? false)}
              onPress={() => router.push({ pathname: '/schedule/[id]', params: { id: item.id } })}
            />
          ))
        )}
      </Section>

      {pinnedInfo.length > 0 ? (
        <Section title="Need to know">
          <View style={styles.grid}>
            {pinnedInfo.map((page) => (
              <Card
                key={page.id}
                style={styles.tile}
                accessibilityLabel={page.title}
                onPress={() => router.push({ pathname: '/info/[id]', params: { id: page.id } })}>
                <Icon name={page.category === 'directions' ? 'map' : 'info'} color="primary" />
                <Text variant="caption" color="textMuted">
                  {INFO_CATEGORY_LABELS[page.category]}
                </Text>
                <Text style={styles.tileTitle}>{page.title}</Text>
              </Card>
            ))}
          </View>
        </Section>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  flex: { flex: 1, gap: spacing.xs },
  badges: { flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' },
  actions: { flexDirection: 'row', gap: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  tile: { flexBasis: '47%', flexGrow: 1, gap: spacing.xs },
  tileTitle: { fontWeight: '600' },
});
