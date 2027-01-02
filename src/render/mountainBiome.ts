import type { Grid, TileId } from '../types.ts';
import { OVERWORLD_SIZE, TILES } from '../core/constants.ts';
import { OVERWORLD_GRID } from '../data/overworld.ts';

export type MountainBiome = 'grass' | 'snow' | 'desert';

export type MountainNeighborTiles = {
  n?: TileId;
  s?: TileId;
  e?: TileId;
  w?: TileId;
  ne?: TileId;
  nw?: TileId;
  se?: TileId;
  sw?: TileId;
};

const NEIGHBOR_OFFSETS: [keyof MountainNeighborTiles, number, number, number][] = [
  ['n', 0, -1, 2],
  ['s', 0, 1, 2],
  ['e', 1, 0, 2],
  ['w', -1, 0, 2],
  ['ne', 1, -1, 1],
  ['nw', -1, -1, 1],
  ['se', 1, 1, 1],
  ['sw', -1, 1, 1],
];

function definiteGroundBiome(tile: TileId | undefined): MountainBiome | null {
  if (tile === TILES.SNOW) return 'snow';
  if (tile === TILES.DESERT) return 'desert';
  if (
    tile === TILES.GRASS ||
    tile === TILES.BAMBOO ||
    tile === TILES.FLOWER ||
    tile === TILES.PEACH_TREE
  ) {
    return 'grass';
  }
  return null;
}

function voteBiome(samples: [MountainBiome, number][]): MountainBiome | null {
  let grass = 0;
  let snow = 0;
  let desert = 0;
  for (const [biome, weight] of samples) {
    if (biome === 'grass') grass += weight;
    else if (biome === 'snow') snow += weight;
    else desert += weight;
  }
  if (grass === 0 && snow === 0 && desert === 0) return null;
  if (snow >= grass && snow >= desert && snow > 0) return 'snow';
  if (desert > grass && desert >= snow) return 'desert';
  return 'grass';
}

function tileAt(grid: Grid, x: number, y: number): TileId | undefined {
  if (x < 0 || y < 0 || x >= OVERWORLD_SIZE || y >= OVERWORLD_SIZE) return undefined;
  return grid[y]?.[x];
}

function voteRing(grid: Grid, tx: number, ty: number, radius: number): MountainBiome | null {
  const samples: [MountainBiome, number][] = [];
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
      const biome = definiteGroundBiome(tileAt(grid, tx + dx, ty + dy));
      if (biome) samples.push([biome, 1]);
    }
  }
  return voteBiome(samples);
}

/**
 * Pick snow, desert, or grass mountain art from the ground around the peak.
 * Neighbor mountains, roads, and forests do not vote, so a range keeps the
 * biome of the snowfield, dunes, or meadow it stands on.
 */
export function inferMountainBiome(
  tx: number,
  ty: number,
  neighbors: MountainNeighborTiles | undefined,
  useOverworldFallback = true,
  grid: Grid = OVERWORLD_GRID
): MountainBiome {
  const samples: [MountainBiome, number][] = [];
  if (neighbors) {
    for (const [key, , , weight] of NEIGHBOR_OFFSETS) {
      const biome = definiteGroundBiome(neighbors[key]);
      if (biome) samples.push([biome, weight]);
    }
  }
  const neighborVote = voteBiome(samples);
  if (neighborVote) return neighborVote;

  if (useOverworldFallback) {
    for (let radius = 2; radius <= 6; radius++) {
      const ringVote = voteRing(grid, tx, ty, radius);
      if (ringVote) return ringVote;
    }
    if (ty < 22) return 'snow';
    if (tx < 21 && ty <= 48) return 'desert';
  }
  return 'grass';
}
