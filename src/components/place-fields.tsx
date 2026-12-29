import { useState } from 'react';
import { View } from 'react-native';

import { currentPoint, findAddress, type Point } from '@/lib/location';

import { useOverlay } from './overlay';
import { Button, Field, styles } from './ui';

export type Place = { name: string; address: string; city: string; latitude: string; longitude: string };

export const EMPTY_PLACE: Place = { name: '', address: '', city: '', latitude: '', longitude: '' };

const coordinate = (text: string, limit: number) => {
  const value = Number(text.trim().replace(',', '.'));
  return text.trim() !== '' && Number.isFinite(value) && Math.abs(value) <= limit ? value : null;
};

export function placePoint(place: Place): Point | null {
  const latitude = coordinate(place.latitude, 90);
  const longitude = coordinate(place.longitude, 180);
  return latitude !== null && longitude !== null ? { latitude, longitude } : null;
}

/** Nome, endereço e ponto no mapa. As coordenadas são obrigatórias na API: é por elas que a busca por perto funciona. */
export function PlaceFields({ place, onChange, errors }: { place: Place; onChange: (place: Place) => void; errors: Record<string, string> }) {
  const overlay = useOverlay();
  const [busy, setBusy] = useState<'address' | 'here' | null>(null);
  const set = (key: keyof Place) => (value: string) => onChange({ ...place, [key]: value });
  const fill = async (kind: 'address' | 'here') => {
    setBusy(kind);
    const point = kind === 'here' ? await currentPoint() : await findAddress(`${place.address}, ${place.city}`);
    setBusy(null);
    if (!point) {
      overlay.toast(kind === 'here' ? 'Não deu para pegar sua localização. Confira a permissão nos ajustes.' : 'Não achamos esse endereço. Confira ou digite as coordenadas.');
      return;
    }
    onChange({ ...place, latitude: point.latitude.toFixed(6), longitude: point.longitude.toFixed(6) });
  };
  return (
    <>
      <Field label="Nome do local" value={place.name} onChangeText={set('name')} maxLength={150} error={errors.venueName ?? errors.name} />
      <Field label="Endereço" value={place.address} onChangeText={set('address')} maxLength={300} error={errors.address} />
      <Field label="Cidade" value={place.city} onChangeText={set('city')} maxLength={100} error={errors.city} />
      <View style={styles.wrap}>
        <Button small kind="secondary" icon="search" title="Localizar endereço" loading={busy === 'address'} disabled={!place.address.trim() || !place.city.trim()} onPress={() => fill('address')} />
        <Button small kind="secondary" icon="navigate-outline" title="Estou no local" loading={busy === 'here'} onPress={() => fill('here')} />
      </View>
      <View style={[styles.inline, { alignItems: 'flex-start' }]}>
        <View style={styles.flex}><Field label="Latitude" value={place.latitude} onChangeText={set('latitude')} keyboardType="numbers-and-punctuation" placeholder="-23.5505" error={errors.latitude} /></View>
        <View style={styles.flex}><Field label="Longitude" value={place.longitude} onChangeText={set('longitude')} keyboardType="numbers-and-punctuation" placeholder="-46.6333" error={errors.longitude} /></View>
      </View>
    </>
  );
}

export function placeErrors(place: Place, nameKey: 'name' | 'venueName') {
  return {
    [nameKey]: !place.name.trim() && 'Digite o nome do local',
    city: !place.city.trim() && 'Digite a cidade',
    latitude: !placePoint(place) && 'Localize o endereço ou digite as coordenadas',
  };
}
