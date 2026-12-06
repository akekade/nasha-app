import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { useCompetitions } from '@/providers/CompetitionProvider';

import { alertDataFrom } from './data';
import { registerForPush } from './push';

/** Registers for push once signed in, and opens the right competition's alerts when a notification is tapped. */
export function usePushNotifications() {
  const { setActiveId } = useCompetitions();

  useEffect(() => {
    registerForPush().catch((e: unknown) => console.warn('Push registration failed', e));
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const open = (response: Notifications.NotificationResponse | null) => {
      const data = alertDataFrom(response?.notification.request.content.data);
      if (!data) return;
      setActiveId(data.competitionId);
      router.push('/alerts');
    };
    // A tap that launched the app from a killed state.
    void Notifications.getLastNotificationResponseAsync().then(open);
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [setActiveId]);
}
