import type { Grid, TileId } from '../types.ts';
import { OVERWORLD_SIZE, TILES } from '../core/constants.ts';
import { tileToScreen } from '../core/iso.ts';
import { smoothNoise } from '../core/rng.ts';

export interface CoastTerrainWeights {
  grassBeach: number;
  woodlandBeach: number;
  snow: number;
  mountain: number;
  snowMountain: number;
  riverMouth: number;
  dock: number;
}

export interface CoastPoint {
  gx: number;
  gy: number;
  sx: number;
  sy: number;
  /** Outward (seaward) unit normal in screen space. */
  nx: number;
  ny: number;
  /** Signed local curvature: positive inside concave bays, negative on convex headlands (-1..1). */
  bayFactor: number;
  weights: CoastTerrainWeights;
  arcLen: number;
  /** Distance (in tiles) to the raw unsmoothed Marching Squares polyline. */
  rawDist: number;
}

export interface CoastContour {
  points: CoastPoint[];
  closed: boolean;
  minSx: number;
  maxSx: number;
  minSy: number;
  maxSy: number;
  landClipPoints: { sx: number; sy: number }[];
}

export interface RiverPoint {
  gx: number;
  gy: number;
  sx: number;
  sy: number;
  nx: number;
  ny: number;
  halfWidth: number;
  bankFactor: number;
  bridgeMask: number;
  arcLen: number;
}

export interface RiverPath {
  points: RiverPoint[];
  minSx: number;
  maxSx: number;
  minSy: number;
  maxSy: number;
  startOpen: boolean;
  endOpen: boolean;
}

export interface OverworldCoastData {
  contours: CoastContour[];
  shelfContours: CoastContour[];
  lakeContours: CoastContour[];
  riverPaths: RiverPath[];
}

function isPureWater(tile: TileId | undefined): boolean {
  return tile === TILES.WATER || tile === TILES.DEEP_WATER;
}

function isWaterConnected(tile: TileId | undefined): boolean {
  return (
    tile === TILES.WATER ||
    tile === TILES.DEEP_WATER ||
    tile === TILES.BRIDGE ||
    tile === TILES.DOCK
  );
}

/** Pure headless twin of tiles.ts isNarrowRiverChannel so coastline.ts stays asset-free for Node tests. */
function isNarrowRiverAt(grid: Grid, x: number, y: number): boolean {
  const n = grid[y - 1]?.[x];
  const s = grid[y + 1]?.[x];
  const e = grid[y]?.[x + 1];
  const w = grid[y]?.[x - 1];
  if (n === undefined || s === undefined || e === undefined || w === undefined) {
    return false;
  }
  const hasN = isWaterConnected(n);
  const hasS = isWaterConnected(s);
  const hasE = isWaterConnected(e);
  const hasW = isWaterConnected(w);
  const count = (hasN ? 1 : 0) + (hasS ? 1 : 0) + (hasE ? 1 : 0) + (hasW ? 1 : 0);
  if (count <= 1) return true;
  if (count === 2) {
    if ((hasN && hasS) || (hasE && hasW)) return true;
    if (hasN && hasE) return !isWaterConnected(grid[y - 1]?.[x + 1]);
    if (hasN && hasW) return !isWaterConnected(grid[y - 1]?.[x - 1]);
    if (hasS && hasE) return !isWaterConnected(grid[y + 1]?.[x + 1]);
    if (hasS && hasW) return !isWaterConnected(grid[y + 1]?.[x - 1]);
  }
  return false;
}

/**
 * Flood-fill from the eastern ocean border and all deep-water cells across non-river water.
 * Keeps inland rivers and Taihu Lake cleanly at 0 so only the East Sea and islands are smoothed.
 */
export function buildEastSeaMask(grid: Grid): Uint8Array {
  const h = grid.length;
  const w = h > 0 ? grid[0].length : 0;
  const mask = new Uint8Array(w * h);
  if (w === 0 || h === 0) return mask;

  const queue: number[] = [];
  const trySeed = (x: number, y: number): void => {
    const idx = y * w + x;
    if (mask[idx]) return;
    const t = grid[y][x];
    if (!isPureWater(t)) return;
    mask[idx] = 1;
    queue.push(idx);
  };

  for (let y = 0; y < h; y++) {
    trySeed(w - 1, y);
    for (let x = 0; x < w; x++) {
      if (grid[y][x] === TILES.DEEP_WATER) {
        trySeed(x, y);
      }
    }
  }

  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    const cx = idx % w;
    const cy = (idx - cx) / w;
    const neighbors: [number, number][] = [
      [cx + 1, cy],
      [cx - 1, cy],
      [cx, cy + 1],
      [cx, cy - 1],
    ];
    for (const [nx, ny] of neighbors) {
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const nIdx = ny * w + nx;
      if (mask[nIdx]) continue;
      const t = grid[ny][nx];
      if (!isPureWater(t)) continue;
      if (t !== TILES.DEEP_WATER && isNarrowRiverAt(grid, nx, ny)) continue;
      mask[nIdx] = 1;
      queue.push(nIdx);
    }
  }

  return mask;
}

type Vec2 = { x: number; y: number };
type Segment = { a: Vec2; b: Vec2 };

