import { router } from 'expo-router';
import { View } from 'react-native';

import { api } from '@/api';
import { PagedList } from '@/components/list';
import { Avatar, Button, Row, styles } from '@/components/ui';
import { useAction, usePages } from '@/lib/queries';

export default function FollowRequestsScreen() {
  const list = usePages(['me-list', 'follow-requests'], (p) => api.me.followRequests(p));
  const decide = useAction(
    ({ username, accept }: { username: string; accept: boolean }) => (accept ? api.me.acceptFollow(username) : api.me.rejectFollow(username)),
    { invalidate: [['me-list', 'follow-requests'], ['people'], ['user']] },
  );
  return (
    <PagedList
      query={list}
      render={(u) => (
        <Row
          title={u.name} subtitle={`@${u.username}`} left={<Avatar user={u} />} onPress={() => router.push(`/user/${u.username}`)}
          right={
            <View style={styles.inline}>
              <Button small title="Aceitar" disabled={decide.isPending} onPress={() => decide.mutate({ username: u.username, accept: true })} />
              <Button small kind="secondary" title="Recusar" disabled={decide.isPending} onPress={() => decide.mutate({ username: u.username, accept: false })} />
            </View>
          }
        />
      )}
      empty={{ title: 'Nenhum pedido', text: 'Com a conta privada, quem quiser seguir você aparece aqui.', icon: 'person-add-outline' }}
    />
  );
}
