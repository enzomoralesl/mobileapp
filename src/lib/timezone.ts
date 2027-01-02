import tzLookup from '@photostructure/tz-lookup';

import type { Point } from './location';

/** Fuso do lugar da festa, sem rede; nulo para coordenadas que a biblioteca não reconhece. */
export function timeZoneAt(point: Point | null): string | null {
  if (!point) return null;
  try {
    return tzLookup(point.latitude, point.longitude);
  } catch {
    return null;
  }
}
