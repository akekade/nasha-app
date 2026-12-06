import { router, Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { EmptyState, ErrorState, Loading } from '@/components/States';
import { AlertCard } from '@/features/alerts/AlertCard';
import { useAcknowledge, useAlerts } from '@/features/alerts/api';
import { useTeamNames } from '@/features/teams/api';
import { useUserId } from '@/providers/AuthProvider';
import { useActive } from '@/providers/CompetitionProvider';
import { spacing } from '@/theme';

export default function AlertsScreen() {
  const userId = useUserId();
  const { competition, isStaff } = useActive();
  const alerts = useAlerts();
  const teamNames = useTeamNames();
  const ack = useAcknowledge();

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: isStaff
            ? () => (
                <View style={styles.headerAction}>
                  <Button
                    title="New"
                    compact
                    icon="add"
                    onPress={() => router.push('/alerts/new')}
                  />
                </View>
              )
            : undefined,
        }}
      />
      {alerts.isPending ? (
        <Loading />
      ) : alerts.error ? (
        <ErrorState error={alerts.error} onRetry={() => alerts.refetch()} />
      ) : alerts.data.length === 0 ? (
        <EmptyState
          icon="alerts"
          title="No alerts yet"
          message="Delays, changes and announcements show up here."
        />
      ) : (
        <Screen onRefresh={() => alerts.refetch()} refreshing={alerts.isRefetching}>
          {alerts.data.map((alert) => (
            <AlertCard
              key={alert.id}
              alert={alert}
              userId={userId}
              timeZone={competition.timezone}
              teamNames={teamNames}
              isStaff={isStaff}
              acknowledging={ack.isPending && ack.variables === alert.id}
              onAcknowledge={() => ack.mutate(alert.id)}
              onPress={
                alert.schedule_item_id
                  ? () =>
                      router.push({
                        pathname: '/schedule/[id]',
                        params: { id: alert.schedule_item_id! },
                      })
                  : undefined
              }
            />
          ))}
        </Screen>
      )}
    </>
  );
}

const styles = StyleSheet.create({ headerAction: { marginRight: spacing.lg } });
