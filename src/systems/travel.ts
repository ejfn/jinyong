import type { Coord, GameState, LocationDef } from '../types.ts';
import { OVERWORLD_SIZE, TILES, WALKABLE_LAND } from '../core/constants.ts';
import { findPath, manhattan } from '../core/iso.ts';
import { calculateFastTravelFee } from '../config/balance.ts';
import {
  LOCATIONS,
  OVERWORLD_GRID,
  canOverworldStep,
  getLocationInFootprint,
  isNavigableSeaWater,
  isOnMainlandLand,
} from '../data/overworld.ts';
import { t } from '../i18n/index.ts';

export type FastTravelInfo = {
  available: boolean;
  atCurrentLocation: boolean;
  fee: number;
  shortfall: number;
  reason: string | null;
};

export type PathfindInfo = {
  available: boolean;
  atCurrentLocation: boolean;
  reason: string | null;
};

export function isPlayerAtLocation(state: GameState, loc: LocationDef): boolean {
  if (state.mode === 'scene') {
    return state.sceneId === loc.sceneId;
  }
  return getLocationInFootprint(state.overworldPos.x, state.overworldPos.y)?.id === loc.id;
}

export function isEastSeaIsland(loc: LocationDef): boolean {
  return Boolean(loc.requiresBoat && loc.region === 'region.east_sea');
}

export function isLakeIsland(loc: LocationDef): boolean {
  return Boolean(loc.requiresBoat && loc.region !== 'region.east_sea');
}

export function getLocationKindKey(loc: LocationDef): string {
  if (loc.fastTravelHub) return 'ui.relay_station';
  if (isEastSeaIsland(loc)) return 'ui.east_sea_island';
  if (isLakeIsland(loc)) return 'ui.lake_island';
  return 'ui.hidden_realm';
}

/** True when player is currently on an East Sea island or at sea (no post-horse relay stations). */
export function isPlayerOnIslandOrSea(state: GameState): boolean {
  if (state.mode === 'scene') {
    const loc = LOCATIONS.find((l) => l.sceneId === state.sceneId);
    return Boolean(loc?.requiresBoat && !loc?.fastTravelHub);
  }
  if (getLocationInFootprint(state.overworldPos.x, state.overworldPos.y)?.fastTravelHub) {
    return false;
  }
  if (state.overworldPos.x === 73 && state.overworldPos.y === 75) {
    return false;
  }
  return !isOnMainlandLand(state.overworldPos.x, state.overworldPos.y);
}

/** True when player is currently on an inland lake island or lake water (Taihu Lake / Swallow Villa). */
export function isPlayerOnLakeIsland(state: GameState): boolean {
  if (!isPlayerOnIslandOrSea(state)) return false;
  if (state.mode === 'scene') {
    const loc = LOCATIONS.find((l) => l.sceneId === state.sceneId);
    return Boolean(loc && isLakeIsland(loc));
  }
  const fp = getLocationInFootprint(state.overworldPos.x, state.overworldPos.y);
  if (fp) return isLakeIsland(fp);
  const { x, y } = state.overworldPos;
  return ((x - 73) / 4.3) ** 2 + ((y - 73) / 4.2) ** 2 <= 1.0;
}

export function getFastTravelInfo(state: GameState, loc: LocationDef): FastTravelInfo {
  if (isPlayerOnIslandOrSea(state)) {
    return {
      available: false,
      atCurrentLocation: false,
      fee: 0,
      shortfall: 0,
      reason: t(
        isPlayerOnLakeIsland(state)
          ? 'ui.lake_sail_back_to_shore_to_use_relay'
          : 'ui.overseas_sail_back_to_the_mainland_to_use_th'
      ),
    };
  }
  if (loc.requiresBoat && !loc.fastTravelHub) {
    return {
      available: false,
      atCurrentLocation: false,
      fee: 0,
      shortfall: 0,
      reason: t(
        isLakeIsland(loc)
          ? 'ui.no_post_horse_relay_to_lake_islands'
          : 'ui.no_post_horse_relay_to_overseas_islands'
      ),
    };
  }
  if (!loc.fastTravelHub) {
    return {
      available: false,
      atCurrentLocation: false,
      fee: 0,
      shortfall: 0,
      reason: t('ui.no_post_horse_relay_to_hidden_caves'),
    };
  }
  if (!state.discoveredLocations.includes(loc.id)) {
    return {
      available: false,
      atCurrentLocation: false,
      fee: 0,
      shortfall: 0,
      reason: t('ui.unvisited_post_horse_relay_unavailable'),
    };
  }

  if (isPlayerAtLocation(state, loc)) {
    return {
      available: true,
      atCurrentLocation: true,
      fee: 0,
      shortfall: 0,
      reason: null,
    };
  }

  const dist = Math.max(1, manhattan(state.overworldPos, { x: loc.x, y: loc.y }));
  const fee = calculateFastTravelFee(dist, state.party.length);
  if (state.silver < fee) {
    const shortfall = fee - state.silver;
    return {
      available: false,
      atCurrentLocation: false,
      fee,
      shortfall,
      reason: t('ui.not_enough_silver_need_n_more', { n: shortfall }),
    };
  }

  return {
    available: true,
    atCurrentLocation: false,
    fee,
    shortfall: 0,
    reason: null,
  };
}

export function getPathfindInfo(state: GameState, loc: LocationDef): PathfindInfo {
  if (loc.requiresBoat && !state.hasBoat) {
    return {
      available: false,
      atCurrentLocation: false,
      reason: t(
        isLakeIsland(loc)
          ? 'ui.requires_the_boat_deed_to_cross_the_lake'
          : 'ui.requires_the_boat_deed_to_cross_the_sea'
      ),
    };
  }
  return {
    available: true,
    atCurrentLocation: isPlayerAtLocation(state, loc),
    reason: null,
  };
}

export function getOverworldStepCost(x: number, y: number): number {
  const tile = OVERWORLD_GRID[y]?.[x];
  if (
    tile === TILES.ROAD ||
    tile === TILES.BRIDGE ||
    tile === TILES.DOCK ||
    tile === TILES.WATER ||
    tile === TILES.DEEP_WATER
  ) {
    return 1;
  }
  if (tile === TILES.FOREST || tile === TILES.BAMBOO) {
    return 1.3;
  }
  return 1.25;
}

export function computeOverworldRoute(start: Coord, targetLoc: LocationDef, hasBoat: boolean): Coord[] {
  const isAllowed = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= OVERWORLD_SIZE || y >= OVERWORLD_SIZE) return false;
    const tile = OVERWORLD_GRID[y][x];
    const walkable = WALKABLE_LAND.has(tile) || (hasBoat && isNavigableSeaWater(x, y));
    if (!walkable) return false;
    const stepLoc = getLocationInFootprint(x, y);
    if (stepLoc && stepLoc.id !== targetLoc.id) return false;
    return true;
  };
  return findPath(
    OVERWORLD_SIZE,
    OVERWORLD_SIZE,
    start,
    { x: targetLoc.x, y: targetLoc.y },
    isAllowed,
    400,
    (fx, fy, tx, ty) => canOverworldStep(fx, fy, tx, ty, hasBoat),
    getOverworldStepCost
  );
}
