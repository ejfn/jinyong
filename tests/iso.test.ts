import test from 'node:test';
import assert from 'node:assert/strict';
import { tileToScreen, screenToTile, findPath, getReachableTiles, getAffectedTiles } from '../src/core/iso.ts';
import { BALANCE } from '../src/config/balance.ts';
import { CURRENT_SAVE_VERSION, OVERWORLD_SIZE, TILES, WALKABLE_LAND, WALKABLE_WATER } from '../src/core/constants.ts';
import { createNewGameState, deserializeState, migrateOverworldPos, serializeState } from '../src/core/state.ts';
import {
  LOCATIONS,
  LOCATION_MAP,
  MAINLAND_HARBORS,
  OVERWORLD_GRID,
  canOverworldStep,
  isNavigableSeaWater,
  isOnMainlandLand,
} from '../src/data/overworld.ts';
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
  assert.equal(undisc.reason, t('ui.unvisited_post_horse_relay_unavailable'));

  // Discovered mainland caves and the summit are relay destinations; East Sea islands are not
  gs.discoveredLocations.push('chuangwang_cave', 'huashan_summit', 'taohua_island', 'yanziwu');
  gs.silver = 1000;
  assert.equal(getFastTravelInfo(gs, LOCATION_MAP.chuangwang_cave).available, true);
  assert.equal(getFastTravelInfo(gs, LOCATION_MAP.huashan_summit).available, true);
  assert.equal(getFastTravelInfo(gs, LOCATION_MAP.yanziwu).available, true);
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

  // Party size scales fee: 1-2 => 1x, 3-4 => 2x, 5-6 => 3x
  gs.silver = 1000;
  const baseFee = shaolinInfo.fee;
  const cloneMember = (idx: number) => ({ ...gs.party[0], id: `ally_${idx}` });
  gs.party.push(cloneMember(2));
  assert.equal(getFastTravelInfo(gs, shaolin).fee, baseFee);
  gs.party.push(cloneMember(3));
  assert.equal(getFastTravelInfo(gs, shaolin).fee, baseFee * 2);
  gs.party.push(cloneMember(4));
  assert.equal(getFastTravelInfo(gs, shaolin).fee, baseFee * 2);
  gs.party.push(cloneMember(5));
  assert.equal(getFastTravelInfo(gs, shaolin).fee, baseFee * 3);
  gs.party.push(cloneMember(6));
  assert.equal(getFastTravelInfo(gs, shaolin).fee, baseFee * 3);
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

