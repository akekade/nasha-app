import { Stack } from 'expo-router';

import { useLiveUpdates } from '@/features/realtime/useLiveUpdates';
import { useActive } from '@/providers/CompetitionProvider';

export default function AppLayout() {
  const { competition } = useActive();
  useLiveUpdates(competition.id);

  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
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
      <Stack.Screen name="profile" options={{ title: 'Your profile' }} />
      <Stack.Screen
        name="competitions"
        options={{ presentation: 'modal', title: 'Your competitions' }}
      />
    </Stack>
  );
}
