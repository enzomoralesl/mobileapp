import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { api, ApiError } from '@/api';
import type { PublicProfile } from '@/api/types';
import { useSession } from '@/auth/session';
import { PostItem, RatingItem } from '@/components/content';
import { useOverlay, type MenuItem } from '@/components/overlay';
import { PartyCard } from '@/components/party-card';
import { FollowButton } from '@/components/people';
import { space } from '@/components/theme';
import { Avatar, Button, Chip, Empty, ErrorView, Icon, IconButton, Loading, Screen, Segments, styles, Txt } from '@/components/ui';
import { useAction, usePages } from '@/lib/queries';
import { plural } from '@/lib/text';
import { goBack } from '@/lib/links';

type Tab = 'parties' | 'posts' | 'ratings';

export default function UserScreen() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const profile = useQuery({ queryKey: ['user', username], queryFn: () => api.users.get(username) });
  if (profile.isLoading) return <Loading />;
  if (!profile.data) {
    const missing = profile.error instanceof ApiError && profile.error.status === 404;
    return <Screen>{missing ? <Empty icon="person-outline" title="Perfil não encontrado" /> : <ErrorView error={profile.error} onRetry={profile.refetch} />}</Screen>;
  }
  return <Profile key={profile.data.id} user={profile.data} refresh={profile.refetch} refreshing={profile.isRefetching} />;
}

function Profile({ user, refresh, refreshing }: { user: PublicProfile; refresh: () => void; refreshing: boolean }) {
  const { me, signedIn } = useSession();
  const overlay = useOverlay();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>(user.organizer ? 'parties' : 'posts');
  const mine = me?.username === user.username;
  const closed = user.privateAccount && !mine && user.followStatus !== 'FOLLOWING' && me?.role !== 'ADMIN';
  const block = useAction(() => api.users.block(user.username), {
    done: `Você bloqueou @${user.username}`,
    onDone: () => {
      goBack();
      void queryClient.invalidateQueries(); // o bloqueio muda perfis, listas, comentários e avisos
    },
  });
  const removeFollower = useAction(() => api.me.removeFollower(user.username), { invalidate: [['user'], ['people']], done: 'Seguidor removido' });

  const options: MenuItem[] = [
    ...(user.followsMe ? [{ title: 'Remover dos meus seguidores', icon: 'person-remove-outline' as const, onPress: () => removeFollower.mutate() }] : []),
    // Só usuários comuns participam de bloqueios; organizador e ADMIN ficam de fora dos dois lados.
    ...(me?.role === 'USER' && !user.organizer ? [{
      title: 'Bloquear', icon: 'ban-outline' as const, danger: true,
      onPress: async () => {
        const ok = await overlay.confirm({
          title: `Bloquear @${user.username}?`, message: 'Vocês deixam de se seguir e de ver o perfil um do outro. A pessoa não é avisada.', action: 'Bloquear', danger: true,
        });
        if (ok !== null) block.mutate();
      },
    }] : []),
  ];
  const people = (list: 'followers' | 'following') => (closed ? undefined : () => router.push(`/user/people?username=${user.username}&list=${list}`));

  return (
    <>
      <Stack.Screen options={{ title: `@${user.username}`, headerRight: signedIn && !mine && options.length > 0 ? () => <IconButton name="ellipsis-horizontal" label="Mais opções" onPress={() => overlay.menu(options)} /> : undefined }} />
      <Screen padded={false} onRefresh={refresh} refreshing={refreshing}>
        <View style={styles.padded}>
          <View style={[styles.inline, { gap: space.lg }]}>
            <Avatar user={user} size={80} />
            <View style={[styles.flex, { gap: 2 }]}>
              <Txt v="title" accessibilityRole="header">{user.name}</Txt>
              <View style={styles.inline}>
                {user.privateAccount && <Icon name="lock-closed" size={14} color="muted" />}
                <Txt v="small" color="muted">{user.city}{user.organizer ? ', organiza festas' : ''}</Txt>
              </View>
            </View>
          </View>
          {user.bio && <Txt>{user.bio}</Txt>}
          <View style={styles.wrap}>
            <Chip title={plural(user.counters.followers, 'seguidor', 'seguidores')} onPress={people('followers')} />
            <Chip title={`${user.counters.following} seguindo`} onPress={people('following')} />
            <Chip title={plural(user.counters.ratings, 'avaliação', 'avaliações')} />
          </View>
          {mine
            ? <Button kind="secondary" title="Editar perfil" onPress={() => router.push('/settings/profile')} />
            : <FollowButton key={user.followStatus} username={user.username} status={user.followStatus ?? 'NONE'} />}
        </View>
        {closed && !user.organizer ? (
          <Empty icon="lock-closed-outline" title="Esta conta é privada" text="Siga para ver os posts e as avaliações." />
        ) : (
          <>
            <Segments value={tab} onChange={setTab} options={[
              ...(user.organizer ? [{ key: 'parties' as const, label: 'Festas' }] : []),
              { key: 'posts', label: 'Posts' }, { key: 'ratings', label: 'Avaliações' },
            ]} />
            <View style={styles.padded}>
              {tab !== 'parties' && closed
                ? <Empty icon="lock-closed-outline" title="Só para seguidores" />
                : tab === 'parties' ? <UserParties username={user.username} /> : tab === 'posts' ? <UserPosts username={user.username} /> : <UserRatings username={user.username} />}
            </View>
          </>
        )}
      </Screen>
    </>
  );
}

function More({ query, count, empty }: {
  query: { isLoading: boolean; isError: boolean; error: unknown; hasNextPage: boolean; isFetchingNextPage: boolean; fetchNextPage: () => unknown; refetch: () => unknown };
  count: number; empty: string;
}) {
  if (query.isLoading) return <Loading />;
  if (query.isError) return <ErrorView error={query.error} onRetry={() => void query.refetch()} />;
  if (!count) return <Txt color="muted">{empty}</Txt>;
  return query.hasNextPage ? <Button kind="secondary" title="Ver mais" loading={query.isFetchingNextPage} onPress={() => void query.fetchNextPage()} /> : null;
}

function UserParties({ username }: { username: string }) {
  const [when, setWhen] = useState<'upcoming' | 'past'>('upcoming');
  const list = usePages(['parties', 'user', username, when], (p) => api.users.parties(username, when, p));
  return (
    <>
      <View style={styles.wrap}>
        <Chip title="Próximas" selected={when === 'upcoming'} onPress={() => setWhen('upcoming')} />
        <Chip title="Passadas" selected={when === 'past'} onPress={() => setWhen('past')} />
      </View>
      {list.items?.map((p) => <PartyCard key={p.id} party={p} />)}
      <More query={list} count={list.items?.length ?? 0} empty={when === 'past' ? 'Nenhuma festa passada.' : 'Nenhuma festa marcada.'} />
    </>
  );
}

function UserPosts({ username }: { username: string }) {
  const list = usePages(['posts', 'user', username], (p) => api.users.posts(username, p));
  return (
    <>
      {list.items?.map((p) => <PostItem key={p.id} post={p} showParty />)}
      <More query={list} count={list.items?.length ?? 0} empty="Nenhum post ainda." />
    </>
  );
}

function UserRatings({ username }: { username: string }) {
  const list = usePages(['ratings', 'user', username], (p) => api.users.ratings(username, p));
  return (
    <>
      {list.items?.map((r) => <RatingItem key={r.id} rating={r} showParty />)}
      <More query={list} count={list.items?.length ?? 0} empty="Nenhuma avaliação ainda." />
    </>
  );
}