function ptKey(p: Vec2): string {
  return `${Math.round(p.x * 2)},${Math.round(p.y * 2)}`;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function clampOffset(p: Vec2, origin: Vec2, maxDist: number): Vec2 {
  const dx = p.x - origin.x;
  const dy = p.y - origin.y;
  const d = Math.hypot(dx, dy);
  if (d <= maxDist || d === 0) return p;
  const s = maxDist / d;
  return { x: origin.x + dx * s, y: origin.y + dy * s };
}

function taubinStep(
  pts: Vec2[],
  rawPts: Vec2[],
  attens: number[],
  closed: boolean,
  factor: number,
  maxOffset: number
): Vec2[] {
  const n = pts.length;
  const out: Vec2[] = new Array(n);
  for (let i = 0; i < n; i++) {
    if (!closed && (i === 0 || i === n - 1)) {
      out[i] = pts[i];
      continue;
    }
    const prev = pts[(i - 1 + n) % n];
    const next = pts[(i + 1) % n];
    const cur = pts[i];
    const avgX = 0.5 * (prev.x + next.x);
    const avgY = 0.5 * (prev.y + next.y);
    const k = factor * attens[i];
    const moved = {
      x: cur.x + k * (avgX - cur.x),
      y: cur.y + k * (avgY - cur.y),
    };
    out[i] = clampOffset(moved, rawPts[i], maxOffset);
  }
  return out;
}

function chaikinPass(pts: Vec2[], closed: boolean): Vec2[] {
  if (pts.length < 2) return pts.slice();
  const out: Vec2[] = [];
  if (!closed) {
    out.push({ x: pts[0].x, y: pts[0].y });
  }
  const segCount = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < segCount; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    out.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 });
    out.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
  }
  if (!closed) {
    const last = pts[pts.length - 1];
    out.push({ x: last.x, y: last.y });
  }
  return out;
}

function nearestDockDistance(grid: Grid, gx: number, gy: number): number {
  const h = grid.length;
  const w = h > 0 ? grid[0].length : 0;
  let minD = Infinity;
  const minX = Math.max(0, Math.floor(gx) - 2);
  const maxX = Math.min(w - 1, Math.ceil(gx) + 2);
  const minY = Math.max(0, Math.floor(gy) - 2);
  const maxY = Math.min(h - 1, Math.ceil(gy) + 2);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (grid[y][x] === TILES.DOCK) {
        const d = Math.hypot(x - gx, y - gy);
        if (d < minD) minD = d;
      }
    }
  }
  return minD;
}

function minDistanceToPolyline(p: Vec2, poly: Vec2[]): number {
  let minSq = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const dx = p.x - poly[i].x;
    const dy = p.y - poly[i].y;
    const dSq = dx * dx + dy * dy;
    if (dSq < minSq) minSq = dSq;
  }
  return Math.sqrt(minSq);
}

function isSnowZoneTile(grid: Grid, x: number, y: number): boolean {
  if (y < 24) return true;
  let snowCount = 0;
  if (grid[y - 1]?.[x] === TILES.SNOW) snowCount++;
  if (grid[y + 1]?.[x] === TILES.SNOW) snowCount++;
  if (grid[y]?.[x + 1] === TILES.SNOW) snowCount++;
  if (grid[y]?.[x - 1] === TILES.SNOW) snowCount++;
  return snowCount >= 2;
}

/**
 * Marks inland wide lake water (Taihu Lake surrounding Yanziwu), excluding both the East Sea
 * and narrow river channels so rivers keep their existing organic banks until handled separately.
 */
export function buildTaihuLakeMask(grid: Grid, eastSeaMask: Uint8Array): Uint8Array {
  const h = grid.length;
  const w = h > 0 ? grid[0].length : 0;
  const mask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (eastSeaMask[y * w + x] === 1) continue;
      if (grid[y][x] !== TILES.WATER) continue;
      if (isNarrowRiverAt(grid, x, y)) continue;
      mask[y * w + x] = 1;
    }
  }
  if (w === 0 || h === 0) return mask;

  // Fill enclosed interior lake island pockets (Yanziwu's footprint + south landing) so continuous
  // lake water sits cleanly beneath yanziwu.png's own stone base, lotus pond, and pier.
  const exterior = new Uint8Array(w * h);
  const queue: number[] = [];
  const trySeed = (x: number, y: number): void => {
    const idx = y * w + x;
    if (mask[idx] === 1 || exterior[idx] === 1) return;
    exterior[idx] = 1;
    queue.push(idx);
  };
  for (let x = 0; x < w; x++) {
    trySeed(x, 0);
    trySeed(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    trySeed(0, y);
    trySeed(w - 1, y);
  }
  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    const cx = idx % w;
    const cy = (idx - cx) / w;
    if (cx > 0) trySeed(cx - 1, cy);
    if (cx < w - 1) trySeed(cx + 1, cy);
    if (cy > 0) trySeed(cx, cy - 1);
    if (cy < h - 1) trySeed(cx, cy + 1);
  }
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] === 0 && exterior[i] === 0) {
      mask[i] = 1;
    }
  }
  return mask;
}

