import { useQuery } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Loading } from '@/components/States';
import { profileQuery } from '@/features/profile/api';
import { AuthProvider, useAuth } from '@/providers/AuthProvider';
import { CompetitionProvider, useCompetitions } from '@/providers/CompetitionProvider';
import { QueryProvider } from '@/providers/QueryProvider';
import { palette, useScheme } from '@/theme';

export { ErrorBoundary } from 'expo-router';

export default function RootLayout() {
  const scheme = useScheme();
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const colors = palette[scheme];

  return (
    <SafeAreaProvider>
      <ThemeProvider
        value={{
          ...base,
          colors: {
            ...base.colors,
            primary: colors.primary,
            background: colors.background,
            card: colors.surface,
            text: colors.text,
            border: colors.border,
          },
        }}>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <QueryProvider>
          <AuthProvider>
            <CompetitionProvider>
              <RootNavigator />
            </CompetitionProvider>
          </AuthProvider>
        </QueryProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function RootNavigator() {
  const { session, initializing } = useAuth();
  const { memberships, loading } = useCompetitions();
  const userId = session?.user.id;
  const profile = useQuery({ ...profileQuery(userId ?? ''), enabled: !!userId });

  if (initializing || loading || (!!userId && profile.isPending)) return <Loading />;

  const signedIn = !!session;
  const hasCompetition = memberships.length > 0;
  // People invited by email are already in a competition on first sign-in, but
  // still need to say who they are before teammates and the board see them.
  const needsName = signedIn && !profile.data?.full_name.trim();
  const ready = signedIn && hasCompetition && !needsName;

  // Every guard names where to go when it fails, so a fresh sign-in always lands
  // on Welcome (name, then a competition) or Home, never on an arbitrary route.
  const home = ready ? '/' : signedIn ? '/welcome' : '/sign-in';

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!signedIn} redirectTo={home}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && !ready} redirectTo={home}>
        <Stack.Screen name="welcome" />
      </Stack.Protected>
      <Stack.Protected guard={ready} redirectTo={home}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn} redirectTo={home}>
        <Stack.Screen
          name="join"
          options={{ presentation: 'modal', headerShown: true, title: 'Join a competition' }}
        />
        <Stack.Screen
          name="create-competition"
          options={{ presentation: 'modal', headerShown: true, title: 'New competition' }}
        />
      </Stack.Protected>
    </Stack>
  );
}
