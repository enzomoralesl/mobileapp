export type Box = { minLat: number; minLng: number; maxLat: number; maxLng: number };

/** O mapa nativo não existe no navegador. */
export const mapAvailable = false;

export function PartyMap(_props: Parameters<typeof import('./party-map').PartyMap>[0]) {
  return null;
}
