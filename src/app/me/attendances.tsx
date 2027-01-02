import { useState } from 'react';
import { View } from 'react-native';

import { api } from '@/api';
import { PagedList } from '@/components/list';
import { PartyCard } from '@/components/party-card';
import { space } from '@/components/theme';
import { Chip, styles } from '@/components/ui';
import { usePages } from '@/lib/queries';

const TABS = {
  going: { title: 'Vou', status: 'GOING', when: 'upcoming', empty: 'Nenhuma festa na agenda', text: undefined },
  over: {
    title: 'Já passaram', status: 'GOING', when: 'past', empty: 'Nada por aqui',
    text: 'Festas em que você marcou "Vou" e que já terminaram aparecem aqui até você dizer se foi.',
  },
  attended: { title: 'Fui', status: 'ATTENDED', when: 'all', empty: 'Nenhuma festa marcada como "Fui"', text: undefined },
} as const;
type Tab = keyof typeof TABS;

export default function AttendancesScreen() {
  const [tab, setTab] = useState<Tab>('going');
  const { status, when, empty, text } = TABS[tab];
  const list = usePages(['me-list', 'attendances', tab], (p) => api.me.attendances(status, when, p));
  return (
    <PagedList
      query={list} padded gap={space.md} render={(a) => <PartyCard party={a.party} />}
      header={
        <View style={styles.wrap}>
          {(Object.keys(TABS) as Tab[]).map((key) => <Chip key={key} title={TABS[key].title} selected={tab === key} onPress={() => setTab(key)} />)}
        </View>
      }
      empty={{ title: empty, text, icon: 'calendar-outline' }}
    />
  );
}
