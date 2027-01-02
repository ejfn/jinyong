import type { TileId } from '../types.ts';
import { TILES } from '../core/constants.ts';
import { hash2D } from '../core/rng.ts';

export type CoastSide = 'n' | 'e' | 's' | 'w';

export type CoastNeighbors = {
  n?: TileId;
  e?: TileId;
  s?: TileId;
  w?: TileId;
  seaN?: boolean;
  seaE?: boolean;
  seaS?: boolean;
  seaW?: boolean;
};

export type GrassBeachStyle = {
  width: number;
  warmth: number;
  pebbles: number;
  grassLip: boolean;
};

const SEA_SIDES: { side: CoastSide; tile: keyof CoastNeighbors; sea: keyof CoastNeighbors }[] = [
  { side: 'n', tile: 'n', sea: 'seaN' },
  { side: 'e', tile: 'e', sea: 'seaE' },
  { side: 's', tile: 's', sea: 'seaS' },
  { side: 'w', tile: 'w', sea: 'seaW' },
];

export function isOpenSeaSide(tile: TileId | undefined, sea: boolean | undefined): boolean {
  return Boolean(sea) && (tile === TILES.WATER || tile === TILES.DEEP_WATER);
}

/** Open-sea edges for a flat grass shore. River banks and dock faces stay bare. */
export function grassBeachSides(neighbors: CoastNeighbors | undefined): CoastSide[] {
  if (!neighbors) return [];
  const sides: CoastSide[] = [];
  for (const entry of SEA_SIDES) {
    const tile = neighbors[entry.tile];
    const sea = neighbors[entry.sea];
    if (isOpenSeaSide(typeof tile === 'number' ? tile : undefined, sea === true)) sides.push(entry.side);
  }
  return sides;
}

export function grassBeachStyle(tx: number, ty: number): GrassBeachStyle {
  const n = hash2D(tx, ty, 1901);
  const n2 = hash2D(tx, ty, 2711);
  return {
    width: 7.4 + n * 4.2,
    warmth: n2,
    pebbles: n > 0.78 ? 3 : n > 0.46 ? 2 : n > 0.22 ? 1 : 0,
    grassLip: n2 < 0.34,
  };
}
