import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api } from '@/api';
import type { AppNotification } from '@/api/types';
import { useSession } from '@/auth/session';
import { PagedList } from '@/components/list';
import { space, useTheme } from '@/components/theme';
import { Avatar, Button, Empty, Icon, Row, Screen, styles, Txt } from '@/components/ui';
import { agoText } from '@/lib/dates';
import { useRefreshOnFocus } from '@/lib/focus';
import { notificationHref } from '@/lib/links';
import { useAction, usePages } from '@/lib/queries';
import { notificationText } from '@/lib/text';

export default function NotificationsScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { signedIn } = useSession();
  const queryClient = useQueryClient();
  const list = usePages(['notifications', 'list'], (p) => api.notifications.list(p), signedIn);
  useRefreshOnFocus('notifications');
  const readAll = useAction(api.notifications.readAll, { invalidate: [['notifications']] });

  const open = (n: AppNotification) => {
    if (!n.read) {
      api.notifications.read(n.id)
        .then(() => queryClient.invalidateQueries({ queryKey: ['notifications'] }))
        .catch(() => undefined); // continua como não lida; a tela abre do mesmo jeito
    }
    const href = notificationHref(n);
    if (href) router.push(href);
  };

  const header = (
    <View style={[styles.between, { padding: space.lg }]}>
      <Txt v="display" accessibilityRole="header">AVISOS</Txt>
      {list.items?.some((n) => !n.read) && (
        <Button small kind="secondary" title="Marcar como lidos" loading={readAll.isPending} onPress={() => readAll.mutate()} />
      )}
    </View>
  );
  if (!signedIn) {
    return (
      <Screen top>
        <Txt v="display">AVISOS</Txt>
        <Empty icon="notifications-outline" title="Entre para receber avisos" text="Mudanças nas festas em que você vai, respostas e novos seguidores."
          action={{ title: 'Entrar', onPress: () => router.push('/login') }} />
      </Screen>
    );
  }
  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: t.bg }}>
      <PagedList
        query={list} header={header}
        empty={{ title: 'Nenhum aviso ainda', text: 'Marque "Vou" numa festa e avisamos se algo mudar.', icon: 'notifications-outline' }}
        render={(n) => (
          <Row
            title={notificationText(n)} subtitle={agoText(n.createdAt)}
            left={n.actor ? <Avatar user={n.actor} /> : <View style={[styles.center, { width: 40 }]}><Icon name="ticket-outline" /></View>}
            right={n.read ? <View /> : <View accessibilityLabel="Não lido" style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: t.love }} />}
            onPress={() => open(n)}
          />
        )}
      />
    </View>
  );
}
