import { router } from 'expo-router';

import { api } from '@/api';
import { PagedList } from '@/components/list';
import { PartyCard } from '@/components/party-card';
import { space } from '@/components/theme';
import { Button } from '@/components/ui';
import { usePages } from '@/lib/queries';

export default function MyPartiesScreen() {
  const list = usePages(['parties', 'mine'], (p) => api.me.parties(p));
  return (
    <PagedList
      query={list} padded gap={space.md} render={(p) => <PartyCard party={p} />}
      header={<Button icon="add" title="Criar festa" onPress={() => router.push('/party/form')} />}
      empty={{ title: 'Você ainda não criou nenhuma festa', icon: 'ticket-outline' }}
    />
  );
}
