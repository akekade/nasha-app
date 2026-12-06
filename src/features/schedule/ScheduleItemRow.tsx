import { StyleSheet, View } from 'react-native';

import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';
import { describeAudience, audienceOf } from '@/lib/audience';
import { formatTime, formatTimeRange } from '@/lib/datetime';
import type { ScheduleChange, ScheduleItem } from '@/lib/types';
import { spacing } from '@/theme';

export function ScheduleItemRow({
  item,
  change,
  timeZone,
  teamNames,
  onPress,
  highlight = false,
}: {
  item: ScheduleItem;
  change?: ScheduleChange;
  timeZone: string;
  teamNames: Record<string, string>;
  onPress: () => void;
  /** Marks items specific to the viewer's team. */
  highlight?: boolean;
}) {
  const audience = describeAudience(audienceOf(item), teamNames);
  const moved = change && change.old_starts_at !== change.new_starts_at;
  return (
    <Card
      onPress={onPress}
      accessibilityLabel={`${item.title}, ${formatTimeRange(item.starts_at, item.ends_at, timeZone)}`}>
      <View style={styles.row}>
        <View style={styles.time}>
          <Text variant="body" style={styles.startTime} numberOfLines={1}>
            {formatTime(item.starts_at, timeZone)}
          </Text>
          {item.ends_at ? (
            <Text variant="caption" color="textMuted" numberOfLines={1}>
              to {formatTime(item.ends_at, timeZone)}
            </Text>
          ) : null}
        </View>
        <View style={styles.body}>
          <Text variant="subheading">{item.title}</Text>
          {item.location ? (
            <View style={styles.meta}>
              <Icon name="location" size={14} color="textMuted" />
              <Text variant="caption" color="textMuted">
                {item.location}
              </Text>
            </View>
          ) : null}
          <View style={styles.badges}>
            {highlight ? (
              <Badge label="Your team" color="secondary" background="surfaceMuted" />
            ) : null}
            {audience !== 'Everyone' && !highlight ? (
              <Badge label={audience} color="textMuted" background="surfaceMuted" />
            ) : null}
            {moved ? (
              <Badge
                label={`Moved from ${formatTime(change.old_starts_at, timeZone)}`}
                color="important"
                background="importantBg"
              />
            ) : change ? (
              <Badge label="Updated" color="important" background="importantBg" />
            ) : null}
          </View>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  time: { width: 88 },
  startTime: { fontWeight: '700' },
  body: { flex: 1, gap: spacing.xs },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xs },
});
