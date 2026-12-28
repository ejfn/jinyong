import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewGameState } from '../src/core/state.ts';
import { LOCATION_MAP } from '../src/data/overworld.ts';
import { currentMapLocation } from '../src/ui/menus/map.ts';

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
