import { Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { api } from '@/api';
import type { AttendanceStatus } from '@/api/types';
import { PagedList } from '@/components/list';
import { PersonRow } from '@/components/people';
import { space } from '@/components/theme';
import { Txt } from '@/components/ui';
import { usePages } from '@/lib/queries';

export default function AttendeesScreen() {
  const { id, status = 'GOING' } = useLocalSearchParams<{ id: string; status?: AttendanceStatus }>();
  const over = status === 'ATTENDED';
  const list = usePages(['people', 'attendees', id, status], (p) => api.parties.attendees(id, status, p));
  return (
    <>
      <Stack.Screen options={{ title: over ? 'Quem foi' : 'Quem vai' }} />
      <PagedList
        query={list} render={(u) => <PersonRow user={u} />}
        header={<View style={{ padding: space.lg }}><Txt v="small" color="muted">Cada pessoa escolhe quem pode vê-la aqui, então a lista pode ser menor que o total.</Txt></View>}
        empty={{ title: 'Ninguém visível para você', text: over ? 'Ninguém marcou "Fui", ou quem marcou deixou a presença só para seguidores.' : 'Quem vai pode ter deixado a presença só para seguidores.', icon: 'people-outline' }}
      />
    </>
  );
}
