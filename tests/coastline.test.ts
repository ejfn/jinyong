import test from 'node:test';
import assert from 'node:assert/strict';
import { OVERWORLD_SIZE, TILES } from '../src/core/constants.ts';
import { MAINLAND_HARBORS, OVERWORLD_GRID } from '../src/data/overworld.ts';
import { tileToScreen } from '../src/core/iso.ts';
import {
  buildCoastalTreeOffsetMap,
  buildEastSeaMask,
  buildTaihuLakeMask,
  extractSmoothCoastData,
  extractSmoothRiverPaths,
  resolveCoastalTreeOffset,
  sliceContourForRect,
  sliceRiverForRect,
} from '../src/render/coastline.ts';

test('buildEastSeaMask isolates East Sea and excludes Taihu Lake and rivers', () => {
  const mask = buildEastSeaMask(OVERWORLD_GRID);

  // Taihu Lake surrounding Yanziwu must remain excluded (0)
  assert.equal(OVERWORLD_GRID[73][70], TILES.WATER);
  assert.equal(mask[73 * OVERWORLD_SIZE + 70], 0);
  assert.equal(mask[70 * OVERWORLD_SIZE + 73], 0);
  assert.equal(mask[74 * OVERWORLD_SIZE + 71], 0);

  // Yellow & Yangtze inland river cells must remain excluded (0)
  for (let x = 35; x < 65; x++) {
    for (let y = 35; y < 75; y++) {
      if (y >= 68 && y <= 78 && x >= 68 && x <= 78) continue;
      if (OVERWORLD_GRID[y][x] === TILES.WATER) {
        assert.equal(mask[y * OVERWORLD_SIZE + x], 0, `river tile (${x},${y}) should not be East Sea`);
      }
    }
  }

  // Open East Sea and island perimeter water must be marked (1)
  assert.equal(mask[50 * OVERWORLD_SIZE + 95], 1);
  assert.equal(mask[65 * OVERWORLD_SIZE + 95], 1);
  assert.equal(mask[64 * OVERWORLD_SIZE + 100], 0);
});

