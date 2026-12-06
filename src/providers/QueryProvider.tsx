import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';

// Refetch when the app returns to the foreground: backstage, people switch
// between Discord and this app constantly.
function useAppFocus() {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = AppState.addEventListener('change', (state) =>
      focusManager.setFocused(state === 'active'),
    );
    return () => sub.remove();
  }, []);
}

export function QueryProvider({ children }: { children: ReactNode }) {
  useAppFocus();
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          // offlineFirst: show cached data on flaky venue wifi instead of blocking.
          queries: { staleTime: 30_000, retry: 2, networkMode: 'offlineFirst' },
        },
      }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