test('bidirectional island fast-travel guard, inland river exclusion, and strict dock-only boarding/landing', () => {
  // 1. Bidirectional fast-travel block: leaving an island or open sea cannot use Post-Horse Relay
  const islandGs = createNewGameState('孤岛侠');
  islandGs.hasBoat = true;
  islandGs.silver = 1000;
  islandGs.discoveredLocations = ['xiaoxiami_home', 'heluo_inn', 'taohua_island'];
  islandGs.mode = 'scene';
  islandGs.sceneId = 'taohua_island';
  assert.equal(getFastTravelInfo(islandGs, LOCATION_MAP.heluo_inn).available, false);
  assert.equal(
    getFastTravelInfo(islandGs, LOCATION_MAP.heluo_inn).reason,
    t('ui.overseas_sail_back_to_the_mainland_to_use_th')
  );
  islandGs.mode = 'overworld';
  islandGs.overworldPos = { x: LOCATION_MAP.taohua_island.x, y: LOCATION_MAP.taohua_island.y };
  assert.equal(isOnMainlandLand(islandGs.overworldPos.x, islandGs.overworldPos.y), false);
  assert.equal(getFastTravelInfo(islandGs, LOCATION_MAP.heluo_inn).available, false);

  // Open sea also blocks fast travel
  islandGs.overworldPos = { x: 113, y: 60 };
  assert.equal(isNavigableSeaWater(113, 60), true);
  assert.equal(getFastTravelInfo(islandGs, LOCATION_MAP.heluo_inn).available, false);

  // Mainland (e.g. Pili Hall) still allows fast travel to discovered mainland hubs
  islandGs.overworldPos = { x: LOCATION_MAP.pili_hall.x, y: LOCATION_MAP.pili_hall.y };
  assert.equal(isOnMainlandLand(islandGs.overworldPos.x, islandGs.overworldPos.y), true);
  assert.equal(getFastTravelInfo(islandGs, LOCATION_MAP.heluo_inn).available, true);

  // Yanziwu is a lake villa, not an East Sea island, so visited fast travel works both ways
  islandGs.discoveredLocations = [...islandGs.discoveredLocations, 'yanziwu'];
  islandGs.overworldPos = { x: LOCATION_MAP.yanziwu.x, y: LOCATION_MAP.yanziwu.y };
  assert.equal(getFastTravelInfo(islandGs, LOCATION_MAP.heluo_inn).available, true);
  islandGs.overworldPos = { x: LOCATION_MAP.pili_hall.x, y: LOCATION_MAP.pili_hall.y };
  assert.equal(getFastTravelInfo(islandGs, LOCATION_MAP.yanziwu).available, true);

  // 2. Inland rivers (Yellow River, inland Yangtze) are NOT navigable; Taihu Lake is navigable for Yanziwu
  assert.equal(isNavigableSeaWater(70, 72), true, 'Taihu Lake must be navigable by boat for Yanziwu');
  // Mainland Taihu Lake south dock (73, 78) allows boarding/landing with a boat; north shore (73, 68) is blocked
  assert.equal(canOverworldStep(73, 78, 73, 77, true), true, 'Taihu south dock -> water must allow boarding');
  assert.equal(canOverworldStep(73, 77, 73, 78, true), true, 'Taihu water -> south dock must allow landing');
  assert.equal(canOverworldStep(73, 78, 73, 77, false), false, 'Taihu south dock must block boarding without boat');
  assert.equal(canOverworldStep(73, 68, 73, 69, true), false, 'Taihu north shore must block boarding to prevent bypassing Yangtze bridge');
  const yanziwuDirect = computeOverworldRoute(LOCATION_MAP.heluo_inn, LOCATION_MAP.yanziwu, true);
  assert.ok(
    yanziwuDirect.length > 0 && yanziwuDirect.length < 40,
    `expected direct Taihu south-dock route from Heluo Inn to Yanziwu (got len=${yanziwuDirect.length})`
  );
  const fromNearEastSea = computeOverworldRoute({ x: 76, y: 65 }, LOCATION_MAP.yanziwu, true);
  assert.ok(fromNearEastSea.length > 0, 'expected route from near East Sea to Yanziwu');
  assert.equal(
    fromNearEastSea.some((step) => step.x >= 79),
    false,
    'route to Yanziwu must never detour into the East Sea via the Yangtze estuary'
  );
  const riverY = Math.round(OVERWORLD_SIZE * 0.375 + Math.sin(50 / (OVERWORLD_SIZE * 0.075)) * (OVERWORLD_SIZE * 0.025));
  assert.ok(WALKABLE_WATER.has(OVERWORLD_GRID[riverY][50]));
  assert.equal(isNavigableSeaWater(50, riverY), false, 'Yellow River must not be navigable sea water');
  const yangtzeY = Math.round(OVERWORLD_SIZE * 0.575 + Math.cos(50 / (OVERWORLD_SIZE * 0.0875)) * (OVERWORLD_SIZE * 0.025));
  assert.ok(WALKABLE_WATER.has(OVERWORLD_GRID[yangtzeY][50]));
  assert.equal(isNavigableSeaWater(50, yangtzeY), false, 'Yangtze River must not be navigable sea water');

  // Legacy save stranded on inland river snaps to nearest walkable land even with hasBoat = true
  const snappedInland = migrateOverworldPos({ x: 50, y: riverY }, true, CURRENT_SAVE_VERSION);
  assert.ok(WALKABLE_LAND.has(OVERWORLD_GRID[snappedInland.y][snappedInland.x]));

  // 3. Dock-only boarding & disembarking collision
  let foundNonDockShore = false;
  for (let y = 20; y < OVERWORLD_SIZE - 20 && !foundNonDockShore; y++) {
    for (let x = 70; x < OVERWORLD_SIZE - 15 && !foundNonDockShore; x++) {
      const tile = OVERWORLD_GRID[y][x];
      if (!WALKABLE_LAND.has(tile) || tile === TILES.DOCK) continue;
      if (isNavigableSeaWater(x + 1, y)) {
        assert.equal(canOverworldStep(x, y, x + 1, y, true), false, `non-dock shore (${x},${y}) -> sea must collide`);
        assert.equal(canOverworldStep(x + 1, y, x, y, true), false, `sea -> non-dock shore (${x},${y}) must collide`);
        foundNonDockShore = true;
      }
    }
  }
  assert.ok(foundNonDockShore, 'expected to find a non-dock coastal shoreline tile');

  // All 3 mainland docks allow boarding and disembarking onto their east sea tile
  for (const [dx, dy] of MAINLAND_HARBORS) {
    assert.equal(OVERWORLD_GRID[dy][dx], TILES.DOCK);
    assert.equal(isNavigableSeaWater(dx + 1, dy), true);
    assert.equal(canOverworldStep(dx, dy, dx + 1, dy, true), true, `dock (${dx},${dy}) must allow boarding`);
    assert.equal(canOverworldStep(dx + 1, dy, dx, dy, true), true, `dock (${dx},${dy}) must allow landing`);
    assert.equal(canOverworldStep(dx, dy, dx + 1, dy, false), false, `cannot board without boat`);
  }

  // With a boat, dock-only routing still reaches all 6 East Sea islands
  const mainlandStart = { x: LOCATION_MAP.heluo_inn.x, y: LOCATION_MAP.heluo_inn.y };
  for (const loc of LOCATIONS.filter((l) => l.requiresBoat)) {
    const route = computeOverworldRoute(mainlandStart, loc, true);
    assert.ok(route.length > 0, `island ${loc.id} must remain reachable via docks`);
    let prev = mainlandStart;
    for (const step of route) {
      assert.equal(canOverworldStep(prev.x, prev.y, step.x, step.y, true), true, `illegal step to (${step.x},${step.y})`);
      prev = step;
    }
  }
});