test('extractSmoothCoastData classifies all #244 terrain types and stays faithful to grid', () => {
  const mask = buildEastSeaMask(OVERWORLD_GRID);
  const data = extractSmoothCoastData(OVERWORLD_GRID, mask);

  assert.equal(data.contours.length, 7);
  const openChains = data.contours.filter((c) => !c.closed);
  const closedLoops = data.contours.filter((c) => c.closed);
  assert.equal(openChains.length, 1);
  assert.equal(closedLoops.length, 6);

  for (const c of data.contours) {
    assert.ok(c.points.length >= 20);
    assert.ok(Number.isFinite(c.minSx) && Number.isFinite(c.maxSx));
    assert.ok(Number.isFinite(c.minSy) && Number.isFinite(c.maxSy));
    assert.ok(c.landClipPoints.length >= c.points.length);

    for (const p of c.points) {
      assert.ok(Number.isFinite(p.sx) && Number.isFinite(p.sy));
      assert.ok(Number.isFinite(p.nx) && Number.isFinite(p.ny));
      assert.ok(p.bayFactor >= -1 && p.bayFactor <= 1);
      assert.ok(p.rawDist <= 0.55, `smoothed point drifted ${p.rawDist} tiles from grid boundary`);
      const sum =
        p.weights.grassBeach +
        p.weights.woodlandBeach +
        p.weights.snow +
        p.weights.mountain;
      assert.ok(Math.abs(sum - 1) < 1e-6, `weights should sum to 1, got ${sum}`);
      assert.ok(p.weights.snowMountain <= p.weights.mountain + 1e-6);
      assert.ok(p.weights.dock >= 0 && p.weights.dock <= 1);
      assert.ok(p.weights.riverMouth >= 0 && p.weights.riverMouth <= 1);
    }
  }

  const mainland = openChains[0];

  // Near every mainland harbor dock, dock weight should rise cleanly
  for (const [dx, dy] of MAINLAND_HARBORS) {
    const nearDock = mainland.points.some(
      (p) => Math.hypot(p.gx - dx, p.gy - dy) < 1.2 && p.weights.dock > 0.3
    );
    assert.ok(nearDock, `expected dock weight > 0.3 near harbor (${dx},${dy})`);
  }

  // River mouths (Yellow River 79,47 and Yangtze 78,70) must fully open (> 0.9)
  for (const [rx, ry] of [[79, 47], [78, 70]] as const) {
    const nearRiver = mainland.points.some(
      (p) => Math.hypot(p.gx - rx, p.gy - ry) < 1.0 && p.weights.riverMouth > 0.9
    );
    assert.ok(nearRiver, `expected riverMouth > 0.9 near (${rx},${ry})`);
  }

  // Coastal mountains on mainland (87,35 and 88,18)
  for (const [mx, my] of [[87, 35], [88, 18]] as const) {
    const nearMtn = mainland.points.some(
      (p) => Math.hypot(p.gx - mx, p.gy - my) < 1.5 && p.weights.mountain > 0.3
    );
    assert.ok(nearMtn, `expected mountain > 0.3 near (${mx},${my})`);
  }

  // Shenlong Island (bamboo) has strong woodlandBeach and zero snow
  const allPts = data.contours.flatMap((c) => c.points);
  assert.ok(
    allPts.some((p) => Math.hypot(p.gx - 102, p.gy - 40) < 5.5 && p.weights.woodlandBeach > 0.3),
    'expected woodlandBeach > 0.3 on Shenlong Island'
  );

  // Binghuo Island (snow + northern forest) stays pure snow with zero warm sand
  const binghuoPts = allPts.filter((p) => Math.hypot(p.gx - 104, p.gy - 20) < 5.5);
  assert.ok(binghuoPts.length > 0);
  assert.ok(
    binghuoPts.every((p) => p.weights.snow > 0.5 && p.weights.grassBeach < 0.05 && p.weights.woodlandBeach < 0.05),
    'Binghuo Island coast should classify as pure snow'
  );

  // LingShe Island has rocky mountain shore near (105, 49)
  assert.ok(
    allPts.some((p) => Math.hypot(p.gx - 105, p.gy - 49) < 1.5 && p.weights.mountain > 0.3),
    'expected mountain > 0.3 on LingShe Island near (105, 49)'
  );

  // Offshore shallow↔deep shelf contours: 1 mainland chain + 6 closed island rings
  assert.equal(data.shelfContours.length, 7);
  assert.equal(data.shelfContours.filter((c) => !c.closed).length, 1);
  assert.equal(data.shelfContours.filter((c) => c.closed).length, 6);
  for (const sc of data.shelfContours) {
    assert.ok(sc.points.length >= 20);
    assert.ok(Number.isFinite(sc.minSx) && Number.isFinite(sc.maxSx));
    assert.ok(Number.isFinite(sc.minSy) && Number.isFinite(sc.maxSy));
    for (const p of sc.points) {
      assert.ok(Number.isFinite(p.sx) && Number.isFinite(p.sy));
      assert.ok(Number.isFinite(p.nx) && Number.isFinite(p.ny));
    }
  }

  // Taihu Lake mask isolates lake water, fills enclosed Yanziwu island visually, and excludes narrow river mouths
  const taihu = buildTaihuLakeMask(OVERWORLD_GRID, mask);
  assert.equal(taihu[70 * OVERWORLD_SIZE + 73], 1);
  assert.equal(taihu[74 * OVERWORLD_SIZE + 71], 1);
  assert.equal(taihu[74 * OVERWORLD_SIZE + 73], 1); // Yanziwu footprint covered smoothly by lake water
  assert.equal(taihu[75 * OVERWORLD_SIZE + 73], 1); // South landing grass triangle covered smoothly
  assert.equal(taihu[70 * OVERWORLD_SIZE + 78], 0); // Yangtze/Taihu east estuary
  assert.equal(taihu[47 * OVERWORLD_SIZE + 79], 0); // Yellow River mouth

  // Taihu Lake produces 1 clean closed outer shoreline loop
  assert.equal(data.lakeContours.length, 1);
  assert.ok(data.lakeContours.every((c) => c.closed && c.points.length >= 20));
});

