import { useInfiniteQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { api } from '@/api';
import type { Activity } from '@/api/types';
import { useSession } from '@/auth/session';
import { PartyCard } from '@/components/party-card';
import { space } from '@/components/theme';
import { Avatar, Button, Empty, ErrorView, Loading, Screen, styles, Txt } from '@/components/ui';
import { agoText } from '@/lib/dates';
import { useRefreshOnFocus } from '@/lib/focus';
import { ACTIVITY_TEXT } from '@/lib/text';

export default function FeedScreen() {
  const { signedIn } = useSession();
  const feed = useInfiniteQuery({
    queryKey: ['feed'], enabled: signedIn,
    queryFn: ({ pageParam }) => api.feed(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => (last.hasNext ? (last.nextCursor ?? undefined) : undefined),
  });
  useRefreshOnFocus('feed');
  const items = feed.data?.pages.flatMap((p) => p.content) ?? [];
  const suggestions = feed.data?.pages[0]?.suggestions ?? [];

  return (
    <Screen top onRefresh={signedIn ? feed.refetch : undefined} refreshing={feed.isRefetching && !feed.isFetchingNextPage}>
      <View style={styles.between}>
        <Txt v="display" accessibilityRole="header">FEED</Txt>
        {signedIn && <Button small kind="secondary" icon="person-add-outline" title="Achar pessoas" onPress={() => router.push('/user/people')} />}
      </View>
      {!signedIn ? (
        <Empty
          icon="people-outline" title="Veja aonde seus amigos vão" text="Entre para seguir pessoas e acompanhar as festas delas."
          action={{ title: 'Entrar', onPress: () => router.push('/login') }}
        />
      ) : feed.isError ? (
        <ErrorView error={feed.error} onRetry={feed.refetch} />
      ) : feed.isLoading ? (
        <Loading />
      ) : items.length === 0 ? (
        <>
          <Empty
            icon="people-outline" title="Seu feed está vazio" text="Siga pessoas para ver o que elas curtem, comentam e aonde vão."
            action={{ title: 'Achar pessoas', onPress: () => router.push('/user/people') }}
          />
          {suggestions.length > 0 && <Txt v="title">Em alta agora</Txt>}
          {suggestions.map((p) => <PartyCard key={p.id} party={p} />)}
        </>
      ) : (
        items.map((a) => <FeedItem key={`${a.type}${a.actor.id}${a.party.id}${a.createdAt}`} activity={a} />)
      )}
      {feed.hasNextPage && (
        <Button kind="secondary" title="Ver mais" loading={feed.isFetchingNextPage} onPress={() => void feed.fetchNextPage()} />
      )}
    </Screen>
  );
}

function FeedItem({ activity: a }: { activity: Activity }) {
  return (
    <View style={{ gap: space.sm }}>
      <Pressable accessibilityRole="link" onPress={() => router.push(`/user/${a.actor.username}`)} style={styles.inline}>
        <Avatar user={a.actor} size={32} />
        <Txt v="small" style={styles.flex}>
          <Txt v="label">{a.actor.name}</Txt> {ACTIVITY_TEXT[a.type]} <Txt v="small" color="muted">{agoText(a.createdAt)}</Txt>
        </Txt>
      </Pressable>
      <PartyCard party={a.party} />
    </View>
  );
}
