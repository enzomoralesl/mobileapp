import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import type { ReactElement } from 'react';

import { api } from '@/api';
import type { FollowStatus, UserSummary } from '@/api/types';
import { useSession } from '@/auth/session';
import { useAction } from '@/lib/queries';

import { Avatar, Button, Icon, Row } from './ui';

export function FollowButton({ username, status, small }: { username: string; status: FollowStatus; small?: boolean }) {
  const { requireLogin } = useSession();
  const queryClient = useQueryClient();
  const change = useAction(
    async (follow: boolean) => (follow ? (await api.users.follow(username)).status : (await api.users.unfollow(username), 'NONE' as const)),
    { onDone: () => ['user', 'people', 'feed'].forEach((key) => void queryClient.invalidateQueries({ queryKey: [key] })) },
  );
  const current = change.data ?? status;
  const title = { NONE: 'Seguir', REQUESTED: 'Pedido enviado', FOLLOWING: 'Seguindo' }[current];
  return (
    <Button
      small={small} title={title} kind={current === 'NONE' ? 'primary' : 'secondary'} loading={change.isPending}
      onPress={() => requireLogin(() => change.mutate(current === 'NONE'))}
    />
  );
}

/** Linha de pessoa. A busca não diz se eu já sigo (`followedByMe` nulo); nesse caso o botão não aparece. */
export function PersonRow({ user, right }: { user: UserSummary; right?: ReactElement }) {
  const { me } = useSession();
  const canFollow = user.followedByMe !== null && me?.username !== user.username;
  return (
    <Row
      title={user.name} subtitle={`@${user.username}`} left={<Avatar user={user} />}
      onPress={() => router.push(`/user/${user.username}`)}
      right={right ?? (canFollow
        ? <FollowButton small username={user.username} status={user.followedByMe ? 'FOLLOWING' : 'NONE'} />
        : user.privateAccount ? <Icon name="lock-closed" size={16} color="muted" /> : undefined)}
    />
  );
}
