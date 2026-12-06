import { router, Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { EmptyState, Loading } from '@/components/States';
import { Text } from '@/components/Text';
import { useScheduleChanges, useSchedule } from '@/features/schedule/api';
import { useTeamNames } from '@/features/teams/api';
import { audienceOf, describeAudience } from '@/lib/audience';
import { formatDateTime, formatDayHeading, formatTimeRange } from '@/lib/datetime';
import { useActive } from '@/providers/CompetitionProvider';
import { spacing } from '@/theme';

export default function ScheduleItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { competition, isStaff } = useActive();
  const tz = competition.timezone;
  const schedule = useSchedule();
  const changes = useScheduleChanges();
  const teamNames = useTeamNames();

  if (schedule.isPending) return <Loading />;
  const item = schedule.data?.find((i) => i.id === id);
  if (!item) return <EmptyState icon="schedule" title="This item is no longer on the schedule" />;
  const history = (changes.data ?? []).filter((c) => c.schedule_item_id === item.id);

  return (
    <>
      <Stack.Screen
        options={{
          title: item.title,
          headerRight: isStaff
            ? () => (
                <Button
                  title="Edit"
                  compact
                  variant="ghost"
                  icon="edit"
                  onPress={() =>
                    router.push({ pathname: '/schedule/edit', params: { id: item.id } })
                  }
                />
              )
            : undefined,
        }}
      />
      <Screen>
        <Card>
          <Text variant="heading">{item.title}</Text>
          <View style={styles.meta}>
            <Icon name="clock" size={16} color="textMuted" />
            <Text color="textMuted">
              {formatDayHeading(item.starts_at, tz)} ·{' '}
              {formatTimeRange(item.starts_at, item.ends_at, tz)}
            </Text>
          </View>
          {item.location ? (
            <View style={styles.meta}>
              <Icon name="location" size={16} color="textMuted" />
              <Text color="textMuted">{item.location}</Text>
            </View>
          ) : null}
          <Badge
            label={describeAudience(audienceOf(item), teamNames)}
            color="textMuted"
            background="surfaceMuted"
          />
          {item.description ? <Text style={styles.description}>{item.description}</Text> : null}
        </Card>

        {history.length > 0 ? (
          <Section title="Change history">
            {history.map((c) => (
              <Card key={c.id}>
                <Text variant="caption" color="textMuted">
                  {formatDateTime(c.changed_at, tz)}
                </Text>
                {c.old_starts_at !== c.new_starts_at || c.old_ends_at !== c.new_ends_at ? (
                  <Text>
                    <Text style={styles.strike} color="textMuted">
                      {formatTimeRange(c.old_starts_at, c.old_ends_at, tz)}
                    </Text>
                    {' → '}
                    {formatTimeRange(c.new_starts_at, c.new_ends_at, tz)}
                  </Text>
                ) : null}
                {c.old_location !== c.new_location ? (
                  <Text>
                    <Text style={styles.strike} color="textMuted">
                      {c.old_location ?? 'No location'}
                    </Text>
                    {' → '}
                    {c.new_location ?? 'No location'}
                  </Text>
                ) : null}
                {c.reason ? <Text color="textMuted">{c.reason}</Text> : null}
              </Card>
            ))}
          </Section>
        ) : null}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  description: { marginTop: spacing.sm },
  strike: { textDecorationLine: 'line-through' },
});
