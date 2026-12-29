import { api } from '@/api';
import { PagedList } from '@/components/list';
import { Avatar, Button, Row } from '@/components/ui';
import { useAction, usePages } from '@/lib/queries';

export default function BlocksScreen() {
  const list = usePages(['me-list', 'blocks'], (p) => api.me.blocks(p));
  const unblock = useAction((username: string) => api.users.unblock(username), { invalidate: [[]], done: 'Pessoa desbloqueada' });
  return (
    <PagedList
      query={list}
      render={(u) => (
        // Sem link: entre duas pessoas com bloqueio, o perfil não abre.
        <Row title={u.name} subtitle={`@${u.username}`} left={<Avatar user={u} />} right={<Button small kind="secondary" title="Desbloquear" loading={unblock.isPending && unblock.variables === u.username} onPress={() => unblock.mutate(u.username)} />} />
      )}
      empty={{ title: 'Você não bloqueou ninguém', icon: 'ban-outline' }}
    />
  );
}
