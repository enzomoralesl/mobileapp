import { router } from 'expo-router';

import { api } from '@/api';
import { PagedList } from '@/components/list';
import { Row } from '@/components/ui';
import { usePages } from '@/lib/queries';

export default function FollowedVenuesScreen() {
  const list = usePages(['me-list', 'venues'], (p) => api.me.venues(p));
  return (
    <PagedList
      query={list} render={(v) => <Row icon="business-outline" title={v.name} subtitle={v.city} onPress={() => router.push(`/venue/${v.id}`)} />}
      empty={{ title: 'Você ainda não segue nenhum local', text: 'Siga um local para saber quando sair festa nova nele.', icon: 'business-outline' }}
    />
  );
}
