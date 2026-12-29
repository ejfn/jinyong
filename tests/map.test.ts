import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewGameState } from '../src/core/state.ts';
import { LOCATION_MAP } from '../src/data/overworld.ts';
import { currentMapLocation } from '../src/ui/menus/map.ts';
import {
  getFastTravelInfo,
  getLocationKindKey,
  getPathfindInfo,
  isEastSeaIsland,
  isLakeIsland,
  isPlayerOnLakeIsland,
} from '../src/systems/travel.ts';
import { getLang, setLang, t } from '../src/i18n/index.ts';

test('map opens on the current scene region rather than the whole world', () => {
  const gs = createNewGameState('小蝦米');
  const home = currentMapLocation(gs);
  assert.equal(home.id, 'xiaoxiami_home');
  assert.equal(home.region, 'region.central_plains');

  gs.mode = 'scene';
  gs.sceneId = 'huashan_summit';
  const summit = currentMapLocation(gs);
  assert.equal(summit.id, 'huashan_summit');
  assert.equal(summit.region, 'region.the_summit');
});

test('overworld map uses the nearest landmark region', () => {
  const gs = createNewGameState('小蝦米');
  gs.mode = 'overworld';
  gs.overworldPos = { x: LOCATION_MAP.taohua_island.x, y: LOCATION_MAP.taohua_island.y };
  const island = currentMapLocation(gs);
  assert.equal(island.id, 'taohua_island');
  assert.equal(island.region, 'region.east_sea');

  gs.overworldPos = { x: LOCATION_MAP.hui_tribe.x, y: LOCATION_MAP.hui_tribe.y };
  const west = currentMapLocation(gs);
  assert.equal(west.id, 'hui_tribe');
  assert.equal(west.region, 'region.western_regions');
});

test('yanziwu is classified as a lake island rather than an East Sea island', () => {
  const yanziwu = LOCATION_MAP.yanziwu;
  const taohua = LOCATION_MAP.taohua_island;
  const home = LOCATION_MAP.xiaoxiami_home;
  const cave = LOCATION_MAP.chuangwang_cave;

  assert.equal(isLakeIsland(yanziwu), true);
  assert.equal(isEastSeaIsland(yanziwu), false);
  assert.equal(getLocationKindKey(yanziwu), 'ui.lake_island');

  assert.equal(isEastSeaIsland(taohua), true);
  assert.equal(isLakeIsland(taohua), false);
  assert.equal(getLocationKindKey(taohua), 'ui.east_sea_island');

  assert.equal(getLocationKindKey(home), 'ui.relay_station');
  assert.equal(getLocationKindKey(cave), 'ui.hidden_realm');

  // Fast-travel and pathfind messages distinguish Lake Tai from the East Sea
  const gs = createNewGameState('小蝦米');
  gs.hasBoat = false;
  assert.equal(
    getPathfindInfo(gs, yanziwu).reason,
    t('ui.requires_the_boat_deed_to_cross_the_lake')
  );
  assert.equal(
    getPathfindInfo(gs, taohua).reason,
    t('ui.requires_the_boat_deed_to_cross_the_sea')
  );

  gs.hasBoat = true;
  gs.silver = 1000;
  gs.mode = 'overworld';
  gs.overworldPos = { x: LOCATION_MAP.pili_hall.x, y: LOCATION_MAP.pili_hall.y };
  assert.equal(
    getFastTravelInfo(gs, yanziwu).reason,
    t('ui.no_post_horse_relay_to_lake_islands')
  );
  assert.equal(
    getFastTravelInfo(gs, taohua).reason,
    t('ui.no_post_horse_relay_to_overseas_islands')
  );

  // Inside Yanziwu scene
  gs.mode = 'scene';
  gs.sceneId = 'yanziwu';
  assert.equal(isPlayerOnLakeIsland(gs), true);
  assert.equal(
    getFastTravelInfo(gs, LOCATION_MAP.heluo_inn).reason,
    t('ui.lake_sail_back_to_shore_to_use_relay')
  );

  // Overworld on Yanziwu footprint and Taihu water
  gs.mode = 'overworld';
  gs.overworldPos = { x: yanziwu.x, y: yanziwu.y };
  assert.equal(isPlayerOnLakeIsland(gs), true);
  assert.equal(
    getFastTravelInfo(gs, LOCATION_MAP.heluo_inn).reason,
    t('ui.lake_sail_back_to_shore_to_use_relay')
  );
  gs.overworldPos = { x: 70, y: 72 };
  assert.equal(isPlayerOnLakeIsland(gs), true);
  assert.equal(
    getFastTravelInfo(gs, LOCATION_MAP.heluo_inn).reason,
    t('ui.lake_sail_back_to_shore_to_use_relay')
  );

  // Inside Taohua Island scene
  gs.mode = 'scene';
  gs.sceneId = 'taohua_island';
  assert.equal(isPlayerOnLakeIsland(gs), false);
  assert.equal(
    getFastTravelInfo(gs, LOCATION_MAP.heluo_inn).reason,
    t('ui.overseas_sail_back_to_the_mainland_to_use_th')
  );
});

test('English region labels use Southeast and West Pass consistently', () => {
  const prevLang = getLang();
  try {
    setLang('en');
    assert.equal(t('region.jiangnan'), 'Southeast');
    assert.equal(t('region.guanzhong'), 'West Pass');
    assert.equal(t('ui.jiangnan_southwest'), 'Southeast & Southwest');
    assert.equal(t('ui.lake_island'), 'Lake Island');

    const hint04 = t('book.book_04.hint');
    const rumor04 = t('book.book_04.rumor');
    assert.ok(hint04.includes('Southeast') && !hint04.includes('Jiangnan'));
    assert.ok(rumor04.includes('Southeast') && !rumor04.includes('Jiangnan'));
  } finally {
    setLang(prevLang);
  }
});
