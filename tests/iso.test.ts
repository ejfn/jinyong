import test from 'node:test';
import assert from 'node:assert/strict';
import { tileToScreen, screenToTile, findPath, getReachableTiles, getAffectedTiles } from '../src/core/iso.ts';
import { BALANCE } from '../src/config/balance.ts';
import { CURRENT_SAVE_VERSION, OVERWORLD_SIZE, WALKABLE_LAND, WALKABLE_WATER } from '../src/core/constants.ts';
import { createNewGameState, deserializeState, serializeState } from '../src/core/state.ts';
import { LOCATIONS, LOCATION_MAP, OVERWORLD_GRID } from '../src/data/overworld.ts';
import { computeOverworldRoute, getFastTravelInfo, getPathfindInfo } from '../src/systems/travel.ts';
import { t } from '../src/i18n/index.ts';

test('isometric tileToScreen and screenToTile roundtrip accurately', () => {
  for (let x = 0; x <= 20; x += 4) {
    for (let y = 0; y <= 20; y += 5) {
      const { sx, sy } = tileToScreen(x, y);
      const back = screenToTile(sx, sy);
      assert.deepEqual(back, { x, y });
    }
  }
});

test('A* findPath routes around obstacles cleanly', () => {
  const blocked = new Set(['2,0', '2,1', '2,2', '2,3']);
  const path = findPath(6, 6, { x: 0, y: 1 }, { x: 4, y: 1 }, (x, y) => !blocked.has(`${x},${y}`));
  assert.ok(path.length > 4, 'path should go around the wall');
  assert.deepEqual(path[path.length - 1], { x: 4, y: 1 });
  for (const step of path) {
    assert.ok(!blocked.has(`${step.x},${step.y}`));
  }
});

test('getReachableTiles respects moveRange and obstacles', () => {
  const reach = getReachableTiles(8, 8, { x: 3, y: 3 }, 2, (x, y) => !(x === 4 && y === 3));
  assert.ok(reach.has('3,3'));
  assert.ok(reach.has('1,3'));
  assert.ok(!reach.has('4,3'));
  assert.ok(reach.has('3,5'));
  assert.ok(!reach.has('3,6'));
});

test('getAffectedTiles handles single, line, cross, diamond, self_aoe', () => {
  assert.equal(getAffectedTiles({ x: 5, y: 5 }, { x: 6, y: 5 }, 'single', 2, 0).length, 1);
  assert.equal(getAffectedTiles({ x: 5, y: 5 }, { x: 8, y: 5 }, 'line', 4, 3).length, 3);
  assert.equal(getAffectedTiles({ x: 5, y: 5 }, { x: 7, y: 5 }, 'cross', 3, 1).length, 5);
  assert.equal(getAffectedTiles({ x: 5, y: 5 }, { x: 7, y: 5 }, 'diamond', 3, 1).length, 5);
  assert.equal(getAffectedTiles({ x: 5, y: 5 }, { x: 5, y: 5 }, 'self_aoe', 0, 2).length, 13);
});

test('getFastTravelInfo enforces hub, discovered, boat, current-location, and silver rules', () => {
  const gs = createNewGameState('行者');
  gs.mode = 'overworld';
  const home = LOCATION_MAP.xiaoxiami_home;
  gs.overworldPos = { x: home.x, y: home.y + 1 };

  // Undiscovered mainland hub
  const shaolin = LOCATION_MAP.shaolin_temple;
  const undisc = getFastTravelInfo(gs, shaolin);
  assert.equal(undisc.available, false);
  assert.equal(undisc.reason, t('尚未探访，暂未通驿'));

  // Discovered cave / summit are not relay hubs
  gs.discoveredLocations.push('chuangwang_cave', 'huashan_summit', 'taohua_island');
  assert.equal(getFastTravelInfo(gs, LOCATION_MAP.chuangwang_cave).available, false);
  assert.equal(getFastTravelInfo(gs, LOCATION_MAP.huashan_summit).available, false);
  assert.equal(getFastTravelInfo(gs, LOCATION_MAP.taohua_island).available, false);

  // At current location -> free (on landmark footprint or inside scene)
  gs.overworldPos = { x: home.x, y: home.y };
  const homeInfo = getFastTravelInfo(gs, LOCATION_MAP.xiaoxiami_home);
  assert.equal(homeInfo.available, true);
  assert.equal(homeInfo.atCurrentLocation, true);
  assert.equal(homeInfo.fee, 0);

  // Discovered distant hub with enough silver
  gs.discoveredLocations.push('shaolin_temple', 'bright_peak');
  gs.silver = 200;
  const shaolinInfo = getFastTravelInfo(gs, shaolin);
  assert.equal(shaolinInfo.available, true);
  assert.ok(shaolinInfo.fee >= BALANCE.travel.fastTravelBaseFee);
  assert.ok(shaolinInfo.fee <= BALANCE.travel.fastTravelMaxFee);

  // Insufficient silver reports exact shortfall
  gs.silver = shaolinInfo.fee - 13;
  const brokeInfo = getFastTravelInfo(gs, shaolin);
  assert.equal(brokeInfo.available, false);
  assert.equal(brokeInfo.shortfall, 13);
  assert.ok(brokeInfo.reason?.includes('13'));
});

