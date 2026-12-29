import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { api } from '@/api';
import type { PartySummary } from '@/api/types';
import { useOverlay } from '@/components/overlay';
import { PartyCard } from '@/components/party-card';
import { space } from '@/components/theme';
import { Button, Chip, Empty, ErrorView, Loading, Screen, styles, Txt } from '@/components/ui';
import { useCity } from '@/lib/city';

export default function HomeScreen() {
  const { city, ready, setCity } = useCity();
  const overlay = useOverlay();
  const home = useQuery({
    queryKey: ['parties', 'home', city],
    enabled: ready,
    queryFn: async () => {
      const page = { size: 10 };
      const [today, weekend, trending, next] = await Promise.all([
        api.parties.today({ city }, page), api.parties.weekend({ city }, page),
        api.parties.trending({ city }, page), api.parties.search({ city, sort: 'date' }, page),
      ]);
      return { today: today.content, weekend: weekend.content, trending: trending.content, next: next.content };
    },
  });

  const changeCity = async () => {
    const value = await overlay.confirm({
      title: 'Em qual cidade?', action: 'Ver festas', input: { label: 'Cidade', initial: city, required: true, max: 100 },
    });
    if (value) setCity(value);
  };

  return (
    <Screen top padded={false} onRefresh={home.refetch} refreshing={home.isRefetching}>
      <View style={local.head}>
        <Txt v="display" accessibilityRole="header">FESTAS EM {city.toUpperCase()}</Txt>
        <View style={styles.wrap}>
          <Chip icon="search" title="Buscar" onPress={() => router.push('/search')} />
          <Chip icon="map-outline" title="Mapa" onPress={() => router.push('/map')} />
          <Chip icon="location-outline" title="Trocar cidade" onPress={changeCity} />
        </View>
      </View>
      {home.isError ? (
        <ErrorView error={home.error} onRetry={home.refetch} />
      ) : !home.data ? (
        <Loading />
      ) : home.data.next.length === 0 ? (
        <Empty
          title={`Nenhuma festa em ${city} por enquanto`} text="Procure em outra cidade ou veja o que está rolando em todo lugar."
          action={{ title: 'Ver todas as festas', onPress: () => router.push('/search?all=1') }}
        />
      ) : (
        <>
          <Strip title="Hoje" parties={home.data.today} />
          <Strip title="Fim de semana" parties={home.data.weekend} />
          <Strip title="Em alta" parties={home.data.trending} />
          <View style={local.next}>
            <Txt v="title">Próximas</Txt>
            {home.data.next.map((p) => <PartyCard key={p.id} party={p} />)}
            {home.data.next.length === 10 && <Button kind="secondary" title="Ver todas" onPress={() => router.push('/search')} />}
          </View>
        </>
      )}
    </Screen>
  );
}

function Strip({ title, parties }: { title: string; parties: PartySummary[] }) {
  if (parties.length === 0) return null;
  return (
    <View style={{ gap: space.md, marginBottom: space.xl }}>
      <Txt v="title" style={{ paddingHorizontal: space.lg }}>{title}</Txt>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.md, paddingHorizontal: space.lg }}>
        {parties.map((p) => <PartyCard key={p.id} party={p} wide />)}
      </ScrollView>
    </View>
  );
}

const local = StyleSheet.create({
  head: { padding: space.lg, paddingBottom: space.xl, gap: space.md },
  next: { paddingHorizontal: space.lg, gap: space.md },
});
