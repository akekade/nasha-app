import { router, Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { SegmentedControl } from '@/components/SegmentedControl';
import { EmptyState, ErrorState, Loading } from '@/components/States';
import { useLatestChanges, useSchedule } from '@/features/schedule/api';
import { ScheduleItemRow } from '@/features/schedule/ScheduleItemRow';
import { useTeamNames, useTeams } from '@/features/teams/api';
import { groupByDay } from '@/lib/datetime';
import { useActive } from '@/providers/CompetitionProvider';
import { spacing } from '@/theme';

const ALL = 'all';

export default function ScheduleScreen() {
  const { competition, isStaff, teamId } = useActive();
  const schedule = useSchedule();
  const teams = useTeams();
  const teamNames = useTeamNames();
  const changes = useLatestChanges();
  // Staff filter by team; team members choose between everything they can see and their team's slots.
  const [teamFilter, setTeamFilter] = useState<string>(ALL);
  const [mine, setMine] = useState<'all' | 'team'>('all');

  const groups = useMemo(() => {
    const items = (schedule.data ?? []).filter((item) => {
      if (isStaff && teamFilter !== ALL) {
        return item.audience_team_ids === null || item.audience_team_ids.includes(teamFilter);
      }
      if (!isStaff && mine === 'team') {
        return !!teamId && (item.audience_team_ids?.includes(teamId) ?? false);
      }
      return true;
    });
    return groupByDay(items, competition.timezone);
  }, [schedule.data, isStaff, teamFilter, mine, teamId, competition.timezone]);

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: isStaff
            ? () => (
                <View style={styles.headerAction}>
                  <Button
                    title="Add"
                    compact
                    icon="add"
                    onPress={() => router.push('/schedule/edit')}
                  />
                </View>
              )
            : undefined,
        }}
      />
      {schedule.isPending ? (
        <Loading />
      ) : schedule.error ? (
        <ErrorState error={schedule.error} onRetry={() => schedule.refetch()} />
      ) : (
        <Screen onRefresh={() => schedule.refetch()} refreshing={schedule.isRefetching}>
          {isStaff && (teams.data?.length ?? 0) > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chips}>
              <Chip
                label="All teams"
                selected={teamFilter === ALL}
                onPress={() => setTeamFilter(ALL)}
              />
              {teams.data?.map((t) => (
                <Chip
                  key={t.id}
                  label={t.name}
                  selected={teamFilter === t.id}
                  onPress={() => setTeamFilter(t.id)}
                />
              ))}
            </ScrollView>
          ) : null}
          {!isStaff && teamId ? (
            <SegmentedControl
              options={[
                { value: 'all', label: 'Everything' },
                { value: 'team', label: 'My team only' },
              ]}
              value={mine}
              onChange={setMine}
            />
          ) : null}
          {groups.length === 0 ? (
            <EmptyState
              icon="schedule"
              title="Nothing scheduled yet"
              message={isStaff ? 'Add the first item with the Add button.' : 'Check back soon.'}
            />
          ) : (
            groups.map((group) => (
              <Section key={group.key} title={group.title}>
                {group.items.map((item) => (
                  <ScheduleItemRow
                    key={item.id}
                    item={item}
                    change={changes[item.id]}
                    timeZone={competition.timezone}
                    teamNames={teamNames}
                    highlight={!!teamId && (item.audience_team_ids?.includes(teamId) ?? false)}
                    onPress={() =>
                      router.push({ pathname: '/schedule/[id]', params: { id: item.id } })
                    }
                  />
                ))}
              </Section>
            ))
          )}
        </Screen>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  chips: { gap: spacing.sm },
  headerAction: { marginRight: spacing.lg },
});
