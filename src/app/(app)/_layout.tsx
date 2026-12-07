import { Stack } from 'expo-router';

import { usePushNotifications } from '@/features/notifications/usePushNotifications';
import { useLiveUpdates } from '@/features/realtime/useLiveUpdates';
import { useActive } from '@/providers/CompetitionProvider';
import { useColors } from '@/theme';

export default function AppLayout() {
  const { competition } = useActive();
  const colors = useColors();
  useLiveUpdates(competition.id);
  usePushNotifications();

  return (
    <Stack
      screenOptions={{
        headerBackButtonDisplayMode: 'minimal',
        // Match the tab headers: flat, on the page background, bold title.
        headerStyle: { backgroundColor: colors.background },
        headerShadowVisible: false,
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.text, fontWeight: '700' },
      }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="schedule/[id]" options={{ title: 'Schedule item' }} />
      <Stack.Screen
        name="schedule/edit"
        options={{ presentation: 'modal', title: 'Schedule item' }}
      />
      <Stack.Screen name="alerts/new" options={{ presentation: 'modal', title: 'New alert' }} />
      <Stack.Screen name="info/[id]" options={{ title: '' }} />
      <Stack.Screen name="info/edit" options={{ presentation: 'modal', title: 'Info page' }} />
      <Stack.Screen name="manage" options={{ title: 'Manage competition' }} />
      <Stack.Screen name="invite" options={{ title: 'Invite by email' }} />
      <Stack.Screen name="profile" options={{ title: 'Your profile' }} />
      <Stack.Screen
        name="competitions"
        options={{ presentation: 'modal', title: 'Your competitions' }}
      />
    </Stack>
  );
}
