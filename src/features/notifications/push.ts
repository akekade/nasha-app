import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

const TOKEN_KEY = 'nasha.pushToken';

// Show alerts as banners even while the app is open: a delay notice is
// useless if it only appears after someone switches apps.
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

function easProjectId(): string | undefined {
  return Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
}

/** Whether this build can receive push at all (physical device with an EAS project). */
export function pushSupported(): boolean {
  return Platform.OS !== 'web' && Device.isDevice && !!easProjectId();
}

/**
 * Asks for permission (once) and registers this device for the signed-in user.
 * Returns false when push is unavailable or declined; the app works without it.
 */
export async function registerForPush(): Promise<boolean> {
  const projectId = easProjectId();
  if (!pushSupported() || !projectId) return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('alerts', {
      name: 'Alerts',
      importance: AndroidImportance.DEFAULT,
    });
    await Notifications.setNotificationChannelAsync('urgent', {
      name: 'Urgent alerts',
      importance: AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
    });
  }

  const current = await Notifications.getPermissionsAsync();
  const status = current.granted
    ? current.status
    : (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return false;

  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  const { error } = await supabase.rpc('register_push_token', {
    p_token: token,
    p_platform: Platform.OS === 'ios' ? 'ios' : 'android',
  });
  if (error) throw new Error(error.message);
  await AsyncStorage.setItem(TOKEN_KEY, token);
  return true;
}

/** Stops this device receiving the current user's alerts. Call before signing out. */
export async function forgetThisDevice(): Promise<void> {
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  if (!token) return;
  await supabase.from('push_tokens').delete().eq('token', token);
  await AsyncStorage.removeItem(TOKEN_KEY);
}