test('resolveCoastalTreeOffset clears or nudges shoreline trees and leaves inland trees intact', () => {
  const mask = buildEastSeaMask(OVERWORLD_GRID);
  const data = extractSmoothCoastData(OVERWORLD_GRID, mask);

  // Inland tree far from the East Sea must remain completely untouched
  const inland = tileToScreen(50, 50);
  assert.deepEqual(resolveCoastalTreeOffset(data, inland.sx, inland.sy), {
    skip: false,
    dx: 0,
    dy: 0,
  });

  // Water cell just off Shenlong Island should be skipped
  const offshore = tileToScreen(102, 45);
  assert.equal(resolveCoastalTreeOffset(data, offshore.sx, offshore.sy).skip, true);

  // Coastal forest/bamboo strip along mainland & Shenlong Island must skip or nudge inland
  let clearedOrNudged = 0;
  for (const [tx, ty] of [[79, 53], [79, 54], [79, 55], [102, 36], [102, 44], [105, 40]] as const) {
    const p = tileToScreen(tx, ty);
    const res = resolveCoastalTreeOffset(data, p.sx, p.sy);
    if (res.skip || res.dx !== 0 || res.dy !== 0) clearedOrNudged++;
  }
  assert.ok(clearedOrNudged >= 4, `expected coastal trees to be cleared or nudged, got ${clearedOrNudged}`);
});

test('sliceContourForRect rejects inland false positives and trims coastal runs', () => {
  const mask = buildEastSeaMask(OVERWORLD_GRID);
  const data = extractSmoothCoastData(OVERWORLD_GRID, mask);
  const mainland = data.contours.find((c) => !c.closed)!;

  // Inland chunk around (50,50) must return zero slices despite overlapping mainland AABB
  const inMin = tileToScreen(50, 59);
  const inMax = tileToScreen(59, 50);
  const inTop = tileToScreen(50, 50);
  const inBot = tileToScreen(59, 59);
  assert.deepEqual(
    sliceContourForRect(mainland, inMin.sx - 48, inTop.sy - 32, inMax.sx + 48, inBot.sy + 24, 64),
    []
  );

  // Coastal chunk around (80..89, 80..89) slices down from 1,200 points to a tiny local run
  const cMin = tileToScreen(80, 89);
  const cMax = tileToScreen(89, 80);
  const cTop = tileToScreen(80, 80);
  const cBot = tileToScreen(89, 89);
  const slices = sliceContourForRect(mainland, cMin.sx - 48, cTop.sy - 32, cMax.sx + 48, cBot.sy + 24, 64);
  assert.ok(slices.length >= 1);
  const slicedPts = slices.reduce((sum, s) => sum + s.points.length, 0);
  assert.ok(slicedPts < 150, `expected sliced mainland run < 150 pts, got ${slicedPts}`);
  assert.ok(slicedPts < mainland.points.length / 4);
});

test('buildCoastalTreeOffsetMap precomputes coastal offsets and omits inland tiles', () => {
  const sea = buildEastSeaMask(OVERWORLD_GRID);
  const taihu = buildTaihuLakeMask(OVERWORLD_GRID, sea);
  const data = extractSmoothCoastData(OVERWORLD_GRID, sea);
  const map = buildCoastalTreeOffsetMap(OVERWORLD_GRID, sea, taihu, data);

  assert.ok(map.size > 0);
  assert.equal(map.get(50 * OVERWORLD_SIZE + 50), undefined);
  for (const off of map.values()) {
    assert.ok(off.skip || off.dx !== 0 || off.dy !== 0);
  }
});

