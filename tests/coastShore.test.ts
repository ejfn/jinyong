import test from 'node:test';
import assert from 'node:assert/strict';
import { TILES } from '../src/core/constants.ts';
import {
  cornerLandOffsets,
  cornerTileOffsets,
  grassBeachSides,
  grassBeachTips,
  isGrassBeachTile,
  shoreWidthAtCorner,
} from '../src/render/coastShore.ts';

test('grass beach follows open sea and skips rivers and docks', () => {
  assert.deepEqual(
    grassBeachSides({ e: TILES.WATER, seaE: true, s: TILES.GRASS, seaS: false }),
    ['e']
  );
  assert.deepEqual(grassBeachSides({ e: TILES.WATER, seaE: false }), []);
  assert.deepEqual(grassBeachSides({ e: TILES.DOCK, seaE: false, s: TILES.WATER, seaS: true }), ['s']);
  assert.deepEqual(grassBeachSides(undefined), []);
});

test('neighboring shore tiles share the beach width at their joint corners', () => {
  assert.equal(shoreWidthAtCorner(84, 41, 'right'), shoreWidthAtCorner(85, 40, 'left'));
  assert.equal(shoreWidthAtCorner(84, 41, 'bottom'), shoreWidthAtCorner(85, 42, 'top'));
  assert.equal(shoreWidthAtCorner(84, 41, 'top'), shoreWidthAtCorner(83, 40, 'bottom'));
  assert.equal(shoreWidthAtCorner(84, 41, 'left'), shoreWidthAtCorner(83, 42, 'right'));
  const width = shoreWidthAtCorner(84, 41, 'bottom');
  assert.ok(width >= 8.6 && width <= 10.4);
});

test('tiles that meet at a shore corner see the same four map cells', () => {
  const bottom = cornerTileOffsets('bottom').map(([dx, dy]) => `${84 + dx},${41 + dy}`).sort();
  const left = cornerTileOffsets('left').map(([dx, dy]) => `${85 + dx},${41 + dy}`).sort();
  assert.deepEqual(bottom, left);
  assert.deepEqual(bottom, ['84,41', '84,42', '85,41', '85,42']);
});

test('a straight south shore keeps both land tiles in the corner', () => {
  const land = cornerLandOffsets(
    { e: TILES.GRASS, s: TILES.WATER, se: TILES.WATER, seaS: true },
    'bottom'
  );
  assert.deepEqual(land, [[0, 0], [1, 0]]);
});

test('a stepped shore tip is the corner facing two open-sea sides', () => {
  assert.deepEqual(
    grassBeachTips({ e: TILES.WATER, s: TILES.WATER, seaE: true, seaS: true }),
    ['bottom']
  );
  assert.deepEqual(grassBeachTips({ s: TILES.WATER, seaS: true }), []);
  assert.deepEqual(
    grassBeachTips({ n: TILES.WATER, e: TILES.WATER, s: TILES.WATER, seaN: true, seaE: true, seaS: true }),
    ['right', 'bottom']
  );
});

test('only grass and flower shores fill a sea cove with sand', () => {
  assert.equal(isGrassBeachTile(TILES.GRASS), true);
  assert.equal(isGrassBeachTile(TILES.FLOWER), true);
  assert.equal(isGrassBeachTile(TILES.FOREST), false);
  assert.equal(isGrassBeachTile(TILES.WATER), false);
});
