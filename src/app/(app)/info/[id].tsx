import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Linking, Platform } from 'react-native';

import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Markdown } from '@/components/Markdown';
import { Screen } from '@/components/Screen';
import { EmptyState, Loading } from '@/components/States';
import { Text } from '@/components/Text';
import { useInfoPages } from '@/features/info/api';
import { useTeamNames } from '@/features/teams/api';
import { audienceOf, describeAudience } from '@/lib/audience';
import { mapsUrl } from '@/lib/maps';
import { INFO_CATEGORY_LABELS } from '@/lib/types';
import { useActive } from '@/providers/CompetitionProvider';

export default function InfoPageScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { competition, isStaff } = useActive();
  const pages = useInfoPages();
  const teamNames = useTeamNames();

  if (pages.isPending) return <Loading />;
  const page = pages.data?.find((p) => p.id === id);
  if (!page) return <EmptyState icon="info" title="This page was removed" />;
  const address = competition.venue_address;

  return (
    <>
      <Stack.Screen
        options={{
          title: INFO_CATEGORY_LABELS[page.category],
          headerRight: isStaff
            ? () => (
                <Button
                  title="Edit"
                  compact
                  variant="ghost"
                  icon="edit"
                  onPress={() => router.push({ pathname: '/info/edit', params: { id: page.id } })}
                />
              )
            : undefined,
        }}
      />
      <Screen onRefresh={() => pages.refetch()} refreshing={pages.isRefetching}>
        <Text variant="title">{page.title}</Text>
        {isStaff ? (
          <Badge
            label={describeAudience(audienceOf(page), teamNames)}
            color="textMuted"
            background="surfaceMuted"
          />
        ) : null}
        {page.category === 'directions' && address ? (
          <Card>
            <Text color="textMuted">{competition.venue_name ?? 'Venue'}</Text>
            <Text selectable>{address}</Text>
            <Button
              title="Open in Maps"
              icon="map"
              onPress={() => Linking.openURL(mapsUrl(address, Platform.OS))}
            />
          </Card>
        ) : null}
        <Markdown source={page.body} />
      </Screen>
    </>
  );
}
