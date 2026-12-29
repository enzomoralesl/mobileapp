import { useState } from 'react';
import { View } from 'react-native';

import { api } from '@/api';
import { PagedList } from '@/components/list';
import { PartyCard } from '@/components/party-card';
import { space } from '@/components/theme';
import { Chip, styles, Txt } from '@/components/ui';
import { usePages } from '@/lib/queries';

export default function FavoritesScreen() {
  const [when, setWhen] = useState<'upcoming' | 'past'>('upcoming');
  const list = usePages(['me-list', 'favorites', when], (p) => api.me.favorites(when, p));
  return (
    <PagedList
      query={list} padded gap={space.md} render={(p) => <PartyCard party={p} />}
      header={
        <View style={{ gap: space.md }}>
          <Txt v="small" color="muted">Só você vê esta lista. Avisamos se alguma festa mudar.</Txt>
          <View style={styles.wrap}>
            <Chip title="Próximas" selected={when === 'upcoming'} onPress={() => setWhen('upcoming')} />
            <Chip title="Passadas" selected={when === 'past'} onPress={() => setWhen('past')} />
          </View>
        </View>
      }
      empty={{ title: 'Nenhuma favorita aqui', text: 'Toque no marcador de uma festa para guardar.', icon: 'bookmark-outline' }}
    />
  );
}
