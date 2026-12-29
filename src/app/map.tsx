import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api } from '@/api';
import type { PartySummary } from '@/api/types';
import { useOverlay } from '@/components/overlay';
import { mapAvailable, PartyMap, type Box } from '@/components/party-map';
import { PartyCard } from '@/components/party-card';
import { space } from '@/components/theme';
import { Empty, Loading, Notice, Screen, styles } from '@/components/ui';
import { currentPoint, type Point } from '@/lib/location';
import { useCity } from '@/lib/city';

const SAO_PAULO: Point = { latitude: -23.5505, longitude: -46.6333 };

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const overlay = useOverlay();
  const { city, ready } = useCity();
  const [box, setBox] = useState<Box | null>(null);
  const [selected, setSelected] = useState<PartySummary | null>(null);

  // Começa onde a pessoa está; sem permissão, na primeira festa da cidade escolhida.
  const center = useQuery({
    queryKey: ['map-center', city], enabled: mapAvailable && ready, staleTime: Infinity,
    queryFn: async (): Promise<Point> => {
      const here = await currentPoint();
      if (here) return here;
      const [first] = (await api.parties.search({ city }, { size: 1 })).content;
      return first ? { latitude: first.latitude, longitude: first.longitude } : SAO_PAULO;
    },
  });
  const parties = useQuery({
    queryKey: ['parties', 'map', box], enabled: box !== null, placeholderData: keepPreviousData,
    queryFn: () => api.parties.search({ ...box!, sort: 'popularity' }, { size: 100 }),
  });

  const searchNear = async () => {
    const here = await currentPoint();
    if (here) router.replace(`/search?lat=${here.latitude}&lng=${here.longitude}`);
    else overlay.toast('Permita o acesso à localização nos ajustes do celular para ver festas perto de você.');
  };

  if (!mapAvailable) {
    return (
      <Screen>
        <Empty icon="map-outline" title="O mapa não está disponível nesta versão" text="Você ainda pode buscar festas perto de você na lista."
          action={{ title: 'Buscar perto de mim', onPress: searchNear }} />
      </Screen>
    );
  }
  if (!center.data && !center.isError) return <Loading />;
  return (
    <View style={styles.flex}>
      <PartyMap center={center.data ?? SAO_PAULO} parties={parties.data?.content ?? []} onMove={setBox} onSelect={setSelected} />
      <View pointerEvents="box-none" style={[local.bottom, { paddingBottom: insets.bottom + space.md }]}>
        {parties.isError && <Notice kind="bad" action={{ title: 'Tentar de novo', onPress: () => void parties.refetch() }}>Não deu para carregar as festas daqui.</Notice>}
        {parties.data?.totalElements === 0 && !selected && <Notice>Nenhuma festa nesta área. Mova o mapa para procurar em outro lugar.</Notice>}
        {selected && <PartyCard party={selected} />}
      </View>
    </View>
  );
}

const local = StyleSheet.create({ bottom: { position: 'absolute', left: space.md, right: space.md, bottom: 0 } });