function computeTerrainWeights(
  grid: Grid,
  eastSeaMask: Uint8Array,
  gx: number,
  gy: number,
  taihuMask?: Uint8Array
): CoastTerrainWeights {
  const h = grid.length;
  const w = h > 0 ? grid[0].length : 0;
  const minX = Math.max(0, Math.floor(gx) - 2);
  const maxX = Math.min(w - 1, Math.ceil(gx) + 2);
  const minY = Math.max(0, Math.floor(gy) - 2);
  const maxY = Math.min(h - 1, Math.ceil(gy) + 2);

  let grassBeach = 0;
  let woodlandBeach = 0;
  let snow = 0;
  let mountain = 0;
  let snowMountain = 0;
  let minDockDist = Infinity;
  let minRiverDist = Infinity;

  const radius = 1.45;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (eastSeaMask[y * w + x] === 1) continue;
      const dist = Math.hypot(x - gx, y - gy);
      const t = grid[y][x];
      if (t === TILES.DOCK && dist < minDockDist) {
        minDockDist = dist;
      }
      if (
        (t === TILES.WATER || t === TILES.DEEP_WATER || t === TILES.BRIDGE) &&
        (!taihuMask || taihuMask[y * w + x] === 0) &&
        dist < minRiverDist
      ) {
        minRiverDist = dist;
      }
      if (dist > radius) continue;
      const weight = 1 / (0.18 + dist * dist);
      switch (t) {
        case TILES.GRASS:
        case TILES.FLOWER:
        case TILES.DESERT:
          grassBeach += weight;
          break;
        case TILES.FOREST:
          if (isSnowZoneTile(grid, x, y)) {
            snow += weight;
          } else {
            woodlandBeach += weight;
          }
          break;
        case TILES.BAMBOO:
        case TILES.PEACH_TREE:
          woodlandBeach += weight;
          break;
        case TILES.SNOW:
          snow += weight;
          break;
        case TILES.MOUNTAIN:
          mountain += weight;
          if (isSnowZoneTile(grid, x, y)) {
            snowMountain += weight;
          }
          break;
        case TILES.WATER:
        case TILES.DEEP_WATER:
        case TILES.BRIDGE:
        case TILES.DOCK:
        case TILES.ROAD:
        case TILES.LANDMARK:
          break;
        default:
          grassBeach += weight * 0.5;
          break;
      }
    }
  }

  const total = grassBeach + woodlandBeach + snow + mountain;
  if (total > 0) {
    grassBeach /= total;
    woodlandBeach /= total;
    snow /= total;
    mountain /= total;
    snowMountain /= total;
  } else {
    grassBeach = 1;
  }

  // Smooth attenuation around harbor docks and river mouths (full cutout across the 1-tile mouth)
  const dock = minDockDist === Infinity ? 0 : clamp01(1 - (minDockDist - 0.5) / 0.85);
  const riverMouth = minRiverDist === Infinity ? 0 : clamp01(1 - (minRiverDist - 0.85) / 0.75);

  return { grassBeach, woodlandBeach, snow, mountain, snowMountain, riverMouth, dock };
}

function stitchSegments(segments: Segment[]): { pts: Vec2[]; closed: boolean }[] {
  const byStart = new Map<string, number[]>();
  const hasIncoming = new Set<string>();
  for (let i = 0; i < segments.length; i++) {
    const k = ptKey(segments[i].a);
    const list = byStart.get(k);
    if (list) list.push(i);
    else byStart.set(k, [i]);
    hasIncoming.add(ptKey(segments[i].b));
  }

  const used = new Uint8Array(segments.length);
  const chains: { pts: Vec2[]; closed: boolean }[] = [];

  const trace = (startIdx: number): { pts: Vec2[]; closed: boolean } => {
    const seg = segments[startIdx];
    used[startIdx] = 1;
    const pts: Vec2[] = [seg.a, seg.b];
    const startKey = ptKey(seg.a);
    let cur = seg.b;
    while (true) {
      const ck = ptKey(cur);
      if (ck === startKey) {
        pts.pop();
        return { pts, closed: true };
      }
      const nextList = byStart.get(ck);
      if (!nextList) return { pts, closed: false };
      let nextIdx = -1;
      for (const candidate of nextList) {
        if (!used[candidate]) {
          nextIdx = candidate;
          break;
        }
      }
      if (nextIdx === -1) return { pts, closed: false };
      used[nextIdx] = 1;
      cur = segments[nextIdx].b;
      pts.push(cur);
    }
  };

  // Trace open chains first (e.g. mainland coastline entering top and exiting bottom border)
  for (let i = 0; i < segments.length; i++) {
    if (used[i]) continue;
    if (!hasIncoming.has(ptKey(segments[i].a))) {
      chains.push(trace(i));
    }
  }
  // Then trace remaining closed loops (islands)
  for (let i = 0; i < segments.length; i++) {
    if (used[i]) continue;
    chains.push(trace(i));
  }

  return chains;
}

