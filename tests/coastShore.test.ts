import test from 'node:test';
import assert from 'node:assert/strict';
import { TILES } from '../src/core/constants.ts';
import {
  collectGrassShoreChains,
  cornerLandOffsets,
  cornerTileOffsets,
  easeShoreEnds,
  grassShoreEndPins,
  resampleShoreChain,
  grassBeachSides,
  grassBeachTips,
  isGrassBeachTile,
  shoreWidthAtCorner,
  smoothShoreChain,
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

test('neighboring grass shore edges join into one chain', () => {
  const tiles = new Map<string, number>([
    ['0,0', TILES.GRASS],
    ['1,0', TILES.GRASS],
    ['0,1', TILES.WATER],
    ['1,1', TILES.WATER],
    ['2,0', TILES.WATER],
    ['2,1', TILES.WATER],
    ['-1,0', TILES.GRASS],
    ['0,-1', TILES.GRASS],
    ['1,-1', TILES.GRASS],
  ]);
  const chains = collectGrassShoreChains(
    {
      tileAt: (tx, ty) => tiles.get(`${tx},${ty}`),
      openSeaAt: (tx, ty) => tiles.get(`${tx},${ty}`) === TILES.WATER,
    },
    -1,
    -1,
    2,
    1
  );
  assert.equal(chains.length, 1);
  assert.equal(chains[0].closed, false);
  assert.ok(chains[0].points.length >= 3);
});

test('a grass island shore closes into one loop', () => {
  const tiles = new Map<string, number>();
  for (let ty = -2; ty <= 4; ty++) {
    for (let tx = -2; tx <= 4; tx++) tiles.set(`${tx},${ty}`, TILES.WATER);
  }
  for (let ty = 0; ty <= 2; ty++) {
    for (let tx = 0; tx <= 2; tx++) tiles.set(`${tx},${ty}`, TILES.GRASS);
  }
  const chains = collectGrassShoreChains(
    {
      tileAt: (tx, ty) => tiles.get(`${tx},${ty}`),
      openSeaAt: (tx, ty) => tiles.get(`${tx},${ty}`) === TILES.WATER,
    },
    -2,
    -2,
    4,
    4
  );
  assert.equal(chains.length, 1);
  assert.equal(chains[0].closed, true);
  assert.equal(chains[0].points.length, chains[0].land.length);
  assert.equal(chains[0].tiles.length, chains[0].land.length);
});

test('a grass sea shore does not collect the river edge beside it', () => {
  const tiles = new Map<string, number>();
  tiles.set('0,0', TILES.GRASS);
  tiles.set('1,0', TILES.WATER);
  tiles.set('0,1', TILES.WATER);
  const lookup = {
    tileAt: (tx: number, ty: number) => tiles.get(`${tx},${ty}`),
    openSeaAt: (tx: number, ty: number) => tx === 0 && ty === 1,
  };
  const chains = collectGrassShoreChains(lookup, 0, 0, 0, 0);
  assert.equal(chains.length, 1);
  assert.equal(chains[0].closed, false);
  assert.equal(chains[0].sea.every(Boolean), true);
  assert.equal(chains[0].points.length, 2);
});

test('smoothing a stepped shore cuts the sharpest corner', () => {
  const stepped = [
    { x: 0, y: 0 },
    { x: 32, y: 16 },
    { x: 32, y: 48 },
    { x: 64, y: 64 },
  ];
  const smoothed = smoothShoreChain(resampleShoreChain(stepped, false, 8), false, 6);
  assert.deepEqual(smoothed[0], stepped[0]);
  assert.deepEqual(smoothed[smoothed.length - 1], stepped[stepped.length - 1]);
  const turn = (pts: { x: number; y: number }[]) => {
    let sharpest = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      const ax = pts[i].x - pts[i - 1].x;
      const ay = pts[i].y - pts[i - 1].y;
      const bx = pts[i + 1].x - pts[i].x;
      const by = pts[i + 1].y - pts[i].y;
      const cross = Math.abs(ax * by - ay * bx);
      const denom = Math.hypot(ax, ay) * Math.hypot(bx, by) || 1;
      sharpest = Math.max(sharpest, cross / denom);
    }
    return sharpest;
  };
  assert.ok(turn(smoothed) < turn(stepped));
  const sampled = resampleShoreChain(stepped, false, 8);
  const eased = easeShoreEnds(sampled, smoothed, false, 3);
  assert.deepEqual(eased[0], stepped[0]);
  assert.deepEqual(eased[eased.length - 1], stepped[stepped.length - 1]);
  assert.ok(sampled.length > stepped.length);
  assert.deepEqual(sampled[0], stepped[0]);
  assert.deepEqual(sampled[sampled.length - 1], stepped[stepped.length - 1]);
});

