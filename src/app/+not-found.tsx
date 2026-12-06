import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { fontSize, spacing, useColors } from '@/theme';

export default function NotFoundScreen() {
  const colors = useColors();
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>This screen doesn&apos;t exist.</Text>
      <Link href="/" style={[styles.link, { color: colors.primary }]}>
        Go to home
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  title: { fontSize: fontSize.xl, fontWeight: '700' },
  link: { marginTop: spacing.lg, paddingVertical: spacing.lg, fontSize: fontSize.md },
});