test('extractSmoothRiverPaths builds 3 smooth rivers with flared mouths and pinned bridges', () => {
  const sea = buildEastSeaMask(OVERWORLD_GRID);
  const taihu = buildTaihuLakeMask(OVERWORLD_GRID, sea);
  const rivers = extractSmoothRiverPaths(OVERWORLD_GRID, sea, taihu);
  assert.equal(rivers.length, 3);

  for (const rv of rivers) {
    assert.ok(rv.points.length >= 10);
    assert.ok(Number.isFinite(rv.minSx) && Number.isFinite(rv.maxSx));
    assert.ok(Number.isFinite(rv.minSy) && Number.isFinite(rv.maxSy));
    for (const p of rv.points) {
      assert.ok(Number.isFinite(p.sx) && Number.isFinite(p.sy));
      assert.ok(Number.isFinite(p.nx) && Number.isFinite(p.ny));
      assert.ok(p.halfWidth > 0);
      assert.ok(p.bankFactor >= 0 && p.bankFactor <= 1);
      assert.ok(p.bridgeMask >= 0 && p.bridgeMask <= 1);
    }
  }

  // Long rivers (Yellow River & Upper Yangtze) flare wider at their open mouths than mid-channel
  const longRivers = rivers.filter((rv) => !(rv.startOpen && rv.endOpen));
  assert.equal(longRivers.length, 2);
  for (const rv of longRivers) {
    const mid = rv.points[Math.floor(rv.points.length / 2)];
    const mouth = rv.endOpen ? rv.points[rv.points.length - 1] : rv.points[0];
    assert.ok(mouth.halfWidth > mid.halfWidth + 5, `expected flared mouth (${mouth.halfWidth}) > mid (${mid.halfWidth})`);
    assert.ok(mouth.bankFactor < 0.1, `expected riverbank dirt faded at mouth, got ${mouth.bankFactor}`);
  }

  // Every bridge tile must have a nearby river point with bridgeMask > 0.8
  for (const [bx, by] of [[68, 48], [50, 69], [65, 72]] as const) {
    const nearBridge = rivers.some((rv) =>
      rv.points.some((p) => Math.hypot(p.gx - bx, p.gy - by) < 0.45 && p.bridgeMask > 0.8)
    );
    assert.ok(nearBridge, `expected pinned bridge point near (${bx},${by})`);
  }

  // sliceRiverForRect rejects unrelated chunks
  const farMin = tileToScreen(10, 100);
  const farMax = tileToScreen(19, 90);
  assert.deepEqual(sliceRiverForRect(rivers[0], farMin.sx, farMax.sy, farMax.sx, farMin.sy, 64), []);

  // sliceRiverForRect preserves open-mouth flags on mouth chunks and clears them on inland chunks
  const yellow = rivers.find((rv) =>
    rv.points.some((p) => Math.hypot(p.gx - 79, p.gy - 47) < 0.6)
  )!;
  const mouthMin = tileToScreen(70, 49);
  const mouthMax = tileToScreen(79, 40);
  const mouthTop = tileToScreen(70, 40);
  const mouthBot = tileToScreen(79, 49);
  const mouthSlices = sliceRiverForRect(yellow, mouthMin.sx, mouthTop.sy, mouthMax.sx, mouthBot.sy, 64);
  assert.ok(mouthSlices.some((s) => s.endOpen), 'expected endOpen=true on Yellow River mouth chunk');

  const midMin = tileToScreen(40, 49);
  const midMax = tileToScreen(49, 40);
  const midTop = tileToScreen(40, 40);
  const midBot = tileToScreen(49, 49);
  const midSlices = sliceRiverForRect(yellow, midMin.sx, midTop.sy, midMax.sx, midBot.sy, 64);
  assert.ok(midSlices.length > 0 && midSlices.every((s) => !s.endOpen), 'expected endOpen=false on inland chunk');
});
