import test from 'node:test';
import assert from 'node:assert/strict';
import { TILES } from '../src/core/constants.ts';
import { grassBeachSides, grassBeachStyle } from '../src/render/coastShore.ts';

test('grass beach follows open sea and skips rivers and docks', () => {
  assert.deepEqual(
    grassBeachSides({ e: TILES.WATER, seaE: true, s: TILES.GRASS, seaS: false }),
    ['e']
  );
  assert.deepEqual(grassBeachSides({ e: TILES.WATER, seaE: false }), []);
  assert.deepEqual(grassBeachSides({ e: TILES.DOCK, seaE: false, s: TILES.WATER, seaS: true }), ['s']);
  assert.deepEqual(grassBeachSides(undefined), []);
});

test('neighboring grass shore tiles do not share one beach stamp', () => {
  const a = grassBeachStyle(84, 41);
  const b = grassBeachStyle(84, 42);
  const c = grassBeachStyle(83, 43);
  assert.notEqual(a.width, b.width);
  assert.notEqual(a.warmth, c.warmth);
  assert.ok(a.width >= 7.4 && a.width <= 11.6);
});
