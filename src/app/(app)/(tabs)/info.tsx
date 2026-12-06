import { router, Stack } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { EmptyState, ErrorState, Loading } from '@/components/States';
import { Text } from '@/components/Text';
import { useInfoPages } from '@/features/info/api';
import { INFO_CATEGORY_LABELS, type InfoCategory, type InfoPage } from '@/lib/types';
import { useActive } from '@/providers/CompetitionProvider';
import { spacing } from '@/theme';

const CATEGORY_ORDER: InfoCategory[] = [
  'directions',
  'day_of_workflow',
  'mixer',
  'after_party',
  'faq',
  'other',
];

export default function InfoScreen() {
  const { isStaff } = useActive();
  const pages = useInfoPages();

  const sections = useMemo(() => {
    const byCategory = new Map<InfoCategory, InfoPage[]>();
    for (const page of pages.data ?? []) {
      byCategory.set(page.category, [...(byCategory.get(page.category) ?? []), page]);
    }
    return CATEGORY_ORDER.filter((c) => byCategory.has(c)).map((c) => ({
      category: c,
      pages: byCategory.get(c)!,
    }));
  }, [pages.data]);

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
                    onPress={() => router.push('/info/edit')}
                  />
                </View>
              )
            : undefined,
        }}
      />
      {pages.isPending ? (
        <Loading />
      ) : pages.error ? (
        <ErrorState error={pages.error} onRetry={() => pages.refetch()} />
      ) : sections.length === 0 ? (
        <EmptyState
          icon="info"
          title="No info yet"
          message={
            isStaff
              ? 'Add directions, the competition-day workflow, mixer and after-party rules.'
              : 'Directions and competition-day details will appear here.'
          }
        />
      ) : (
        <Screen onRefresh={() => pages.refetch()} refreshing={pages.isRefetching}>
          {sections.map(({ category, pages: list }) => (
            <Section key={category} title={INFO_CATEGORY_LABELS[category]}>
              {list.map((page) => (
                <Card
                  key={page.id}
                  accessibilityLabel={page.title}
                  onPress={() => router.push({ pathname: '/info/[id]', params: { id: page.id } })}>
                  <View style={styles.row}>
                    <Text variant="subheading" style={styles.flex}>
                      {page.title}
                    </Text>
                    <Icon name="chevronRight" color="textMuted" />
                  </View>
                </Card>
              ))}
            </Section>
          ))}
        </Screen>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  headerAction: { marginRight: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
});