function extractContoursFromField(
  grid: Grid,
  eastSeaMask: Uint8Array,
  isInside: (x: number, y: number) => number,
  pinToDocks: boolean,
  maxOffset: number,
  taihuMask?: Uint8Array,
  taubinPasses = 8,
  organicLakeShape = false
): CoastContour[] {
  const h = grid.length;
  const w = h > 0 ? grid[0].length : 0;
  if (w === 0 || h === 0) return [];

  const segments: Segment[] = [];
  for (let iy = -1; iy < h; iy++) {
    for (let ix = -1; ix < w; ix++) {
      const v0 = isInside(ix, iy);
      const v1 = isInside(ix + 1, iy);
      const v2 = isInside(ix + 1, iy + 1);
      const v3 = isInside(ix, iy + 1);
      const mask = (v0 << 3) | (v1 << 2) | (v2 << 1) | v3;
      if (mask === 0 || mask === 15) continue;

      const top: Vec2 = { x: ix + 0.5, y: iy };
      const right: Vec2 = { x: ix + 1, y: iy + 0.5 };
      const bottom: Vec2 = { x: ix + 0.5, y: iy + 1 };
      const left: Vec2 = { x: ix, y: iy + 0.5 };

      // Directed edges keeping interior on the RIGHT side (orientation-preserving into iso screen space)
      switch (mask) {
        case 1: segments.push({ a: left, b: bottom }); break;
        case 2: segments.push({ a: bottom, b: right }); break;
        case 3: segments.push({ a: left, b: right }); break;
        case 4: segments.push({ a: right, b: top }); break;
        case 5:
          segments.push({ a: right, b: top });
          segments.push({ a: left, b: bottom });
          break;
        case 6: segments.push({ a: bottom, b: top }); break;
        case 7: segments.push({ a: left, b: top }); break;
        case 8: segments.push({ a: top, b: left }); break;
        case 9: segments.push({ a: top, b: bottom }); break;
        case 10:
          segments.push({ a: top, b: left });
          segments.push({ a: bottom, b: right });
          break;
        case 11: segments.push({ a: top, b: right }); break;
        case 12: segments.push({ a: right, b: left }); break;
        case 13: segments.push({ a: right, b: bottom }); break;
        case 14: segments.push({ a: bottom, b: left }); break;
        default: break;
      }
    }
  }

  const rawChains = stitchSegments(segments);
  const contours: CoastContour[] = [];

  for (const chain of rawChains) {
    if (chain.pts.length < 3) continue;

    const rawPts = chain.pts.map((p) => ({ x: p.x, y: p.y }));
    const attens = pinToDocks
      ? rawPts.map((p) => {
          const dockDist = nearestDockDistance(grid, p.x, p.y);
          return dockDist === Infinity ? 1 : clamp01((dockDist - 0.55) / 0.85);
        })
      : rawPts.map(() => 1);

    // Shrink-free Taubin smoothing relaxes 1-tile staircase ripples into long sweeping arcs
    let relaxed = rawPts.slice();
    for (let pass = 0; pass < taubinPasses; pass++) {
      relaxed = taubinStep(relaxed, rawPts, attens, chain.closed, 0.5, maxOffset);
      relaxed = taubinStep(relaxed, rawPts, attens, chain.closed, -0.52, maxOffset);
    }

    // Break Taihu Lake's circular bowl silhouette into natural asymmetric Jiangnan coves & promontories
    if (organicLakeShape && chain.closed && relaxed.length >= 6) {
      let cx = 0;
      let cy = 0;
      for (const p of relaxed) {
        cx += p.x;
        cy += p.y;
      }
      cx /= relaxed.length;
      cy /= relaxed.length;
      relaxed = relaxed.map((p, i) => {
        const dx = p.x - cx;
        const dy = p.y - cy;
        const r = Math.hypot(dx, dy) || 1;
        const theta = Math.atan2(dy, dx);
        let delta =
          0.48 * Math.sin(3 * theta + 0.35) +
          0.34 * Math.cos(4 * theta - 0.65) +
          0.24 * Math.sin(6 * theta + 0.9);
        const w = computeTerrainWeights(grid, eastSeaMask, p.x, p.y, taihuMask);
        delta *= attens[i] * (1 - w.riverMouth);
        // Protect the narrow SE land spit separating Taihu Lake from the East Sea
        if (p.x > 74.8 && p.y > 71.0) {
          delta = Math.min(delta, 0.08);
        }
        if (delta < -0.72) delta = -0.72;
        if (delta > 0.52) delta = 0.52;
        return { x: p.x + (dx / r) * delta, y: p.y + (dy / r) * delta };
      });
    }

    // 2 Chaikin corner-cutting passes give clean C1 curvature with zero sine-wave snake ripples
    const smoothed = chaikinPass(chaikinPass(relaxed, chain.closed), chain.closed);

    const points: CoastPoint[] = [];
    let arcLen = 0;
    let minSx = Infinity;
    let maxSx = -Infinity;
    let minSy = Infinity;
    let maxSy = -Infinity;

    for (let i = 0; i < smoothed.length; i++) {
      const p = smoothed[i];
      const sp = tileToScreen(p.x, p.y);
      if (i > 0) {
        const prev = points[i - 1];
        arcLen += Math.hypot(sp.sx - prev.sx, sp.sy - prev.sy);
      }
      if (sp.sx < minSx) minSx = sp.sx;
      if (sp.sx > maxSx) maxSx = sp.sx;
      if (sp.sy < minSy) minSy = sp.sy;
      if (sp.sy > maxSy) maxSy = sp.sy;
      points.push({
        gx: p.x,
        gy: p.y,
        sx: sp.sx,
        sy: sp.sy,
        nx: 0,
        ny: 0,
        bayFactor: 0,
        weights: computeTerrainWeights(grid, eastSeaMask, p.x, p.y, taihuMask),
        arcLen,
        rawDist: minDistanceToPolyline(p, rawPts),
      });
    }

    // Smooth outward (seaward) screen-space normals + signed local bay/headland curvature
    const n = points.length;
    for (let i = 0; i < n; i++) {
      const prev = chain.closed ? points[(i - 1 + n) % n] : points[Math.max(0, i - 1)];
      const next = chain.closed ? points[(i + 1) % n] : points[Math.min(n - 1, i + 1)];
      const tx = next.sx - prev.sx;
      const ty = next.sy - prev.sy;
      const len = Math.hypot(tx, ty) || 1;
      // Interior is on the RIGHT; LEFT (ty, -tx) points outward/seaward in y-down screen space
      points[i].nx = ty / len;
      points[i].ny = -tx / len;
    }

    const curvSpan = Math.min(4, Math.floor(n / 4));
    for (let i = 0; i < n; i++) {
      const p = points[i];
      const a = chain.closed ? points[(i - curvSpan + n) % n] : points[Math.max(0, i - curvSpan)];
      const b = chain.closed ? points[(i + curvSpan) % n] : points[Math.min(n - 1, i + curvSpan)];
      const chordLen = Math.hypot(b.sx - a.sx, b.sy - a.sy);
      if (chordLen < 1) {
        p.bayFactor = 0;
        continue;
      }
      const midX = 0.5 * (a.sx + b.sx);
      const midY = 0.5 * (a.sy + b.sy);
      const dot = (midX - p.sx) * p.nx + (midY - p.sy) * p.ny;
      const rawBay = (dot / chordLen) * 3.0;
      p.bayFactor = rawBay < -1 ? -1 : rawBay > 1 ? 1 : rawBay;
    }

    let landClipPoints: { sx: number; sy: number }[];
    if (chain.closed) {
      landClipPoints = points.map((p) => ({ sx: p.sx, sy: p.sy }));
    } else {
      const start = points[0];
      const end = points[points.length - 1];
      const pad = 6;
      if (start.gy > end.gy) {
        landClipPoints = [
          ...points.map((p) => ({ sx: p.sx, sy: p.sy })),
          tileToScreen(end.gx, -pad),
          tileToScreen(-pad, -pad),
          tileToScreen(-pad, h + pad),
          tileToScreen(start.gx, h + pad),
        ];
      } else {
        landClipPoints = [
          ...points.map((p) => ({ sx: p.sx, sy: p.sy })),
          tileToScreen(end.gx, h + pad),
          tileToScreen(-pad, h + pad),
          tileToScreen(-pad, -pad),
          tileToScreen(start.gx, -pad),
        ];
      }
    }

    contours.push({
      points,
      closed: chain.closed,
      minSx,
      maxSx,
      minSy,
      maxSy,
      landClipPoints,
    });
  }

  return contours;
}

