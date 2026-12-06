import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { useAlerts } from '@/features/alerts/api';
import { useUserId } from '@/providers/AuthProvider';
import { useActive } from '@/providers/CompetitionProvider';
import { useColors } from '@/theme';

function tabIcon(name: IconName) {
  const TabIcon = ({ color }: { color: ColorValue }) => <Icon name={name} size={24} tint={color} />;
  return TabIcon;
}

/** Urgent alerts the viewer has not acknowledged yet. */
function useUnreadUrgent(): number {
  const userId = useUserId();
  const { isStaff } = useActive();
  const { data } = useAlerts();
  if (isStaff || !data) return 0;
  return data.filter(
    (a) => a.severity === 'urgent' && !a.alert_acks.some((x) => x.user_id === userId),
  ).length;
}

export default function TabsLayout() {
  const colors = useColors();
  const { competition } = useActive();
  const unread = useUnreadUrgent();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        headerStyle: { backgroundColor: colors.background },
        headerShadowVisible: false,
        headerTitleStyle: { color: colors.text, fontWeight: '700' },
      }}>
      <Tabs.Screen
        name="index"
        // Home shows the competition card itself, so a header would repeat the name.
        options={{
          title: competition.name,
          tabBarLabel: 'Home',
          headerShown: false,
          tabBarIcon: tabIcon('home'),
        }}
      />
      <Tabs.Screen
        name="schedule"
        options={{ title: 'Schedule', tabBarIcon: tabIcon('schedule') }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: 'Alerts',
          tabBarIcon: tabIcon('alerts'),
          tabBarBadge: unread > 0 ? unread : undefined,
          // Otherwise screen readers announce the badge first ("1 Alerts").
          tabBarAccessibilityLabel: unread > 0 ? `Alerts, ${unread} unread urgent` : 'Alerts',
          tabBarBadgeStyle: { backgroundColor: colors.urgent, color: '#FFFFFF' },
        }}
      />
      <Tabs.Screen name="info" options={{ title: 'Info', tabBarIcon: tabIcon('info') }} />
      <Tabs.Screen name="team" options={{ title: 'Team', tabBarIcon: tabIcon('team') }} />
    </Tabs>
  );
}
