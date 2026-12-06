import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { spacing, useColors } from '@/theme';

import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export function Loading() {
  const colors = useColors();
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.primary} size="large" />
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  message,
}: {
  icon: IconName;
  title: string;
  message?: string;
}) {
  return (
    <View style={styles.center}>
      <Icon name={icon} size={36} color="textMuted" />
      <Text variant="subheading" style={styles.text}>
        {title}
      </Text>
      {message ? (
        <Text color="textMuted" style={styles.text}>
          {message}
        </Text>
      ) : null}
    </View>
  );
}

export function ErrorState({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <View style={styles.center}>
      <Icon name="warning" size={36} color="urgent" />
      <Text variant="subheading" style={styles.text}>
        Something went wrong
      </Text>
      <Text color="textMuted" style={styles.text}>
        {error.message}
      </Text>
      {onRetry ? <Button title="Try again" variant="secondary" onPress={onRetry} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  text: { textAlign: 'center' },
});
