import * as Location from 'expo-location';

export type Point = { latitude: number; longitude: number };

/** Posição atual, ou null se a pessoa não permitiu ou o aparelho não conseguiu localizar. */
export async function currentPoint(): Promise<Point | null> {
  try {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return null;
    const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { latitude: coords.latitude, longitude: coords.longitude };
  } catch {
    return null;
  }
}

/** Coordenadas de um endereço, pelo serviço de mapas do próprio celular. */
export async function findAddress(address: string): Promise<Point | null> {
  try {
    const [first] = await Location.geocodeAsync(address);
    return first ? { latitude: first.latitude, longitude: first.longitude } : null;
  } catch {
    return null;
  }
}
