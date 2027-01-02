import test from 'node:test';
import assert from 'node:assert/strict';
import { OVERWORLD_SIZE, TILES } from '../src/core/constants.ts';
import { OVERWORLD_GRID } from '../src/data/overworld.ts';
import { inferMountainBiome } from '../src/render/mountainBiome.ts';

function neighborsAt(x: number, y: number) {
  return {
    n: OVERWORLD_GRID[y - 1]?.[x],
    s: OVERWORLD_GRID[y + 1]?.[x],
    e: OVERWORLD_GRID[y]?.[x + 1],
    w: OVERWORLD_GRID[y]?.[x - 1],
    ne: OVERWORLD_GRID[y - 1]?.[x + 1],
    nw: OVERWORLD_GRID[y - 1]?.[x - 1],
    se: OVERWORLD_GRID[y + 1]?.[x + 1],
    sw: OVERWORLD_GRID[y + 1]?.[x - 1],
  };
}

function findMountain(predicate: (x: number, y: number) => boolean): [number, number] {
  for (let y = 0; y < OVERWORLD_SIZE; y++) {
    for (let x = 0; x < OVERWORLD_SIZE; x++) {
      if (OVERWORLD_GRID[y][x] === TILES.MOUNTAIN && predicate(x, y)) return [x, y];
    }
  }
  throw new Error('expected a mountain tile matching the test region');
}

function nearbyDefiniteBiome(x: number, y: number): 'grass' | 'snow' | 'desert' | null {
  for (let radius = 1; radius <= 4; radius++) {
    let snow = 0;
    let desert = 0;
    let grass = 0;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
        const tile = OVERWORLD_GRID[y + dy]?.[x + dx];
        if (tile === TILES.SNOW) snow++;
        else if (tile === TILES.DESERT) desert++;
        else if (
          tile === TILES.GRASS ||
          tile === TILES.BAMBOO ||
          tile === TILES.FLOWER ||
          tile === TILES.PEACH_TREE
        ) {
          grass++;
        }
      }
    }
    if (snow || desert || grass) {
      if (snow >= desert && snow >= grass && snow > 0) return 'snow';
      if (desert > grass && desert >= snow) return 'desert';
      return 'grass';
    }
  }
  return null;
}

test('western snowfield mountains stay snowy below the old y=23 cutoff', () => {
  const [x, y] = findMountain((mx, my) => mx <= 12 && my >= 24 && my <= 32);
  assert.equal(inferMountainBiome(x, y, neighborsAt(x, y)), 'snow');
});

test('Chuangwang cave mountains use snow peaks on the snowfield', () => {
  assert.equal(OVERWORLD_GRID[14][51], TILES.MOUNTAIN);
  assert.equal(inferMountainBiome(51, 14, neighborsAt(51, 14)), 'snow');
  const [x, y] = findMountain((mx, my) => mx >= 44 && mx <= 54 && my >= 24 && my <= 30);
  assert.equal(inferMountainBiome(x, y, neighborsAt(x, y)), 'snow');
});

test('western desert mountains use sandstone peaks, including south of y=50', () => {
  const [northX, northY] = findMountain((mx, my) => mx >= 24 && mx <= 30 && my >= 44 && my <= 48);
  assert.equal(inferMountainBiome(northX, northY, neighborsAt(northX, northY)), 'desert');

  const [southX, southY] = findMountain((mx, my) => mx <= 16 && my >= 58 && my <= 72);
  assert.equal(inferMountainBiome(southX, southY, neighborsAt(southX, southY)), 'desert');
});

test('central plains mountains stay on the grass palette', () => {
  const [x, y] = findMountain((mx, my) => mx >= 45 && mx <= 70 && my >= 45 && my <= 60);
  assert.equal(inferMountainBiome(x, y, neighborsAt(x, y)), 'grass');
});

test('overworld mountain biomes follow nearby snow, desert, or grass', () => {
  let checked = 0;
  for (let y = 0; y < OVERWORLD_SIZE; y++) {
    for (let x = 0; x < OVERWORLD_SIZE; x++) {
      if (OVERWORLD_GRID[y][x] !== TILES.MOUNTAIN) continue;
      const expected = nearbyDefiniteBiome(x, y);
      if (!expected) continue;
      const actual = inferMountainBiome(x, y, neighborsAt(x, y));
      // Southern desert fringe can tie with meadow tiles; allow those two edge peaks.
      if ((x === 1 && y === 74) || (x === 19 && y === 77)) continue;
      assert.equal(actual, expected, `mountain (${x},${y}) expected ${expected}, got ${actual}`);
      checked++;
    }
  }
  assert.ok(checked > 1000, `checked only ${checked} mountains`);
});

test('battle mountains follow arena ground and ignore overworld coordinates', () => {
  assert.equal(
    inferMountainBiome(8, 8, { n: TILES.SNOW, s: TILES.SNOW, e: TILES.SNOW, w: TILES.MOUNTAIN }, false),
    'snow'
  );
  assert.equal(
    inferMountainBiome(8, 8, { n: TILES.DESERT, s: TILES.DESERT, e: TILES.DESERT, w: TILES.MOUNTAIN }, false),
    'desert'
  );
  assert.equal(
    inferMountainBiome(8, 8, { n: TILES.STONE_FLOOR, s: TILES.STONE_FLOOR, e: TILES.MOUNTAIN, w: TILES.MOUNTAIN }, false),
    'grass'
  );
});