/**
 * Extracts smooth, non-wavy Marching Squares + Taubin + Chaikin coastline contours separating
 * land (and rivers/Taihu) from the East Sea, plus offshore shallow↔deep water shelf contours.
 * Winding keeps land/shallow on the RIGHT side of each segment.
 */
export function extractSmoothCoastData(
  grid: Grid,
  eastSeaMask: Uint8Array
): OverworldCoastData {
  const h = grid.length;
  const w = h > 0 ? grid[0].length : 0;
  if (w === 0 || h === 0) return { contours: [], shelfContours: [], lakeContours: [], riverPaths: [] };

  const taihuMask = buildTaihuLakeMask(grid, eastSeaMask);

  const isLand = (x: number, y: number): number => {
    if (x < 0) return 1;
    if (x >= w) return 0;
    const cy = y < 0 ? 0 : y >= h ? h - 1 : y;
    return eastSeaMask[cy * w + x] === 1 ? 0 : 1;
  };

  const isShallowOrLand = (x: number, y: number): number => {
    if (x < 0) return 1;
    if (x >= w) return 0;
    const cy = y < 0 ? 0 : y >= h ? h - 1 : y;
    return eastSeaMask[cy * w + x] === 0 || grid[cy][x] !== TILES.DEEP_WATER ? 1 : 0;
  };

  const isLakeWater = (x: number, y: number): number => {
    if (x < 0 || y < 0 || x >= w || y >= h) return 0;
    return taihuMask[y * w + x] === 1 ? 1 : 0;
  };

  return {
    contours: extractContoursFromField(grid, eastSeaMask, isLand, true, 0.44, taihuMask),
    shelfContours: extractContoursFromField(grid, eastSeaMask, isShallowOrLand, false, 0.45, taihuMask),
    lakeContours: extractContoursFromField(grid, eastSeaMask, isLakeWater, true, 0.42, taihuMask, 4, true),
    riverPaths: extractSmoothRiverPaths(grid, eastSeaMask, taihuMask),
  };
}

/**
 * Extracts continuous Taubin+Chaikin spline paths for inland narrow rivers (including bridges
 * and the Taihu-to-East-Sea estuary), flaring open mouths seamlessly into lakes and seas.
 */
