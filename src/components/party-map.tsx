import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useState } from 'react';
import { Platform } from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';

import type { PartySummary } from '@/api/types';

export type Box = { minLat: number; minLng: number; maxLat: number; maxLng: number };

/** No Android instalado, o mapa só existe quando o app foi gerado com a chave do Google Maps (app.config.ts). */
export const mapAvailable =
  Platform.OS === 'ios'
  || Constants.executionEnvironment === ExecutionEnvironment.StoreClient
  || Constants.expoConfig?.extra?.androidMaps === true;

export function PartyMap({ center, parties, onMove, onSelect }: {
  center: { latitude: number; longitude: number }; parties: PartySummary[];
  onMove: (box: Box) => void; onSelect: (party: PartySummary) => void;
}) {
  const [initial] = useState<Region>({ ...center, latitudeDelta: 0.15, longitudeDelta: 0.15 });
  return (
    <MapView
      style={{ flex: 1 }} initialRegion={initial} showsUserLocation
      onRegionChangeComplete={(r) => onMove({
        minLat: Math.max(-90, r.latitude - r.latitudeDelta / 2), maxLat: Math.min(90, r.latitude + r.latitudeDelta / 2),
        minLng: Math.max(-180, r.longitude - r.longitudeDelta / 2), maxLng: Math.min(180, r.longitude + r.longitudeDelta / 2),
      })}>
      {parties.map((p) => (
        <Marker key={p.id} coordinate={{ latitude: p.latitude, longitude: p.longitude }} title={p.title} onPress={() => onSelect(p)} />
      ))}
    </MapView>
  );
}
