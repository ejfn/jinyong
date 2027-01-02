import type { TileId } from '../types.ts';
import { TILES } from '../core/constants.ts';
import { hash2D } from '../core/rng.ts';

export type CoastSide = 'n' | 'e' | 's' | 'w';
export type CoastCorner = 'top' | 'right' | 'bottom' | 'left';

export type CoastNeighbors = {
  n?: TileId;
  e?: TileId;
  s?: TileId;
  w?: TileId;
  ne?: TileId;
  nw?: TileId;
  se?: TileId;
  sw?: TileId;
  seaN?: boolean;
  seaE?: boolean;
  seaS?: boolean;
  seaW?: boolean;
};

const SEA_SIDES: { side: CoastSide; tile: keyof CoastNeighbors; sea: keyof CoastNeighbors }[] = [
  { side: 'n', tile: 'n', sea: 'seaN' },
  { side: 'e', tile: 'e', sea: 'seaE' },
  { side: 's', tile: 's', sea: 'seaS' },
  { side: 'w', tile: 'w', sea: 'seaW' },
];

export const EDGE_CORNERS: Record<CoastSide, [CoastCorner, CoastCorner]> = {
  n: ['top', 'right'],
  e: ['right', 'bottom'],
  s: ['left', 'bottom'],
  w: ['top', 'left'],
};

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

/** Shared diamond-corner id so neighboring shore tiles agree on the seam. */
export function coastCornerCoord(tx: number, ty: number, corner: CoastCorner): [number, number] {
  if (corner === 'top') return [tx - ty, tx + ty - 1];
  if (corner === 'right') return [tx - ty + 1, tx + ty];
  if (corner === 'bottom') return [tx - ty, tx + ty + 1];
  return [tx - ty - 1, tx + ty];
}

export function shoreWidthAtCorner(tx: number, ty: number, corner: CoastCorner): number {
  const [cx, cy] = coastCornerCoord(tx, ty, corner);
  return 8.6 + hash2D(cx, cy, 1901) * 1.8;
}

/** The four tiles that meet at a diamond corner, including the tile being drawn. */
export function cornerTileOffsets(corner: CoastCorner): readonly (readonly [number, number])[] {
  if (corner === 'top') return [[0, 0], [-1, 0], [0, -1], [-1, -1]];
  if (corner === 'right') return [[0, 0], [0, -1], [1, 0], [1, -1]];
  if (corner === 'bottom') return [[0, 0], [1, 0], [0, 1], [1, 1]];
  return [[0, 0], [-1, 0], [0, 1], [-1, 1]];
}

export function coastNeighborAt(
  neighbors: CoastNeighbors | undefined,
  dx: number,
  dy: number
): TileId | undefined {
  if (!neighbors) return undefined;
  if (dx === 0 && dy === -1) return neighbors.n;
  if (dx === 0 && dy === 1) return neighbors.s;
  if (dx === 1 && dy === 0) return neighbors.e;
  if (dx === -1 && dy === 0) return neighbors.w;
  if (dx === 1 && dy === -1) return neighbors.ne;
  if (dx === -1 && dy === -1) return neighbors.nw;
  if (dx === 1 && dy === 1) return neighbors.se;
  if (dx === -1 && dy === 1) return neighbors.sw;
  return undefined;
}

function isCoastLand(tile: TileId | undefined): boolean {
  return tile !== undefined && tile !== TILES.WATER && tile !== TILES.DEEP_WATER;
}

/** Land offsets around a corner. The drawn tile is always land. */
export function cornerLandOffsets(
  neighbors: CoastNeighbors | undefined,
  corner: CoastCorner
): [number, number][] {
  const land: [number, number][] = [];
  for (const [dx, dy] of cornerTileOffsets(corner)) {
    if (dx === 0 && dy === 0) {
      land.push([0, 0]);
      continue;
    }
    if (isCoastLand(coastNeighborAt(neighbors, dx, dy))) land.push([dx, dy]);
  }
  return land;
}

export function isGrassBeachTile(tile: TileId | undefined): boolean {
  return tile === TILES.GRASS || tile === TILES.FLOWER;
}

const CORNER_SIDES: Record<CoastCorner, readonly [CoastSide, CoastSide]> = {
  top: ['w', 'n'],
  right: ['n', 'e'],
  bottom: ['e', 's'],
  left: ['s', 'w'],
};

/** A shore corner where both touching edges face open sea. */
export function grassBeachTips(neighbors: CoastNeighbors | undefined): CoastCorner[] {
  const sides = new Set(grassBeachSides(neighbors));
  const tips: CoastCorner[] = [];
  for (const corner of ['top', 'right', 'bottom', 'left'] as const) {
    const [a, b] = CORNER_SIDES[corner];
    if (sides.has(a) && sides.has(b)) tips.push(corner);
  }
  return tips;
}
