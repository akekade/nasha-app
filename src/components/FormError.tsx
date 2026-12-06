import { StyleSheet, View } from 'react-native';

import { radius, spacing, useColors } from '@/theme';

import { Icon } from './Icon';
import { Text } from './Text';

export function FormError({ message }: { message: string | null | undefined }) {
  const colors = useColors();
  if (!message) return null;
  return (
    <View accessibilityRole="alert" style={[styles.box, { backgroundColor: colors.urgentBg }]}>
      <Icon name="warning" size={16} color="urgent" />
      <Text variant="caption" color="urgent" style={styles.text}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  text: { flex: 1 },
});
