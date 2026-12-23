import test from 'node:test';
import assert from 'node:assert/strict';
import { tileToScreen, screenToTile, findPath, getReachableTiles, getAffectedTiles } from '../src/core/iso.ts';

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
