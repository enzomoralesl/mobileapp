import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { api } from '@/api';
import type { AgeRating, PartyFilters, PartySort } from '@/api/types';
import { PagedList } from '@/components/list';
import { useOverlay } from '@/components/overlay';
import { PartyCard } from '@/components/party-card';
import { space } from '@/components/theme';
import { Button, Chip, Choice, Field, styles, Txt } from '@/components/ui';
import { useCity } from '@/lib/city';
import { currentPoint, type Point } from '@/lib/location';
import { usePages } from '@/lib/queries';
import { AGE_LABEL, parseMoney, plural } from '@/lib/text';

type Period = 'any' | 'today' | 'weekend';

export default function SearchScreen() {
  const params = useLocalSearchParams<{ lat?: string; lng?: string; all?: string }>();
  const { city: homeCity, ready } = useCity();
  const overlay = useOverlay();
  const [typed, setTyped] = useState('');
  const [q, setQ] = useState('');
  const [everywhere, setEverywhere] = useState(params.all === '1');
  const [near, setNear] = useState<Point | null>(params.lat && params.lng ? { latitude: Number(params.lat), longitude: Number(params.lng) } : null);
  const [locating, setLocating] = useState(false);
  const [period, setPeriod] = useState<Period>('any');
  const [genres, setGenres] = useState<string[]>([]);
  const [free, setFree] = useState(false);
  const [price, setPrice] = useState('');
  const [age, setAge] = useState<AgeRating>();
  const [sort, setSort] = useState<PartySort>(params.lat ? 'distance' : 'date');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setQ(typed.trim()), 350);
    return () => clearTimeout(timer);
  }, [typed]);

  const locate = async () => {
    setLocating(true);
    const point = await currentPoint();
    setLocating(false);
    if (!point) return overlay.toast('Permita o acesso à localização nos ajustes do celular para ver festas perto de você.');
    setNear(point);
    setEverywhere(false);
    setSort('distance');
  };
  const leaveNear = (all: boolean) => {
    setNear(null);
    setEverywhere(all);
    if (sort === 'distance') setSort('date');
    // A API só calcula "hoje" e "fim de semana" a partir de um lugar.
    if (all) setPeriod('any');
  };

  const filters: PartyFilters = {
    ...(near ? { lat: near.latitude, lng: near.longitude, radiusKm: 25 } : everywhere ? {} : { city: homeCity }),
    q: q || undefined, genres, free: free || undefined, priceMax: free ? undefined : parseMoney(price), ageRating: age, sort,
  };
  const genreList = useQuery({ queryKey: ['genres'], queryFn: api.parties.genres, staleTime: Infinity });
  const results = usePages(['parties', 'search', period, filters], (p) => {
    const run = { any: api.parties.search, today: api.parties.today, weekend: api.parties.weekend }[period];
    return run(filters, p);
  }, ready);

  const activeFilters = genres.length + Number(free) + Number(!!parseMoney(price)) + Number(!!age);
  const clear = () => {
    setGenres([]);
    setFree(false);
    setPrice('');
    setAge(undefined);
  };
  const toggleGenre = (slug: string) =>
    setGenres((list) => (list.includes(slug) ? list.filter((g) => g !== slug) : list.length < 10 ? [...list, slug] : list));

  const header = (
    <View style={{ gap: space.md }}>
      <Field label="Festa, local, artista" placeholder="techno, Galpão 33, DJ..." value={typed} onChangeText={setTyped} returnKeyType="search" maxLength={100} autoCorrect={false} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        <Chip title={homeCity} selected={!near && !everywhere} onPress={() => leaveNear(false)} />
        <Chip title={locating ? 'Localizando...' : 'Perto de mim'} icon="navigate-outline" selected={!!near} onPress={locate} />
        <Chip title="Todo lugar" selected={everywhere && !near} onPress={() => leaveNear(true)} />
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        <Chip title={activeFilters ? `Filtros (${activeFilters})` : 'Filtros'} icon="options-outline" selected={showFilters} onPress={() => setShowFilters(!showFilters)} />
        {!everywhere && <Chip title="Hoje" selected={period === 'today'} onPress={() => setPeriod(period === 'today' ? 'any' : 'today')} />}
        {!everywhere && <Chip title="Fim de semana" selected={period === 'weekend'} onPress={() => setPeriod(period === 'weekend' ? 'any' : 'weekend')} />}
        <Chip title="Gratuitas" selected={free} onPress={() => setFree(!free)} />
      </ScrollView>
      {showFilters && (
        <View style={{ gap: space.lg }}>
          <Choice
            label="Ordenar por" value={sort} onChange={setSort}
            options={[
              { key: 'date', label: 'Data' }, { key: 'popularity', label: 'Popularidade' }, { key: 'rating', label: 'Nota' },
              ...(near ? [{ key: 'distance' as const, label: 'Distância' }] : []),
            ]}
          />
          <View style={styles.field}>
            <Txt v="label">Estilos</Txt>
            <View style={styles.wrap}>
              {genreList.data?.map((g) => <Chip key={g.slug} title={g.name} selected={genres.includes(g.slug)} onPress={() => toggleGenre(g.slug)} />)}
            </View>
          </View>
          {!free && <Field label="Preço até (R$)" value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="50" error={price && parseMoney(price) === undefined ? 'Digite um valor como 50 ou 50,00' : undefined} />}
          <Choice
            label="Classificação" value={age} onChange={(a) => setAge(a === age ? undefined : a)}
            options={(['LIVRE', 'CATORZE', 'DEZESSEIS', 'DEZOITO'] as const).map((key) => ({ key, label: AGE_LABEL[key] }))}
          />
          {activeFilters > 0 && <Button small kind="plain" title="Limpar filtros" onPress={clear} style={styles.start} />}
        </View>
      )}
      {results.total !== undefined && results.total > 0 && <Txt v="small" color="muted">{plural(results.total, 'festa', 'festas')}</Txt>}
    </View>
  );

  return (
    <PagedList
      query={results} header={header} padded gap={space.md} render={(p) => <PartyCard party={p} />}
      empty={{
        title: 'Nenhuma festa encontrada', icon: 'search', text: 'Tente outro nome, menos filtros ou procurar em todo lugar.',
        action: activeFilters ? { title: 'Limpar filtros', onPress: clear } : everywhere ? undefined : { title: 'Procurar em todo lugar', onPress: () => leaveNear(true) },
      }}
    />
  );
}
