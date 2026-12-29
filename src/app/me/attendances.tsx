import { useState } from 'react';
import { View } from 'react-native';

import { api } from '@/api';
import type { AttendanceStatus } from '@/api/types';
import { PagedList } from '@/components/list';
import { PartyCard } from '@/components/party-card';
import { space } from '@/components/theme';
import { Chip, styles } from '@/components/ui';
import { usePages } from '@/lib/queries';

export default function AttendancesScreen() {
  const [status, setStatus] = useState<AttendanceStatus>('GOING');
  const list = usePages(['me-list', 'attendances', status], (p) => api.me.attendances(status, p));
  return (
    <PagedList
      query={list} padded gap={space.md} render={(a) => <PartyCard party={a.party} />}
      header={
        <View style={styles.wrap}>
          <Chip title="Vou" selected={status === 'GOING'} onPress={() => setStatus('GOING')} />
          <Chip title="Fui" selected={status === 'ATTENDED'} onPress={() => setStatus('ATTENDED')} />
        </View>
      }
      empty={{ title: status === 'GOING' ? 'Nenhuma festa na agenda' : 'Nenhuma festa marcada como "Fui"', icon: 'calendar-outline' }}
    />
  );
}
