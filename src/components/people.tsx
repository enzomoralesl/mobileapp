import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState, type ReactElement } from 'react';

import { api } from '@/api';
import type { FollowStatus, UserSummary } from '@/api/types';
import { useSession } from '@/auth/session';
import { useAction } from '@/lib/queries';

import { Avatar, Button, Icon, Row } from './ui';

export function FollowButton({ username, status, small }: { username: string; status: FollowStatus; small?: boolean }) {
  const { requireLogin } = useSession();
  const queryClient = useQueryClient();
  // A resposta do toque vale até a lista trazer um estado novo; senão uma mudança feita em outra tela ficaria de fora.
  const [answer, setAnswer] = useState<FollowStatus | null>(null);
  const [seen, setSeen] = useState(status);
  if (seen !== status) {
    setSeen(status);
    setAnswer(null);
  }
  const change = useAction(
    async (follow: boolean) => (follow ? (await api.users.follow(username)).status : (await api.users.unfollow(username), 'NONE' as const)),
    {
      onDone: (result) => {
        setAnswer(result);
        ['user', 'people', 'feed'].forEach((key) => void queryClient.invalidateQueries({ queryKey: [key] }));
      },
    },
  );
  const current = answer ?? status;
  const title = { NONE: 'Seguir', REQUESTED: 'Pedido enviado', FOLLOWING: 'Seguindo' }[current];
  return (
    <Button
      small={small} title={title} kind={current === 'NONE' ? 'primary' : 'secondary'} loading={change.isPending}
      onPress={() => requireLogin(() => change.mutate(current === 'NONE'))}
    />
  );
}

/** Linha de pessoa. Onde a API não informa a relação (`followStatus` nulo), o botão não aparece. */
export function PersonRow({ user, right }: { user: UserSummary; right?: ReactElement }) {
  const { me } = useSession();
  const status = me?.username === user.username ? null : user.followStatus;
  return (
    <Row
      title={user.name} subtitle={`@${user.username}`} left={<Avatar user={user} />}
      onPress={() => router.push(`/user/${user.username}`)}
      right={right ?? (status
        ? <FollowButton small username={user.username} status={status} />
        : user.privateAccount ? <Icon name="lock-closed" size={16} color="muted" /> : undefined)}
    />
  );
}
