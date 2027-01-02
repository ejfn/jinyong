import test from 'node:test';
import assert from 'node:assert/strict';
import { TILES } from '../src/core/constants.ts';
import { LOCATION_MAP, OVERWORLD_GRID } from '../src/data/overworld.ts';
import { inferLandmarkGround } from '../src/render/landmarkGround.ts';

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

function groundAt(id: string) {
  const loc = LOCATION_MAP[id];
  assert.ok(loc, `missing ${id}`);
  return inferLandmarkGround(loc, loc.x, loc.y, neighborsAt(loc.x, loc.y));
}

test('Motian Cliff ground follows the surrounding desert', () => {
  assert.equal(groundAt('motian_cliff'), 'desert');
});

test('Beichou House and Black Wood Cliff stand on snow', () => {
  assert.equal(groundAt('beichou_house'), 'snow');
  assert.equal(groundAt('heimu_cliff'), 'snow');
});

test('roadside homes and inns keep a road tile', () => {
  assert.equal(groundAt('xiaoxiami_home'), 'road');
  assert.equal(groundAt('heluo_inn'), 'road');
  assert.equal(groundAt('yuelai_inn'), 'road');
});

test('desert, snow, grass, and island landmarks keep their local ground', () => {
  assert.equal(groundAt('hui_tribe'), 'desert');
  assert.equal(groundAt('bright_peak'), 'desert');
  assert.equal(groundAt('xueshan_sect'), 'snow');
  assert.equal(groundAt('miaorenfeng_home'), 'snow');
  assert.equal(groundAt('shaolin_temple'), 'grass');
  assert.equal(groundAt('yuanyang_island'), 'grass');
  assert.equal(groundAt('binghuo_island'), 'snow');
});

test('Lingshe Island drops the rock hidden behind the cave', () => {
  assert.equal(OVERWORLD_GRID[50][104], TILES.GRASS);
  assert.equal(OVERWORLD_GRID[49][105], TILES.MOUNTAIN);
  assert.equal(OVERWORLD_GRID[55][108], TILES.MOUNTAIN);
});

test('Miao Renfeng home yard stays on snow beside the driveway', () => {
  const loc = LOCATION_MAP.miaorenfeng_home;
  assert.ok(loc);
  for (const dy of [-1, 0]) {
    for (const dx of [-1, 0]) {
      const tile = OVERWORLD_GRID[loc.y + dy][loc.x + dx];
      assert.ok(
        tile === TILES.SNOW || tile === TILES.LANDMARK,
        `yard (${loc.x + dx},${loc.y + dy}) is ${tile}`
      );
    }
  }
  assert.equal(OVERWORLD_GRID[loc.y + 1][loc.x], TILES.ROAD);
  assert.equal(OVERWORLD_GRID[loc.y + 1][loc.x - 1], TILES.SNOW);
  assert.equal(OVERWORLD_GRID[loc.y + 2][loc.x], TILES.SNOW);
});