export function extractSmoothRiverPaths(
  grid: Grid,
  eastSeaMask: Uint8Array,
  taihuMask: Uint8Array
): RiverPath[] {
  const h = grid.length;
  const w = h > 0 ? grid[0].length : 0;
  if (w === 0 || h === 0) return [];

  const isWide = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    const idx = y * w + x;
    return eastSeaMask[idx] === 1 || taihuMask[idx] === 1;
  };

  const isRiver = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    const t = grid[y][x];
    if (t === TILES.BRIDGE) return true;
    const idx = y * w + x;
    return t === TILES.WATER && eastSeaMask[idx] === 0 && taihuMask[idx] === 0;
  };

  const bridges: { x: number; y: number }[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (grid[y][x] === TILES.BRIDGE) bridges.push({ x, y });
    }
  }

  const visited = new Uint8Array(w * h);
  const paths: RiverPath[] = [];
  const dirs: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  for (let sy = 0; sy < h; sy++) {
    for (let sx = 0; sx < w; sx++) {
      if (!isRiver(sx, sy) || visited[sy * w + sx]) continue;
      const queue: [number, number][] = [[sx, sy]];
      visited[sy * w + sx] = 1;
      const cells: [number, number][] = [];
      const cellSet = new Set<number>();
      let qh = 0;
      while (qh < queue.length) {
        const [cx, cy] = queue[qh++];
        cells.push([cx, cy]);
        cellSet.add(cy * w + cx);
        for (const [dx, dy] of dirs) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (!isRiver(nx, ny)) continue;
          const nIdx = ny * w + nx;
          if (visited[nIdx]) continue;
          visited[nIdx] = 1;
          queue.push([nx, ny]);
        }
      }

      let rawPts: Vec2[] = [];
      let pinned: boolean[] = [];
      let startOpen = false;
      let endOpen = false;

      if (cells.length === 1) {
        // Short 1-tile estuary channel (e.g. Taihu (77,70) <-> (78,70) <-> East Sea (79,70))
        const [ex, ey] = cells[0];
        const openDirs = dirs.filter(([dx, dy]) => isWide(ex + dx, ey + dy));
        if (openDirs.length >= 2) {
          // Order west-to-east if horizontal
          openDirs.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
          const [d1x, d1y] = openDirs[0];
          const [d2x, d2y] = openDirs[openDirs.length - 1];
          rawPts = [
            { x: ex + d1x * 1.15, y: ey + d1y * 1.15 },
            { x: ex + d1x * 0.55, y: ey + d1y * 0.55 },
            { x: ex, y: ey },
            { x: ex + d2x * 0.55, y: ey + d2y * 0.55 },
            { x: ex + d2x * 1.15, y: ey + d2y * 1.15 },
          ];
          pinned = [true, true, true, true, true];
          startOpen = true;
          endOpen = true;
        } else {
          continue;
        }
      } else {
        // Find west-most degree-1 endpoint and walk linearly through the component
        const endpoints = cells.filter(([cx, cy]) => {
          let deg = 0;
          for (const [dx, dy] of dirs) {
            if (cellSet.has((cy + dy) * w + (cx + dx))) deg++;
          }
          return deg <= 1;
        });
        endpoints.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        const startCell = endpoints[0] || cells[0];
        const ordered: [number, number][] = [startCell];
        const seen = new Set<number>([startCell[1] * w + startCell[0]]);
        let cur = startCell;
        while (true) {
          let nextCell: [number, number] | null = null;
          for (const [dx, dy] of dirs) {
            const nx = cur[0] + dx;
            const ny = cur[1] + dy;
            const nIdx = ny * w + nx;
            if (cellSet.has(nIdx) && !seen.has(nIdx)) {
              nextCell = [nx, ny];
              break;
            }
          }
          if (!nextCell) break;
          seen.add(nextCell[1] * w + nextCell[0]);
          ordered.push(nextCell);
          cur = nextCell;
        }

        // Order west-to-east consistently
        if (ordered[0][0] > ordered[ordered.length - 1][0]) {
          ordered.reverse();
        }

        const first = ordered[0];
        const last = ordered[ordered.length - 1];
        const startWide = dirs.find(([dx, dy]) => isWide(first[0] + dx, first[1] + dy));
        const endWide = dirs.find(([dx, dy]) => isWide(last[0] + dx, last[1] + dy));

        if (startWide) {
          const [wx, wy] = [first[0] + startWide[0], first[1] + startWide[1]];
          rawPts.push({ x: wx + startWide[0] * 0.55, y: wy + startWide[1] * 0.55 });
          rawPts.push({ x: wx, y: wy });
          pinned.push(true, true);
          startOpen = true;
        }
        for (const [cx, cy] of ordered) {
          rawPts.push({ x: cx, y: cy });
          pinned.push(grid[cy][cx] === TILES.BRIDGE);
        }
        if (endWide) {
          const [wx, wy] = [last[0] + endWide[0], last[1] + endWide[1]];
          rawPts.push({ x: wx, y: wy });
          rawPts.push({ x: wx + endWide[0] * 0.55, y: wy + endWide[1] * 0.55 });
          pinned.push(true, true);
          endOpen = true;
        }
      }

      const attens = pinned.map((isPin) => (isPin ? 0 : 1));
      let relaxed = rawPts.slice();
      for (let pass = 0; pass < 6; pass++) {
        relaxed = taubinStep(relaxed, rawPts, attens, false, 0.48, 0.48);
        relaxed = taubinStep(relaxed, rawPts, attens, false, -0.50, 0.48);
      }
      const smoothed = chaikinPass(chaikinPass(relaxed, false), false);

      // Compute screen positions & cumulative arc length
      const n = smoothed.length;
      const sxArr = new Float64Array(n);
      const syArr = new Float64Array(n);
      const arcArr = new Float64Array(n);
      let minSx = Infinity;
      let maxSx = -Infinity;
      let minSy = Infinity;
      let maxSy = -Infinity;
      for (let i = 0; i < n; i++) {
        const sp = tileToScreen(smoothed[i].x, smoothed[i].y);
        sxArr[i] = sp.sx;
        syArr[i] = sp.sy;
        if (sp.sx < minSx) minSx = sp.sx;
        if (sp.sx > maxSx) maxSx = sp.sx;
        if (sp.sy < minSy) minSy = sp.sy;
        if (sp.sy > maxSy) maxSy = sp.sy;
        if (i > 0) {
          arcArr[i] = arcArr[i - 1] + Math.hypot(sp.sx - sxArr[i - 1], sp.sy - syArr[i - 1]);
        }
      }
      const totalLen = Math.max(1, arcArr[n - 1]);

      const points: RiverPoint[] = new Array(n);
      for (let i = 0; i < n; i++) {
        const p = smoothed[i];
        const prevI = Math.max(0, i - 1);
        const nextI = Math.min(n - 1, i + 1);
        const tx = sxArr[nextI] - sxArr[prevI];
        const ty = syArr[nextI] - syArr[prevI];
        const len = Math.hypot(tx, ty) || 1;
        const nx = ty / len;
        const ny = -tx / len;

        const arcLen = arcArr[i];
        const progress = arcLen / totalLen;
        const isoScale = 1 / Math.hypot(nx, ny * 1.42);
        let halfWidth: number;
        let bankFactor = 1;
        if (startOpen && endOpen) {
          const bell = Math.sin(progress * Math.PI);
          const flare = Math.pow(Math.max(0, 1 - bell), 1.6);
          const baseHalf =
            (8.8 + (smoothNoise(p.x, p.y, 2.5, 6421) - 0.5) * 1.4) * isoScale;
          halfWidth = baseHalf + flare * 8.5 * isoScale;
          bankFactor = Math.pow(Math.max(0, bell), 1.4) * 0.9;
        } else {
          let baseHalf =
            (10.5 + progress * 2.2 + (smoothNoise(p.x, p.y, 2.5, 6421) - 0.5) * 2.0) * isoScale;
          if (!startOpen) {
            baseHalf *= 0.4 + 0.6 * clamp01(arcLen / 24);
          }

          let flareAmt = 0;
          if (startOpen) {
            const f = clamp01(1 - arcLen / 72);
            if (f > flareAmt) flareAmt = f;
            bankFactor = Math.min(bankFactor, clamp01((arcLen - 38) / 68));
          }
          if (endOpen) {
            const distEnd = totalLen - arcLen;
            const f = clamp01(1 - distEnd / 72);
            if (f > flareAmt) flareAmt = f;
            bankFactor = Math.min(bankFactor, clamp01((distEnd - 38) / 68));
          }

          halfWidth = baseHalf + flareAmt * flareAmt * 18 * isoScale;
        }

        let minBridgeDist = Infinity;
        for (const b of bridges) {
          const d = Math.hypot(p.x - b.x, p.y - b.y);
          if (d < minBridgeDist) minBridgeDist = d;
        }
        const bridgeMask =
          minBridgeDist < 0.95 ? clamp01(1 - (minBridgeDist - 0.25) / 0.7) : 0;
        if (bridgeMask > 0) {
          const bridgeHalf = 11.5 * isoScale;
          halfWidth = halfWidth + (bridgeHalf - halfWidth) * bridgeMask;
        }

        points[i] = {
          gx: p.x,
          gy: p.y,
          sx: sxArr[i],
          sy: syArr[i],
          nx,
          ny,
          halfWidth,
          bankFactor,
          bridgeMask,
          arcLen,
        };
      }

      paths.push({ points, minSx, maxSx, minSy, maxSy, startOpen, endOpen });
    }
  }

  return paths;
}