test('getPathfindInfo blocks islands without boat deed and allows undiscovered mainland', () => {
  const gs = createNewGameState('游侠');
  gs.hasBoat = false;
  assert.equal(getPathfindInfo(gs, LOCATION_MAP.shaolin_temple).available, true);
  const islandLocked = getPathfindInfo(gs, LOCATION_MAP.taohua_island);
  assert.equal(islandLocked.available, false);
  assert.ok(islandLocked.reason?.includes('船契'));

  gs.hasBoat = true;
  assert.equal(getPathfindInfo(gs, LOCATION_MAP.taohua_island).available, true);
});

test('computeOverworldRoute reaches every mainland landmark without boat and every island with boat', () => {
  const home = LOCATION_MAP.xiaoxiami_home;
  const start = { x: home.x, y: home.y + 1 };
  for (const loc of LOCATIONS) {
    if (loc.requiresBoat) {
      assert.deepEqual(
        computeOverworldRoute(start, loc, false),
        [],
        `${loc.id} should be unreachable without boat`
      );
      const seaRoute = computeOverworldRoute(start, loc, true);
      assert.ok(seaRoute.length > 0, `${loc.id} should be reachable with boat`);
      assert.deepEqual(seaRoute[seaRoute.length - 1], { x: loc.x, y: loc.y });
    } else {
      const landRoute = computeOverworldRoute(start, loc, false);
      assert.ok(landRoute.length > 0, `${loc.id} should be reachable on foot`);
      assert.deepEqual(landRoute[landRoute.length - 1], { x: loc.x, y: loc.y });
    }
  }

  // Long-distance cross-map routes on 120x120
  const hui = LOCATION_MAP.hui_tribe;
  const longLand = computeOverworldRoute({ x: hui.x, y: hui.y + 1 }, LOCATION_MAP.beichou_house, false);
  assert.ok(longLand.length > 40, `expected long cross-map land route, got ${longLand.length}`);
  const longSea = computeOverworldRoute({ x: hui.x, y: hui.y + 1 }, LOCATION_MAP.xiake_island, true);
  assert.ok(longSea.length > 80, `expected long cross-map sea route, got ${longSea.length}`);
});

test('deserializeState migrates v1 80x80 overworldPos to v2 120x120 with safe terrain fallback', () => {
  const gs = createNewGameState('迁移侠');
  const v1Land = JSON.parse(serializeState(gs)) as Record<string, unknown>;
  v1Land.version = 1;
  v1Land.hasBoat = false;
  v1Land.overworldPos = { x: 40, y: 42 };
  const migratedLand = deserializeState(JSON.stringify(v1Land));
  assert.equal(migratedLand.version, CURRENT_SAVE_VERSION);
  assert.deepEqual(migratedLand.overworldPos, { x: 60, y: 63 });

  // Water position without boat must snap to nearest walkable land
  const v1SeaNoBoat = JSON.parse(serializeState(gs)) as Record<string, unknown>;
  v1SeaNoBoat.version = 1;
  v1SeaNoBoat.hasBoat = false;
  v1SeaNoBoat.overworldPos = { x: 75, y: 40 }; // scales to (113, 60), open sea
  const snapped = deserializeState(JSON.stringify(v1SeaNoBoat));
  assert.equal(snapped.version, CURRENT_SAVE_VERSION);
  assert.ok(snapped.overworldPos.x >= 0 && snapped.overworldPos.x < OVERWORLD_SIZE);
  assert.ok(snapped.overworldPos.y >= 0 && snapped.overworldPos.y < OVERWORLD_SIZE);
  assert.ok(WALKABLE_LAND.has(OVERWORLD_GRID[snapped.overworldPos.y][snapped.overworldPos.x]));

  // Water position with boat stays valid in sea/water
  const v1SeaWithBoat = JSON.parse(serializeState(gs)) as Record<string, unknown>;
  v1SeaWithBoat.version = 1;
  v1SeaWithBoat.hasBoat = true;
  v1SeaWithBoat.overworldPos = { x: 75, y: 40 };
  const seaOk = deserializeState(JSON.stringify(v1SeaWithBoat));
  assert.deepEqual(seaOk.overworldPos, { x: 113, y: 60 });
  assert.ok(WALKABLE_WATER.has(OVERWORLD_GRID[seaOk.overworldPos.y][seaOk.overworldPos.x]));
});
