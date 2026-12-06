import { StyleSheet, Text, View } from 'react-native';

import { fontSize, spacing, useColors } from '@/theme';

export default function Home() {
  const colors = useColors();
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Nasha</Text>
      <Text style={{ color: colors.textMuted }}>Schedules and alerts for dance competitions</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  title: { fontSize: fontSize.xxl, fontWeight: '700' },
});
