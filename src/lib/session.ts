import { forgetThisDevice } from '@/features/notifications/push';

import { supabase } from './supabase';

/** Signs out, first detaching this device from push so it stops receiving the user's alerts. */
export async function signOut(): Promise<void> {
  await forgetThisDevice().catch((e: unknown) => console.warn('Could not remove push token', e));
  await supabase.auth.signOut();
}