test('overworld pathfinding prefers official roads over walking 1 tile off-road', () => {
  const cases: { label: string; start: { x: number; y: number }; targetId: string }[] = [
    {
      label: 'xiaoxiami_home -> heluo_inn',
      start: { x: LOCATION_MAP.xiaoxiami_home.x, y: LOCATION_MAP.xiaoxiami_home.y + 1 },
      targetId: 'heluo_inn',
    },
    {
      label: 'heluo_inn -> yuelai_inn',
      start: { x: LOCATION_MAP.heluo_inn.x + 1, y: LOCATION_MAP.heluo_inn.y },
      targetId: 'yuelai_inn',
    },
    {
      label: 'heluo_inn -> beichou_house',
      start: { x: LOCATION_MAP.heluo_inn.x + 1, y: LOCATION_MAP.heluo_inn.y },
      targetId: 'beichou_house',
    },
    {
      label: 'hui_tribe -> xueshan_sect',
      start: { x: LOCATION_MAP.hui_tribe.x, y: LOCATION_MAP.hui_tribe.y + 1 },
      targetId: 'xueshan_sect',
    },
    {
      label: 'wudang_mountain -> jueqing_valley',
      start: { x: LOCATION_MAP.wudang_mountain.x, y: LOCATION_MAP.wudang_mountain.y + 1 },
      targetId: 'jueqing_valley',
    },
  ];

  for (const c of cases) {
    const route = computeOverworldRoute(c.start, LOCATION_MAP[c.targetId], false);
    assert.ok(route.length > 1, `${c.label} should produce a route`);
    const intermediate = route.slice(0, -1);
    const onRoadCount = intermediate.filter((p) => {
      const tile = OVERWORLD_GRID[p.y][p.x];
      return tile === TILES.ROAD || tile === TILES.BRIDGE;
    }).length;
    const ratio = onRoadCount / intermediate.length;
    assert.ok(
      ratio >= 0.85,
      `${c.label} should stay on roads/bridges (got ${onRoadCount}/${intermediate.length} = ${(ratio * 100).toFixed(1)}%)`
    );
  }
});
