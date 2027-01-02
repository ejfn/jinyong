import test from 'node:test';
import assert from 'node:assert/strict';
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