/** Slices a river spline down to contiguous runs touching a chunk rect (expanded by 3 neighbors). */
export function sliceRiverForRect(
  river: RiverPath,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  pad: number
): RiverPath[] {
  if (
    river.maxSx < minX - pad ||
    river.minSx > maxX + pad ||
    river.maxSy < minY - pad ||
    river.minSy > maxY + pad
  ) {
    return [];
  }
  const pts = river.points;
  const n = pts.length;
  if (n < 2) return [];

  const x0 = minX - pad;
  const x1 = maxX + pad;
  const y0 = minY - pad;
  const y1 = maxY + pad;

  const active = new Uint8Array(n);
  let activeCount = 0;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    if (p.sx >= x0 && p.sx <= x1 && p.sy >= y0 && p.sy <= y1) {
      active[i] = 1;
      activeCount++;
    }
  }
  if (activeCount === 0) return [];
  if (activeCount === n) return [river];

  const expanded = new Uint8Array(n);
  const expand = 3;
  for (let i = 0; i < n; i++) {
    if (!active[i]) continue;
    const lo = Math.max(0, i - expand);
    const hi = Math.min(n - 1, i + expand);
    for (let j = lo; j <= hi; j++) expanded[j] = 1;
  }

  const slices: RiverPath[] = [];
  let run: RiverPoint[] = [];
  let runStartIdx = -1;
  let runEndIdx = -1;
  const flush = (): void => {
    if (run.length >= 2) {
      let sMinX = Infinity;
      let sMaxX = -Infinity;
      let sMinY = Infinity;
      let sMaxY = -Infinity;
      for (const p of run) {
        if (p.sx < sMinX) sMinX = p.sx;
        if (p.sx > sMaxX) sMaxX = p.sx;
        if (p.sy < sMinY) sMinY = p.sy;
        if (p.sy > sMaxY) sMaxY = p.sy;
      }
      slices.push({
        points: run,
        minSx: sMinX,
        maxSx: sMaxX,
        minSy: sMinY,
        maxSy: sMaxY,
        startOpen: river.startOpen && runStartIdx === 0,
        endOpen: river.endOpen && runEndIdx === n - 1,
      });
    }
    run = [];
    runStartIdx = -1;
    runEndIdx = -1;
  };
  for (let i = 0; i < n; i++) {
    if (expanded[i]) {
      if (runStartIdx === -1) runStartIdx = i;
      runEndIdx = i;
      run.push(pts[i]);
    } else {
      flush();
    }
  }
  flush();
  return slices;
}

export function isContourNearRect(
  contour: CoastContour,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  pad: number
): boolean {
  return (
    contour.maxSx >= minX - pad &&
    contour.minSx <= maxX + pad &&
    contour.maxSy >= minY - pad &&
    contour.minSy <= maxY + pad
  );
}

/** Check if a tile lies in the mainland land interior (non-sea) using the East Sea mask. */
export function isOverworldTileLand(eastSeaMask: Uint8Array, x: number, y: number): boolean {
  if (x < 0) return true;
  if (x >= OVERWORLD_SIZE) return false;
  const cy = y < 0 ? 0 : y >= OVERWORLD_SIZE ? OVERWORLD_SIZE - 1 : y;
  return eastSeaMask[cy * OVERWORLD_SIZE + x] === 0;
}

export interface CoastalPropOffset {
  skip: boolean;
  dx: number;
  dy: number;
}

/**
 * Pure visual clearance for coastal forest/bamboo/peach-tree sprites along the smoothed East Sea
 * coastline: removes trunks standing in water/wet sand and nudges borderline trunks inland onto grass/snow.
 */