test('smoothing flattens a repeating shore stair', () => {
  const stair: { x: number; y: number }[] = [];
  for (let i = 0; i <= 8; i++) {
    stair.push({ x: i * 32, y: i % 2 === 0 ? 0 : 16 });
  }
  const sampled = resampleShoreChain(stair, false, 8);
  const smoothed = smoothShoreChain(sampled, false, 7);
  const span = (pts: { x: number; y: number }[]) => {
    let min = Infinity;
    let max = -Infinity;
    for (let i = 2; i < pts.length - 2; i++) {
      min = Math.min(min, pts[i].y);
      max = Math.max(max, pts[i].y);
    }
    return max - min;
  };
  assert.ok(span(smoothed) < span(sampled) * 0.45);
});

test('a free grass shore end can leave the diamond corner', () => {
  const stair: { x: number; y: number }[] = [];
  for (let i = 0; i <= 6; i++) {
    stair.push({ x: i * 32, y: i % 2 === 0 ? 0 : 16 });
  }
  const sampled = resampleShoreChain(stair, false, 8);
  const pinned = smoothShoreChain(sampled, false, 8, { start: true, end: true });
  const free = smoothShoreChain(sampled, false, 8, { start: false, end: false });
  assert.deepEqual(pinned[0], sampled[0]);
  assert.notDeepEqual(free[0], sampled[0]);
});

test('a river-mouth grass shore stays unpinned, while a dock shore stays pinned', () => {
  const mouth = new Map<string, number>([
    ['0,0', TILES.GRASS],
    ['1,0', TILES.WATER],
    ['0,1', TILES.WATER],
    ['-1,0', TILES.GRASS],
    ['0,-1', TILES.GRASS],
  ]);
  const mouthChains = collectGrassShoreChains(
    {
      tileAt: (tx, ty) => mouth.get(`${tx},${ty}`),
      openSeaAt: (tx, ty) => tx === 1 && ty === 0,
    },
    -1,
    -1,
    1,
    1
  );
  assert.equal(mouthChains.length, 1);
  const mouthPins = grassShoreEndPins(
    {
      tileAt: (tx, ty) => mouth.get(`${tx},${ty}`),
      openSeaAt: (tx, ty) => tx === 1 && ty === 0,
    },
    mouthChains[0]
  );
  assert.equal(mouthPins.start, false);
  assert.equal(mouthPins.end, false);

  const dock = new Map<string, number>([
    ['0,0', TILES.GRASS],
    ['1,0', TILES.DOCK],
    ['0,1', TILES.WATER],
    ['1,1', TILES.WATER],
    ['-1,0', TILES.GRASS],
    ['0,-1', TILES.GRASS],
  ]);
  const dockLookup = {
    tileAt: (tx: number, ty: number) => dock.get(`${tx},${ty}`),
    openSeaAt: (tx: number, ty: number) => dock.get(`${tx},${ty}`) === TILES.WATER,
  };
  const dockChains = collectGrassShoreChains(dockLookup, -1, -1, 1, 1);
  assert.equal(dockChains.length, 1);
  const dockPins = grassShoreEndPins(dockLookup, dockChains[0]);
  assert.equal(dockPins.start || dockPins.end, true);
});
