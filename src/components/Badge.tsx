import { StyleSheet, View } from 'react-native';

import type { AlertSeverity } from '@/lib/types';
import { SEVERITY_LABELS } from '@/lib/types';
import { radius, spacing, useColors, type ColorName } from '@/theme';

import { Text } from './Text';

export function Badge({
  label,
  color,
  background,
}: {
  label: string;
  color: ColorName;
  background: ColorName;
}) {
  const colors = useColors();
  return (
    <View style={[styles.badge, { backgroundColor: colors[background] }]}>
      <Text variant="label" color={color}>
        {label}
      </Text>
    </View>
  );
}

const SEVERITY_COLORS: Record<AlertSeverity, { color: ColorName; background: ColorName }> = {
  info: { color: 'info', background: 'infoBg' },
  important: { color: 'important', background: 'importantBg' },
  urgent: { color: 'urgent', background: 'urgentBg' },
};

export function SeverityBadge({ severity }: { severity: AlertSeverity }) {
  return <Badge label={SEVERITY_LABELS[severity]} {...SEVERITY_COLORS[severity]} />;
}

export function severityColor(severity: AlertSeverity): ColorName {
  return SEVERITY_COLORS[severity].color;
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
});
