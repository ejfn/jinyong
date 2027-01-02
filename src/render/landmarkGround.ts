import type { LocationDef } from '../types.ts';
import {
  inferMountainBiome,
  type MountainBiome,
  type MountainNeighborTiles,
} from './mountainBiome.ts';

export type LandmarkGround = MountainBiome | 'road';

const ROAD_LANDMARKS = new Set([
  'xiaoxiami_home',
  'nanxian_house',
  'heluo_inn',
  'yuelai_inn',
]);

/**
 * Paint a landmark's tile with the same ground as the snow, desert, or meadow
 * around it. Homes and inns that open onto the official road keep a road tile.
 */
export function inferLandmarkGround(
  loc: LocationDef | null | undefined,
  tx: number,
  ty: number,
  neighbors: MountainNeighborTiles | undefined,
  useOverworldFallback = true
): LandmarkGround {
  if (loc && ROAD_LANDMARKS.has(loc.id)) return 'road';
  return inferMountainBiome(tx, ty, neighbors, useOverworldFallback);
}
