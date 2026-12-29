import { useQuery } from '@tanstack/react-query';
import { Tabs } from 'expo-router';

import { api } from '@/api';
import { useSession } from '@/auth/session';
import { useTheme } from '@/components/theme';
import { Icon, type IconName } from '@/components/ui';

export default function TabsLayout() {
  const t = useTheme();
  const { signedIn } = useSession();
  const unread = useQuery({
    queryKey: ['notifications', 'unread'], queryFn: api.notifications.unread, enabled: signedIn, refetchInterval: 60_000,
  });
  const count = signedIn ? (unread.data?.unread ?? 0) : 0;
  const icon = (on: IconName, off: IconName) => {
    const TabIcon = ({ focused }: { focused: boolean }) => <Icon name={focused ? on : off} color={focused ? 'ink' : 'muted'} size={24} />;
    return TabIcon;
  };
  return (
    <Tabs
      screenOptions={{
        headerShown: false, tabBarActiveTintColor: t.ink, tabBarInactiveTintColor: t.muted,
        tabBarStyle: { backgroundColor: t.surface, borderTopColor: t.line },
        tabBarBadgeStyle: { backgroundColor: t.brand, color: t.onBrand },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Festas', tabBarIcon: icon('ticket', 'ticket-outline') }} />
      <Tabs.Screen name="feed" options={{ title: 'Feed', tabBarIcon: icon('people', 'people-outline') }} />
      <Tabs.Screen name="notifications" options={{
        title: 'Avisos', tabBarIcon: icon('notifications', 'notifications-outline'),
        tabBarBadge: count > 0 ? (count > 99 ? '99+' : count) : undefined,
      }} />
      <Tabs.Screen name="profile" options={{ title: 'Perfil', tabBarIcon: icon('person', 'person-outline') }} />
    </Tabs>
  );
}
