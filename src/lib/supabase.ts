import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import type { Database } from './database.types';
import { env } from './env';

export const supabase = createClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// On native, refresh tokens only while the app is in the foreground; the
// browser handles this itself on web.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}

type Result = { data: unknown; error: { message: string } | null };

/** Unwraps a Supabase response, throwing its error so TanStack Query can surface it. */
export function unwrap<R extends Result>(result: R): NonNullable<R['data']> {
  if (result.error) throw new Error(result.error.message);
  if (result.data === null || result.data === undefined) throw new Error('Not found');
  return result.data as NonNullable<R['data']>;
}

/** Like unwrap, but a missing row is a valid result. */
export function unwrapMaybe<R extends Result>(result: R): R['data'] | null {
  if (result.error) throw new Error(result.error.message);
  return result.data ?? null;
}
