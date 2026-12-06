import { StyleSheet, View } from 'react-native';

import { Badge, SeverityBadge, severityColor } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Text } from '@/components/Text';
import { useNow } from '@/hooks/useNow';
import { audienceOf, describeAudience } from '@/lib/audience';
import { formatRelative } from '@/lib/datetime';
import { spacing, useColors } from '@/theme';

import type { AlertWithAcks } from './api';

export function AlertCard({
  alert,
  userId,
  timeZone,
  teamNames,
  isStaff,
  onAcknowledge,
  acknowledging,
  onPress,
}: {
  alert: AlertWithAcks;
  userId: string;
  timeZone: string;
  teamNames: Record<string, string>;
  isStaff: boolean;
  onAcknowledge?: () => void;
  acknowledging?: boolean;
  onPress?: () => void;
}) {
  const colors = useColors();
  const now = useNow();
  const acked = alert.alert_acks.some((a) => a.user_id === userId);
  const audience = describeAudience(audienceOf(alert), teamNames);
  return (
    <Card
      accent={colors[severityColor(alert.severity)]}
      onPress={onPress}
      accessibilityLabel={alert.title}>
      <View style={styles.header}>
        <SeverityBadge severity={alert.severity} />
        <Text variant="caption" color="textMuted">
          {formatRelative(alert.created_at, timeZone, now)}
        </Text>
      </View>
      <Text variant="subheading">{alert.title}</Text>
      {alert.body ? <Text color="textMuted">{alert.body}</Text> : null}
      <View style={styles.footer}>
        {isStaff ? (
          <View style={styles.badges}>
            <Badge label={audience} color="textMuted" background="surfaceMuted" />
            {alert.severity === 'urgent' ? (
              <Badge
                label={`${alert.alert_acks.length} acknowledged`}
                color="success"
                background="successBg"
              />
            ) : null}
          </View>
        ) : alert.severity === 'urgent' ? (
          acked ? (
            <Badge label="Acknowledged" color="success" background="successBg" />
          ) : onAcknowledge ? (
            <Button
              title="Got it"
              compact
              icon="check"
              onPress={onAcknowledge}
              loading={acknowledging}
            />
          ) : null
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footer: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.xs },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