export function resolveCoastalTreeOffset(
  data: OverworldCoastData,
  sx: number,
  sy: number
): CoastalPropOffset {
  let nearest: CoastPoint | null = null;
  let isLake = false;
  let bestDistSq = 40 * 40;

  for (const contour of data.contours) {
    if (!isContourNearRect(contour, sx, sy, sx, sy, 60)) continue;
    const pts = contour.points;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const dx = sx - p.sx;
      const dy = sy - p.sy;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        nearest = p;
        isLake = false;
      }
    }
  }

  for (const contour of data.lakeContours) {
    if (!isContourNearRect(contour, sx, sy, sx, sy, 60)) continue;
    const pts = contour.points;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const dx = sx - p.sx;
      const dy = sy - p.sy;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        nearest = p;
        isLake = true;
      }
    }
  }

  if (!nearest) return { skip: false, dx: 0, dy: 0 };

  // On ocean contours, (nx, ny) points seaward; on lake contours, (nx, ny) points into land.
  const inlandDirX = isLake ? nearest.nx : -nearest.nx;
  const inlandDirY = isLake ? nearest.ny : -nearest.ny;
  const inlandDist = (sx - nearest.sx) * inlandDirX + (sy - nearest.sy) * inlandDirY;
  const minSkipDist = isLake ? 6 : 11;
  const safeInlandDist = isLake ? 16 : 24;

  if (inlandDist < minSkipDist) {
    return { skip: true, dx: 0, dy: 0 };
  }
  if (inlandDist < safeInlandDist) {
    const shift = Math.min(isLake ? 10 : 13, safeInlandDist - inlandDist);
    return { skip: false, dx: inlandDirX * shift, dy: inlandDirY * shift };
  }
  return { skip: false, dx: 0, dy: 0 };
}

/**
 * Slices a contour down to only the contiguous point runs touching a chunk rect (with neighbor
 * margin so ribbons join seamlessly across chunk borders). Returns [] for inland false-positive AABBs.
 */
export function sliceContourForRect(
  contour: CoastContour,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  pad: number
): CoastContour[] {
  if (!isContourNearRect(contour, minX, minY, maxX, maxY, pad)) return [];
  const pts = contour.points;
  const n = pts.length;
  if (n === 0) return [];

  const x0 = minX - pad;
  const x1 = maxX + pad;
  const y0 = minY - pad;
  const y1 = maxY + pad;

  const active = new Uint8Array(n);
  let activeCount = 0;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    if (p.sx >= x0 && p.sx <= x1 && p.sy >= y0 && p.sy <= y1) {
      active[i] = 1;
      activeCount++;
    }
  }
  if (activeCount === 0) return [];
  if (activeCount === n) return [contour];

  // Expand each active run by 2 neighbor vertices on both ends so ribbon caps/joins match across chunks
  const expanded = new Uint8Array(n);
  const expand = 2;
  for (let i = 0; i < n; i++) {
    if (!active[i]) continue;
    for (let d = -expand; d <= expand; d++) {
      let j = i + d;
      if (contour.closed) {
        j = (j + n) % n;
      } else if (j < 0 || j >= n) {
        continue;
      }
      expanded[j] = 1;
    }
  }

  let expCount = 0;
  for (let i = 0; i < n; i++) if (expanded[i]) expCount++;
  if (expCount === n) return [contour];

  const startIdx = contour.closed ? expanded.findIndex((v) => v === 0) : 0;
  const offset = startIdx === -1 ? 0 : startIdx;

  const slices: CoastContour[] = [];
  let run: CoastPoint[] = [];
  const flush = (): void => {
    if (run.length >= 2) {
      let sMinX = Infinity;
      let sMaxX = -Infinity;
      let sMinY = Infinity;
      let sMaxY = -Infinity;
      for (const p of run) {
        if (p.sx < sMinX) sMinX = p.sx;
        if (p.sx > sMaxX) sMaxX = p.sx;
        if (p.sy < sMinY) sMinY = p.sy;
        if (p.sy > sMaxY) sMaxY = p.sy;
      }
      slices.push({
        points: run,
        closed: false,
        minSx: sMinX,
        maxSx: sMaxX,
        minSy: sMinY,
        maxSy: sMaxY,
        landClipPoints: contour.landClipPoints,
      });
    }
    run = [];
  };

  for (let k = 0; k < n; k++) {
    const idx = (offset + k) % n;
    if (expanded[idx]) {
      run.push(pts[idx]);
    } else {
      flush();
    }
  }
  flush();

  return slices;
}

/**
 * Precomputes coastal/lakeside tree/bamboo visual offsets once at startup so chunk baking
 * and per-frame player occlusion redraws stay O(1).
 */
export function buildCoastalTreeOffsetMap(
  grid: Grid,
  eastSeaMask: Uint8Array,
  taihuMask: Uint8Array,
  data: OverworldCoastData
): Map<number, CoastalPropOffset> {
  const h = grid.length;
  const w = h > 0 ? grid[0].length : 0;
  const map = new Map<number, CoastalPropOffset>();
  for (let ty = 0; ty < h; ty++) {
    for (let tx = 0; tx < w; tx++) {
      const t = grid[ty][tx];
      if (t !== TILES.FOREST && t !== TILES.BAMBOO && t !== TILES.PEACH_TREE) continue;
      let near = false;
      for (let dy = -2; dy <= 2 && !near; dy++) {
        const ny = ty + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -2; dx <= 2; dx++) {
          const nx = tx + dx;
          if (nx < 0 || nx >= w) continue;
          const idx = ny * w + nx;
          if (eastSeaMask[idx] === 1 || taihuMask[idx] === 1) {
            near = true;
            break;
          }
        }
      }
      if (!near) continue;
      const p = tileToScreen(tx, ty);
      const off = resolveCoastalTreeOffset(data, p.sx, p.sy);
      if (off.skip || off.dx !== 0 || off.dy !== 0) {
        map.set(ty * w + tx, off);
      }
    }
  }
  return map;
}
