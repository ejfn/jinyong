import type { Coord, GameState, LocationDef } from '../types.ts';
import { OVERWORLD_SIZE, WALKABLE_LAND, WALKABLE_WATER } from '../core/constants.ts';
import { findPath, manhattan } from '../core/iso.ts';
import { calculateFastTravelFee } from '../config/balance.ts';
import { OVERWORLD_GRID, getLocationInFootprint } from '../data/overworld.ts';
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

export function getFastTravelInfo(state: GameState, loc: LocationDef): FastTravelInfo {
  if (loc.requiresBoat) {
    return {
      available: false,
      atCurrentLocation: false,
      fee: 0,
      shortfall: 0,
      reason: t('海外孤岛不通驿马'),
    };
  }
  if (!loc.fastTravelHub) {
    return {
      available: false,
      atCurrentLocation: false,
      fee: 0,
      shortfall: 0,
      reason: t('秘境山洞不通驿马'),
    };
  }
  if (!state.discoveredLocations.includes(loc.id)) {
    return {
      available: false,
      atCurrentLocation: false,
      fee: 0,
      shortfall: 0,
      reason: t('尚未探访，暂未通驿'),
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
  const fee = calculateFastTravelFee(dist);
  if (state.silver < fee) {
    const shortfall = fee - state.silver;
    return {
      available: false,
      atCurrentLocation: false,
      fee,
      shortfall,
      reason: t('银两不足（差 {n} 两）', { n: shortfall }),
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
      reason: t('需先领「船契」方可渡海'),
    };
  }
  return {
    available: true,
    atCurrentLocation: isPlayerAtLocation(state, loc),
    reason: null,
  };
}

export function computeOverworldRoute(start: Coord, targetLoc: LocationDef, hasBoat: boolean): Coord[] {
  const isAllowed = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= OVERWORLD_SIZE || y >= OVERWORLD_SIZE) return false;
    const tile = OVERWORLD_GRID[y][x];
    const walkable = WALKABLE_LAND.has(tile) || (hasBoat && WALKABLE_WATER.has(tile));
    if (!walkable) return false;
    const stepLoc = getLocationInFootprint(x, y);
    if (stepLoc && stepLoc.id !== targetLoc.id) return false;
    return true;
  };
  return findPath(OVERWORLD_SIZE, OVERWORLD_SIZE, start, { x: targetLoc.x, y: targetLoc.y }, isAllowed, 400);
}
