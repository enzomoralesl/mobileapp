import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { api } from '@/api';
import { PagedList } from '@/components/list';
import { PersonRow } from '@/components/people';
import { space } from '@/components/theme';
import { Txt } from '@/components/ui';
import { usePages } from '@/lib/queries';

export default function AttendeesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const list = usePages(['people', 'attendees', id], (p) => api.parties.attendees(id, 'GOING', p));
  return (
    <PagedList
      query={list} render={(u) => <PersonRow user={u} />}
      header={<View style={{ padding: space.lg }}><Txt v="small" color="muted">Cada pessoa escolhe quem pode vê-la aqui, então a lista pode ser menor que o total.</Txt></View>}
      empty={{ title: 'Ninguém visível para você', text: 'Quem vai pode ter deixado a presença só para seguidores.', icon: 'people-outline' }}
    />
  );
}
