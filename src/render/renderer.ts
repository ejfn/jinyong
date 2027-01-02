import type {
  BattleState,
  BattleUnit,
  Coord,
  Facing,
  GameState,
  Grid,
  ItemDef,
  SceneDef,
  SkillDef,
  SpriteSpec,
  TileId,
} from '../types.ts';
import { OVERWORLD_SIZE, TILES } from '../core/constants.ts';
import { hash2D, smoothNoise } from '../core/rng.ts';
import { tileToScreen, screenToTile, tileKey, getAffectedTiles, manhattan } from '../core/iso.ts';
import { drawIsoTile, drawChest, drawTileOverlay, drawWorldTargetMarker, getLandmarkLabelOffset, isNarrowRiverChannel } from './tiles.ts';
import {
  buildCoastalTreeOffsetMap,
  buildEastSeaMask,
  buildTaihuLakeMask,
  extractSmoothCoastData,
  sliceContourForRect,
  sliceRiverForRect,
  type CoastContour,
  type CoastPoint,
  type RiverPath,
  type RiverPoint,
} from './coastline.ts';
import { preloadLandmarkSprites, getLandmarkAssetsVersion } from './landmarkSprites.ts';
import { preloadTerrainSprites, getTerrainAssetsVersion, getTileTexturePattern, resetTilePatterns, type TileTextureKey } from './terrainSprites.ts';
import { preloadCharacterSprites } from './characterSprites.ts';
import { drawCharacterSprite } from './sprites.ts';
import { EffectsManager } from './effects.ts';
import { OVERWORLD_GRID, LOCATIONS, getLocationAt, isLocationRevealed } from '../data/overworld.ts';
import { COMPANIONS, ENEMIES, NPC_PROFILES } from '../data/characters.ts';
import { SKILLS } from '../data/skills.ts';
import { ITEMS } from '../data/items.ts';
import { getActiveUnit, getReachableForActive } from '../systems/battle.ts';
import { getSceneNpcs } from '../systems/npcMigration.ts';
import { getLang, t, tLocationName } from '../i18n/index.ts';

const SKILLS_RECORD: Record<string, SkillDef> = SKILLS;
const ITEMS_RECORD: Record<string, ItemDef> = ITEMS;
const COMPANIONS_RECORD: Record<string, { sprite?: SpriteSpec }> = COMPANIONS;
const ENEMIES_RECORD: Record<string, { sprite?: SpriteSpec }> = ENEMIES;
const NPC_PROFILES_RECORD: Record<string, { sprite: SpriteSpec }> = NPC_PROFILES;

export const MINIMAP_COLORS: Record<number, string> = {
  [TILES.GRASS]: '#b6b888',
  [TILES.FLOWER]: '#c2bd8e',
  [TILES.ROAD]: '#b9935e',
  [TILES.FOREST]: '#8c9c70',
  [TILES.BAMBOO]: '#92a47a',
  [TILES.PEACH_TREE]: '#d99aa8',
  [TILES.MOUNTAIN]: '#978c7a',
  [TILES.SNOW]: '#e4ded0',
  [TILES.DESERT]: '#d9be8b',
  [TILES.WATER]: '#7f9fa8',
  [TILES.DEEP_WATER]: '#60818e',
  [TILES.BRIDGE]: '#9c7246',
  [TILES.DOCK]: '#9c7448',
  [TILES.LANDMARK]: '#d8b468',
};

type RenderWorldState = {
  mode: 'overworld' | 'scene';
  overworldPos: Coord;
  scenePos?: Coord;
  facing: Facing;
  collectedBooks: string[];
  openedChests?: string[];
  flags?: Record<string, boolean>;
  roster?: Record<string, unknown>;
  party: { id: string; name: string; sprite?: SpriteSpec }[];
  playerName?: string;
};

type AmbientMote = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
};

type BoatWakeNode = {
  sx: number;
  sy: number;
  bornAt: number;
};

type OverworldChunk = {
  groundCanvas: HTMLCanvasElement;
  groundOriginX: number;
  groundOriginY: number;
  groundWorldW: number;
  groundWorldH: number;
  propsCanvas: HTMLCanvasElement;
  originX: number;
  originY: number;
  worldW: number;
  worldH: number;
};

const CHUNK_TILES = 10;
const GROUND_PAD_X = 48;
const GROUND_PAD_TOP = 32;
const GROUND_PAD_BOTTOM = 24;
const CHUNK_PAD_X = 96;
const CHUNK_PAD_TOP = 160;
const CHUNK_PAD_BOTTOM = 44;
const MAX_CACHED_CHUNKS = 64;

function releaseCanvas(c: HTMLCanvasElement | null | undefined): void {
  if (!c) return;
  c.width = 0;
  c.height = 0;
}

function releaseChunk(chunk: OverworldChunk): void {
  releaseCanvas(chunk.groundCanvas);
  releaseCanvas(chunk.propsCanvas);
}

export function computeAdaptiveDpr(
  _cssWidth: number,
  _cssHeight: number,
  deviceDpr: number
): number {
  return Math.max(1, Math.min(2, deviceDpr || 1));
}

function isWaterTile(t: TileId | undefined): boolean {
  return t === TILES.WATER || t === TILES.DEEP_WATER;
}

function isWaterBodyTile(t: TileId | undefined): boolean {
  return t === TILES.WATER || t === TILES.DEEP_WATER || t === TILES.BRIDGE || t === TILES.DOCK;
}

function isOpenSeaTile(grid: Grid, x: number, y: number): boolean {
  const t = grid[y]?.[x];
  if (!isWaterTile(t)) return false;
  if (t === TILES.DEEP_WATER) return true;
  const hasN = isWaterBodyTile(grid[y - 1]?.[x]);
  const hasS = isWaterBodyTile(grid[y + 1]?.[x]);
  const hasE = isWaterBodyTile(grid[y]?.[x + 1]);
  const hasW = isWaterBodyTile(grid[y]?.[x - 1]);
  const count = (hasN ? 1 : 0) + (hasS ? 1 : 0) + (hasE ? 1 : 0) + (hasW ? 1 : 0);
  if (count >= 3) return true;
  if (count === 2) {
    if ((hasN && hasS) || (hasE && hasW)) return false;
    if (hasN && hasE) return isWaterBodyTile(grid[y - 1]?.[x + 1]);
    if (hasN && hasW) return isWaterBodyTile(grid[y - 1]?.[x - 1]);
    if (hasS && hasE) return isWaterBodyTile(grid[y + 1]?.[x + 1]);
    if (hasS && hasW) return isWaterBodyTile(grid[y + 1]?.[x - 1]);
  }
  return false;
}

const OVERWORLD_SEA_MAP = new Uint8Array(OVERWORLD_SIZE * OVERWORLD_SIZE);
for (let y = 0; y < OVERWORLD_SIZE; y++) {
  for (let x = 0; x < OVERWORLD_SIZE; x++) {
    OVERWORLD_SEA_MAP[y * OVERWORLD_SIZE + x] = isOpenSeaTile(OVERWORLD_GRID, x, y) ? 1 : 0;
  }
}

const OVERWORLD_EAST_SEA_MASK = buildEastSeaMask(OVERWORLD_GRID);
const OVERWORLD_TAIHU_MASK = buildTaihuLakeMask(OVERWORLD_GRID, OVERWORLD_EAST_SEA_MASK);
const OVERWORLD_COAST_DATA = extractSmoothCoastData(OVERWORLD_GRID, OVERWORLD_EAST_SEA_MASK);
const OVERWORLD_TREE_OFFSETS = buildCoastalTreeOffsetMap(
  OVERWORLD_GRID,
  OVERWORLD_EAST_SEA_MASK,
  OVERWORLD_TAIHU_MASK,
  OVERWORLD_COAST_DATA
);

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function isEastSeaCell(x: number, y: number): boolean {
  if (x < 0) return false;
  if (x >= OVERWORLD_SIZE) return true;
  const cy = y < 0 ? 0 : y >= OVERWORLD_SIZE ? OVERWORLD_SIZE - 1 : y;
  return OVERWORLD_EAST_SEA_MASK[cy * OVERWORLD_SIZE + x] === 1;
}

function isTaihuLakeCell(x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= OVERWORLD_SIZE || y >= OVERWORLD_SIZE) return false;
  return OVERWORLD_TAIHU_MASK[y * OVERWORLD_SIZE + x] === 1;
}

function isNarrowRiverCell(x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= OVERWORLD_SIZE || y >= OVERWORLD_SIZE) return false;
  return OVERWORLD_GRID[y][x] === TILES.WATER && !isEastSeaCell(x, y) && !isTaihuLakeCell(x, y);
}

function isNearTaihuLake(tx: number, ty: number, radius = 2): boolean {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (isTaihuLakeCell(tx + dx, ty + dy)) return true;
    }
  }
  return false;
}

function inferCoveFillBiome(tx: number, ty: number): TileTextureKey {
  let snow = 0;
  let desert = 0;
  let grass = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = tx + dx;
      const ny = ty + dy;
      if (isEastSeaCell(nx, ny) || isTaihuLakeCell(nx, ny)) continue;
      const t = OVERWORLD_GRID[ny]?.[nx];
      if (t === undefined || t === TILES.WATER || t === TILES.DEEP_WATER) continue;
      const w = dx === 0 || dy === 0 ? 2 : 1;
      if (t === TILES.SNOW || ((t === TILES.MOUNTAIN || t === TILES.FOREST) && ny < 24)) snow += w;
      else if (t === TILES.DESERT) desert += w;
      else grass += w;
    }
  }
  if (snow > grass && snow >= desert) return 'snow';
  if (desert > grass && desert >= snow) return 'desert';
  return 'grass';
}

function traceContourClipPath(ctx: CanvasRenderingContext2D, contours: CoastContour[]): void {
  ctx.beginPath();
  for (const c of contours) {
    const pts = c.landClipPoints;
    if (pts.length < 3) continue;
    ctx.moveTo(pts[0].sx, pts[0].sy);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].sx, pts[i].sy);
    }
    ctx.closePath();
  }
}

/**
 * Draws bead-free filled ribbons along contour runs where outerOffset != innerOffset.
 * Positive offsets move seaward along (nx, ny); negative offsets move inland.
 */
function fillCoastRibbon(
  ctx: CanvasRenderingContext2D,
  contour: CoastContour,
  getOffsets: (p: CoastPoint, idx: number) => [number, number] | null,
  fillStyle: string
): void {
  const pts = contour.points;
  const n = pts.length;
  if (n < 2) return;

  const sample = (p: CoastPoint, idx: number): [number, number] | null => {
    const o = getOffsets(p, idx);
    if (!o || Math.abs(o[1] - o[0]) < 0.08) return null;
    return o;
  };

  // Closed loops that are active everywhere can be drawn as one ring with evenodd fill
  const allOffsets: ([number, number] | null)[] = new Array(n);
  let activeCount = 0;
  for (let i = 0; i < n; i++) {
    const s = sample(pts[i], i);
    allOffsets[i] = s;
    if (s) activeCount++;
  }
  if (activeCount === 0) return;

  ctx.fillStyle = fillStyle;

  if (contour.closed && activeCount === n) {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const o = allOffsets[i]![1];
      if (i === 0) ctx.moveTo(p.sx + p.nx * o, p.sy + p.ny * o);
      else ctx.lineTo(p.sx + p.nx * o, p.sy + p.ny * o);
    }
    ctx.closePath();
    for (let i = n - 1; i >= 0; i--) {
      const p = pts[i];
      const o = allOffsets[i]![0];
      if (i === n - 1) ctx.moveTo(p.sx + p.nx * o, p.sy + p.ny * o);
      else ctx.lineTo(p.sx + p.nx * o, p.sy + p.ny * o);
    }
    ctx.closePath();
    ctx.fill('evenodd');
    return;
  }

  // Split into contiguous active runs (handles wrapped closed loops cleanly)
  const startIdx = contour.closed ? allOffsets.findIndex((o) => o === null) : 0;
  const offset = startIdx === -1 ? 0 : startIdx;

  let run: { p: CoastPoint; o0: number; o1: number }[] = [];
  const flushRun = (): void => {
    if (run.length < 2) {
      run = [];
      return;
    }
    ctx.beginPath();
    ctx.moveTo(run[0].p.sx + run[0].p.nx * run[0].o1, run[0].p.sy + run[0].p.ny * run[0].o1);
    for (let i = 1; i < run.length; i++) {
      ctx.lineTo(run[i].p.sx + run[i].p.nx * run[i].o1, run[i].p.sy + run[i].p.ny * run[i].o1);
    }
    for (let i = run.length - 1; i >= 0; i--) {
      ctx.lineTo(run[i].p.sx + run[i].p.nx * run[i].o0, run[i].p.sy + run[i].p.ny * run[i].o0);
    }
    ctx.closePath();
    ctx.fill();
    run = [];
  };

  for (let k = 0; k < n; k++) {
    const idx = (offset + k) % n;
    const o = allOffsets[idx];
    if (o) {
      run.push({ p: pts[idx], o0: o[0], o1: o[1] });
    } else {
      flushRun();
    }
  }
  flushRun();
}

/** Symmetric ribbon fill along a smooth river centerline slice using (left, right) normal offsets. */
function fillRiverRibbon(
  ctx: CanvasRenderingContext2D,
  river: RiverPath,
  getLeftRight: (p: RiverPoint, idx: number) => [number, number] | null,
  fillStyle: string | CanvasPattern
): void {
  const pts = river.points;
  const n = pts.length;
  if (n < 2) return;

  ctx.fillStyle = fillStyle;
  let run: { p: RiverPoint; l: number; r: number }[] = [];
  const flushRun = (): void => {
    if (run.length < 2) {
      run = [];
      return;
    }
    ctx.beginPath();
    ctx.moveTo(run[0].p.sx + run[0].p.nx * run[0].r, run[0].p.sy + run[0].p.ny * run[0].r);
    for (let i = 1; i < run.length; i++) {
      ctx.lineTo(run[i].p.sx + run[i].p.nx * run[i].r, run[i].p.sy + run[i].p.ny * run[i].r);
    }
    for (let i = run.length - 1; i >= 0; i--) {
      ctx.lineTo(run[i].p.sx + run[i].p.nx * run[i].l, run[i].p.sy + run[i].p.ny * run[i].l);
    }
    ctx.closePath();
    ctx.fill();
    run = [];
  };

  for (let i = 0; i < n; i++) {
    const o = getLeftRight(pts[i], i);
    if (o && Math.abs(o[1] - o[0]) >= 0.08) {
      run.push({ p: pts[i], l: o[0], r: o[1] });
    } else {
      flushRun();
    }
  }
  flushRun();
}

function openCoastMask(p: CoastPoint): number {
  return (1 - p.weights.dock) * (1 - p.weights.riverMouth);
}

function flatSandStrength(p: CoastPoint): number {
  const b = clamp01((p.weights.grassBeach + p.weights.woodlandBeach * 0.88 - 0.08) / 0.62);
  return b * openCoastMask(p);
}

function woodlandShare(p: CoastPoint): number {
  const denom = Math.max(0.01, p.weights.grassBeach + p.weights.woodlandBeach);
  return clamp01(p.weights.woodlandBeach / denom);
}

function snowShoalStrength(p: CoastPoint): number {
  const s = clamp01((p.weights.snow - 0.08) / 0.62);
  return s * openCoastMask(p);
}

function cliffStrength(p: CoastPoint): number {
  const c = clamp01((p.weights.mountain - 0.12) / 0.52);
  return c * openCoastMask(p);
}

function cliffDropY(p: CoastPoint): number {
  const s = cliffStrength(p);
  if (s <= 0.05) return 0;
  // South/east-facing cliffs show full vertical drop; north-facing back edges stay compact
  const frontFacing = clamp01(0.45 + p.ny * 0.65);
  const rockVar = 7 + 5 * smoothNoise(p.gx, p.gy, 2.2, 7717);
  return rockVar * s * frontFacing;
}

/** Non-periodic organic beach width: pools wider in bays, thins gracefully on headlands. */
function beachWidthFactor(p: CoastPoint): number {
  const n = smoothNoise(p.gx, p.gy, 3.5, 4919);
  const raw = 0.82 + n * 0.34 + p.bayFactor * 0.28;
  return raw < 0.62 ? 0.62 : raw > 1.38 ? 1.38 : raw;
}

/** Extrude vertical cliff faces downward into the East Sea for rocky mountain segments. */
function drawCoastCliffWalls(
  ctx: CanvasRenderingContext2D,
  contour: CoastContour,
  bounds: { minX: number; minY: number; maxX: number; maxY: number }
): void {
  const pts = contour.points;
  const n = pts.length;
  if (n < 2) return;

  const startIdx = contour.closed ? pts.findIndex((p) => cliffStrength(p) <= 0.12) : 0;
  const offset = startIdx === -1 ? 0 : startIdx;

  let run: CoastPoint[] = [];
  const flushRun = (): void => {
    if (run.length < 2) {
      run = [];
      return;
    }
    let snowSum = 0;
    let totalW = 0;
    let inBounds = false;
    for (const p of run) {
      snowSum += p.weights.snowMountain;
      totalW += p.weights.mountain || 0.001;
      if (p.sx >= bounds.minX - 24 && p.sx <= bounds.maxX + 24 && p.sy >= bounds.minY - 24 && p.sy <= bounds.maxY + 24) {
        inBounds = true;
      }
    }
    if (!inBounds) {
      run = [];
      return;
    }
    const isSnow = snowSum / totalW > 0.45;
    const faceFill = isSnow ? '#5c6876' : '#4b4741';
    const lipHighlight = isSnow ? 'rgba(214, 226, 238, 0.55)' : 'rgba(166, 158, 142, 0.46)';
    const fissureDark = isSnow ? 'rgba(28, 36, 48, 0.40)' : 'rgba(26, 22, 18, 0.44)';
    const ridgeLight = isSnow ? 'rgba(196, 212, 228, 0.24)' : 'rgba(182, 174, 158, 0.24)';

    // Main vertical rock face dropping down from waterline to cliff base
    ctx.beginPath();
    ctx.moveTo(run[0].sx + run[0].nx * 0.5, run[0].sy + run[0].ny * 0.5 - 1);
    for (let i = 1; i < run.length; i++) {
      const p = run[i];
      ctx.lineTo(p.sx + p.nx * 0.5, p.sy + p.ny * 0.5 - 1);
    }
    for (let i = run.length - 1; i >= 0; i--) {
      const p = run[i];
      const d = cliffDropY(p);
      ctx.lineTo(p.sx + p.nx * 1.4, p.sy + p.ny * 1.2 + d);
    }
    ctx.closePath();
    ctx.fillStyle = faceFill;
    ctx.fill();

    // Vertical rock strata & fissure strokes
    let nextFissure = 0;
    for (let i = 0; i < run.length; i++) {
      const p = run[i];
      if (p.arcLen < nextFissure) continue;
      const d = cliffDropY(p);
      if (d < 3.0) continue;
      const h1 = hash2D(Math.round(p.gx * 10), Math.round(p.gy * 10), 6101);
      const h2 = hash2D(Math.round(p.gx * 10), Math.round(p.gy * 10), 6199);
      const xTop = p.sx + p.nx * 0.6;
      const yTop = p.sy + p.ny * 0.6;
      const xBot = p.sx + p.nx * 1.3 + (h1 - 0.5) * 1.4;
      const yBot = p.sy + p.ny * 1.1 + d * (0.78 + h2 * 0.22);
      ctx.strokeStyle = h1 > 0.35 ? fissureDark : ridgeLight;
      ctx.lineWidth = h1 > 0.35 ? 1.1 : 0.9;
      ctx.beginPath();
      ctx.moveTo(xTop, yTop);
      ctx.lineTo(xBot, yBot);
      ctx.stroke();
      nextFissure = p.arcLen + 5.5 + h2 * 4.5;
    }

    // Sunlit upper rock-lip highlight
    ctx.strokeStyle = lipHighlight;
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(run[0].sx, run[0].sy - 0.6);
    for (let i = 1; i < run.length; i++) {
      ctx.lineTo(run[i].sx, run[i].sy - 0.6);
    }
    ctx.stroke();

    // Dark water-contact ambient occlusion at the cliff foot
    ctx.strokeStyle = 'rgba(14, 22, 30, 0.50)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(run[0].sx + run[0].nx * 1.4, run[0].sy + run[0].ny * 1.2 + cliffDropY(run[0]));
    for (let i = 1; i < run.length; i++) {
      const p = run[i];
      ctx.lineTo(p.sx + p.nx * 1.4, p.sy + p.ny * 1.2 + cliffDropY(p));
    }
    ctx.stroke();

    run = [];
  };

  for (let k = 0; k < n; k++) {
    const idx = (offset + k) % n;
    const p = pts[idx];
    if (cliffStrength(p) > 0.12) {
      run.push(p);
    } else {
      flushRun();
    }
  }
  flushRun();
}

function isWideOverworldWater(grid: Grid, tx: number, ty: number): boolean {
  const tile = grid[ty]?.[tx];
  if (tile !== TILES.WATER && tile !== TILES.DEEP_WATER) return false;
  if (tile === TILES.DEEP_WATER) return true;
  return !isNarrowRiverChannel({
    n: grid[ty - 1]?.[tx],
    s: grid[ty + 1]?.[tx],
    e: grid[ty]?.[tx + 1],
    w: grid[ty]?.[tx - 1],
    ne: grid[ty - 1]?.[tx + 1],
    nw: grid[ty - 1]?.[tx - 1],
    se: grid[ty + 1]?.[tx + 1],
    sw: grid[ty + 1]?.[tx - 1],
  });
}

function isCoastalTreeTile(tile: TileId): boolean {
  return tile === TILES.FOREST || tile === TILES.BAMBOO || tile === TILES.PEACH_TREE;
}

function isNearEastSea(tx: number, ty: number, radius = 2): boolean {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (isEastSeaCell(tx + dx, ty + dy)) return true;
    }
  }
  return false;
}

function isOverworldOpenSea(x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= OVERWORLD_SIZE || y >= OVERWORLD_SIZE) return false;
  return OVERWORLD_SEA_MAP[y * OVERWORLD_SIZE + x] === 1;
}

const OVERWORLD_MIST_ANCHORS: { sx: number; sy: number; seed: number }[] = [];
for (let ty = 0; ty < OVERWORLD_SIZE; ty++) {
  for (let tx = 0; tx < OVERWORLD_SIZE; tx++) {
    if (OVERWORLD_GRID[ty][tx] !== TILES.MOUNTAIN) continue;
    const mCount =
      (OVERWORLD_GRID[ty - 1]?.[tx] === TILES.MOUNTAIN ? 1 : 0) +
      (OVERWORLD_GRID[ty + 1]?.[tx] === TILES.MOUNTAIN ? 1 : 0) +
      (OVERWORLD_GRID[ty]?.[tx + 1] === TILES.MOUNTAIN ? 1 : 0) +
      (OVERWORLD_GRID[ty]?.[tx - 1] === TILES.MOUNTAIN ? 1 : 0);
    const seed = hash2D(tx, ty, 881);
    if (mCount >= 2 && seed > 0.8) {
      const p = tileToScreen(tx, ty);
      OVERWORLD_MIST_ANCHORS.push({ sx: p.sx, sy: p.sy - 14, seed });
    }
  }
}

function createRadialSprite(stops: [number, string][]): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const size = 64;
  const half = size / 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const cctx = c.getContext('2d');
  if (!cctx) return null;
  const grad = cctx.createRadialGradient(half, half, half * 0.12, half, half, half);
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  cctx.fillStyle = grad;
  cctx.fillRect(0, 0, size, size);
  return c;
}

export class GameRenderer {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  minimapCanvas: HTMLCanvasElement | null;
  minimapCtx: CanvasRenderingContext2D | null;
  minimapCache: HTMLCanvasElement | null;
  effects: EffectsManager;
  camX: number;
  camY: number;
  width: number;
  height: number;
  dpr: number;
  motes: AmbientMote[];
  boatWake: BoatWakeNode[];
  lastWakePos: { sx: number; sy: number } | null;
  lowPowerMode: boolean;
  smoothCoastEnabled: boolean;
  private emaFrameMs: number;
  private slowFrameStreak: number;
  private lastRenderTime: number;
  private chunkCache: Map<string, OverworldChunk>;
  private chunkCacheAssetsVersion: number;
  private chunkCacheScale: number;
  private mistSprite: HTMLCanvasElement | null;
  private cloudSprite: HTMLCanvasElement | null;
  private coastScratchCanvas: HTMLCanvasElement | null;
  private gradientSizeKey: string;
  private bgGradients: {
    overworld: CanvasGradient;
    scene: CanvasGradient;
    battle: CanvasGradient;
  } | null;
  private vignetteGradients: {
    overworld: CanvasGradient;
    scene: CanvasGradient;
    battle: CanvasGradient;
  } | null;
  private lastMinimapTime: number;
  private lastMinimapKey: string;

  constructor(canvas: HTMLCanvasElement, minimapCanvas: HTMLCanvasElement | null, effects: EffectsManager) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false }) || canvas.getContext('2d');
    if (!ctx) throw new Error('Unable to obtain 2D canvas context');
    this.ctx = ctx;
    this.minimapCanvas = minimapCanvas;
    this.minimapCtx = minimapCanvas ? minimapCanvas.getContext('2d') : null;
    this.minimapCache = null;
    this.effects = effects;
    this.camX = 0;
    this.camY = 0;
    this.width = 800;
    this.height = 600;
    this.dpr = 1;
    this.motes = Array.from({ length: 14 }, (_, i) => ({
      x: ((i * 137.5) % 100) / 100,
      y: ((i * 73.1) % 100) / 100,
      vx: 0.002 + (i % 5) * 0.0009,
      vy: 0.004 + (i % 4) * 0.0014,
      size: 1.3 + (i % 3) * 0.75,
      phase: i * 1.1,
    }));
    this.boatWake = [];
    this.lastWakePos = null;
    this.lowPowerMode = false;
    this.smoothCoastEnabled = true;
    this.emaFrameMs = 16.7;
    this.slowFrameStreak = 0;
    this.lastRenderTime = 0;
    this.chunkCache = new Map();
    this.chunkCacheAssetsVersion = -1;
    this.chunkCacheScale = 1;
    this.coastScratchCanvas = null;
    this.mistSprite = createRadialSprite([
      [0, 'rgba(234, 242, 248, 0.2)'],
      [0.55, 'rgba(222, 234, 244, 0.09)'],
      [1, 'rgba(222, 234, 244, 0)'],
    ]);
    this.cloudSprite = createRadialSprite([
      [0, 'rgba(12, 18, 28, 0.11)'],
      [0.6, 'rgba(12, 18, 28, 0.05)'],
      [1, 'rgba(12, 18, 28, 0)'],
    ]);
    this.gradientSizeKey = '';
    this.bgGradients = null;
    this.vignetteGradients = null;
    this.lastMinimapTime = -Infinity;
    this.lastMinimapKey = '';
    this.resize();
    preloadLandmarkSprites();
    preloadTerrainSprites();
    preloadCharacterSprites();
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(320, rect.width || window.innerWidth);
    this.height = Math.max(240, rect.height || window.innerHeight);
    this.dpr = computeAdaptiveDpr(this.width, this.height, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ensureScreenGradients();
  }

  private ensureScreenGradients(): void {
    const w = this.width;
    const h = this.height;
    const key = `${Math.round(w)}x${Math.round(h)}`;
    if (this.gradientSizeKey === key && this.bgGradients && this.vignetteGradients) return;
    this.gradientSizeKey = key;

    const ctx = this.ctx;
    const maxDim = Math.max(w, h);
    const minDim = Math.min(w, h);

    const makeBg = (c0: string, c1: string): CanvasGradient => {
      const g = ctx.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.5, maxDim * 0.75);
      g.addColorStop(0, c0);
      g.addColorStop(1, c1);
      return g;
    };
    this.bgGradients = {
      overworld: makeBg('#1a252c', '#0f1316'),
      scene: makeBg('#241812', '#0d0907'),
      battle: makeBg('#2a1b18', '#100a0a'),
    };

    const vigOverworld = ctx.createRadialGradient(w * 0.5, h * 0.5, minDim * 0.34, w * 0.5, h * 0.5, maxDim * 0.72);
    vigOverworld.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vigOverworld.addColorStop(1, 'rgba(10, 7, 4, 0.32)');

    const vigBattle = ctx.createRadialGradient(w * 0.5, h * 0.5, minDim * 0.34, w * 0.5, h * 0.5, maxDim * 0.72);
    vigBattle.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vigBattle.addColorStop(1, 'rgba(8, 5, 4, 0.46)');

    const vigScene = ctx.createRadialGradient(w * 0.5, h * 0.48, 40, w * 0.5, h * 0.5, maxDim * 0.56);
    vigScene.addColorStop(0, 'rgba(255, 204, 128, 0.1)');
    vigScene.addColorStop(0.65, 'rgba(20, 12, 7, 0.08)');
    vigScene.addColorStop(1, 'rgba(8, 5, 3, 0.54)');

    this.vignetteGradients = {
      overworld: vigOverworld,
      scene: vigScene,
      battle: vigBattle,
    };
  }

  setSmoothCoastEnabled(enabled: boolean): void {
    if (this.smoothCoastEnabled === enabled) return;
    this.smoothCoastEnabled = enabled;
    for (const chunk of this.chunkCache.values()) {
      releaseChunk(chunk);
    }
    this.chunkCache.clear();
  }

  invalidateCaches(): void {
    for (const chunk of this.chunkCache.values()) {
      releaseChunk(chunk);
    }
    this.chunkCache.clear();
    this.chunkCacheAssetsVersion = -1;
    releaseCanvas(this.minimapCache);
    this.minimapCache = null;
    this.lastMinimapTime = -Infinity;
    this.lastMinimapKey = '';
    releaseCanvas(this.mistSprite);
    releaseCanvas(this.cloudSprite);
    releaseCanvas(this.coastScratchCanvas);
    this.coastScratchCanvas = null;
    this.mistSprite = createRadialSprite([
      [0, 'rgba(234, 242, 248, 0.2)'],
      [0.55, 'rgba(222, 234, 244, 0.09)'],
      [1, 'rgba(222, 234, 244, 0)'],
    ]);
    this.cloudSprite = createRadialSprite([
      [0, 'rgba(12, 18, 28, 0.11)'],
      [0.6, 'rgba(12, 18, 28, 0.05)'],
      [1, 'rgba(12, 18, 28, 0)'],
    ]);
    this.gradientSizeKey = '';
    this.bgGradients = null;
    this.vignetteGradients = null;
    resetTilePatterns();
    this.resize();
  }

  private getCoastScratchCanvas(width: number, height: number): HTMLCanvasElement {
    let c = this.coastScratchCanvas;
    if (!c) {
      c = document.createElement('canvas');
      c.width = width;
      c.height = height;
      this.coastScratchCanvas = c;
      return c;
    }
    if (c.width !== width) c.width = width;
    if (c.height !== height) c.height = height;
    return c;
  }

  private ensureChunkCacheState(): number {
    const assetsVersion = getTerrainAssetsVersion() + getLandmarkAssetsVersion();
    const desiredScale = Math.max(1, Math.min(2, this.dpr));
    if (this.chunkCacheAssetsVersion !== assetsVersion || Math.abs(this.chunkCacheScale - desiredScale) > 0.05) {
      for (const chunk of this.chunkCache.values()) {
        releaseChunk(chunk);
      }
      this.chunkCache.clear();
      this.chunkCacheAssetsVersion = assetsVersion;
      this.chunkCacheScale = desiredScale;
    }
    return desiredScale;
  }

  private pruneChunkCache(protectedKeys: Set<string>): void {
    const limit = Math.max(MAX_CACHED_CHUNKS, protectedKeys.size + 24);
    if (this.chunkCache.size <= limit) return;
    for (const k of this.chunkCache.keys()) {
      if (this.chunkCache.size <= limit) break;
      if (protectedKeys.has(k)) continue;
      const old = this.chunkCache.get(k);
      if (old) releaseChunk(old);
      this.chunkCache.delete(k);
    }
  }

  private getOrBuildOverworldChunk(cx: number, cy: number, deferEvict = false): OverworldChunk | null {
    if (typeof document === 'undefined') return null;

    const desiredScale = this.ensureChunkCacheState();

    const key = `${cx},${cy}`;
    const cached = this.chunkCache.get(key);
    if (cached && cached.groundCanvas.width > 0 && cached.propsCanvas.width > 0) {
      this.chunkCache.delete(key);
      this.chunkCache.set(key, cached);
      return cached;
    }
    if (cached) {
      releaseChunk(cached);
      this.chunkCache.delete(key);
    }

    const x0 = cx * CHUNK_TILES;
    const y0 = cy * CHUNK_TILES;
    const x1 = Math.min(OVERWORLD_SIZE - 1, x0 + CHUNK_TILES - 1);
    const y1 = Math.min(OVERWORLD_SIZE - 1, y0 + CHUNK_TILES - 1);

    const groundOriginX = Math.floor(tileToScreen(x0, y1).sx - GROUND_PAD_X);
    const groundOriginY = Math.floor(tileToScreen(x0, y0).sy - GROUND_PAD_TOP);
    const groundMaxX = Math.ceil(tileToScreen(x1, y0).sx + GROUND_PAD_X);
    const groundMaxY = Math.ceil(tileToScreen(x1, y1).sy + GROUND_PAD_BOTTOM);
    const groundWorldW = groundMaxX - groundOriginX;
    const groundWorldH = groundMaxY - groundOriginY;

    const originX = Math.floor(tileToScreen(x0, y1).sx - CHUNK_PAD_X);
    const originY = Math.floor(tileToScreen(x0, y0).sy - CHUNK_PAD_TOP);
    const maxX = Math.ceil(tileToScreen(x1, y0).sx + CHUNK_PAD_X);
    const maxY = Math.ceil(tileToScreen(x1, y1).sy + CHUNK_PAD_BOTTOM);
    const worldW = maxX - originX;
    const worldH = maxY - originY;

    const groundCanvas = document.createElement('canvas');
    groundCanvas.width = Math.max(1, Math.ceil(groundWorldW * desiredScale));
    groundCanvas.height = Math.max(1, Math.ceil(groundWorldH * desiredScale));
    const gctx = groundCanvas.getContext('2d');
    if (!gctx) return null;

    const propsCanvas = document.createElement('canvas');
    propsCanvas.width = Math.max(1, Math.ceil(worldW * desiredScale));
    propsCanvas.height = Math.max(1, Math.ceil(worldH * desiredScale));
    const pctx = propsCanvas.getContext('2d');
    if (!pctx) return null;

    gctx.setTransform(desiredScale, 0, 0, desiredScale, -groundOriginX * desiredScale, -groundOriginY * desiredScale);
    gctx.imageSmoothingEnabled = true;
    gctx.imageSmoothingQuality = 'high';

    pctx.setTransform(desiredScale, 0, 0, desiredScale, -originX * desiredScale, -originY * desiredScale);
    pctx.imageSmoothingEnabled = true;
    pctx.imageSmoothingQuality = 'high';

    const grid = OVERWORLD_GRID;
    const mx0 = Math.max(0, x0 - 1);
    const my0 = Math.max(0, y0 - 1);
    const mx1 = Math.min(OVERWORLD_SIZE - 1, x1 + 1);
    const my1 = Math.min(OVERWORLD_SIZE - 1, y1 + 1);

    const buildNeighbors = (tx: number, ty: number) => ({
      n: grid[ty - 1]?.[tx],
      s: grid[ty + 1]?.[tx],
      e: grid[ty]?.[tx + 1],
      w: grid[ty]?.[tx - 1],
      ne: grid[ty - 1]?.[tx + 1],
      nw: grid[ty - 1]?.[tx - 1],
      se: grid[ty + 1]?.[tx + 1],
      sw: grid[ty + 1]?.[tx - 1],
      seaN: isOverworldOpenSea(tx, ty - 1),
      seaS: isOverworldOpenSea(tx, ty + 1),
      seaE: isOverworldOpenSea(tx + 1, ty),
      seaW: isOverworldOpenSea(tx - 1, ty),
      wideWaterN: isWideOverworldWater(grid, tx, ty - 1),
      wideWaterS: isWideOverworldWater(grid, tx, ty + 1),
      wideWaterE: isWideOverworldWater(grid, tx + 1, ty),
      wideWaterW: isWideOverworldWater(grid, tx - 1, ty),
    });

    const touchesEastSea = (tx: number, ty: number): boolean => {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (isEastSeaCell(tx + dx, ty + dy)) return true;
        }
      }
      return false;
    };

    const touchesTaihuLake = (tx: number, ty: number): boolean => {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (isTaihuLakeCell(tx + dx, ty + dy)) return true;
        }
      }
      return false;
    };

    const clipCoastContours: CoastContour[] = [];
    const localCoastSlices: CoastContour[] = [];
    const clipShelfContours: CoastContour[] = [];
    const localShelfSlices: CoastContour[] = [];
    const clipLakeContours: CoastContour[] = [];
    const localLakeSlices: CoastContour[] = [];
    const localRiverSlices: RiverPath[] = [];

    if (this.smoothCoastEnabled) {
      for (const c of OVERWORLD_COAST_DATA.contours) {
        const slices = sliceContourForRect(c, groundOriginX, groundOriginY, groundMaxX, groundMaxY, 64);
        if (slices.length > 0) {
          clipCoastContours.push(c);
          for (const s of slices) localCoastSlices.push(s);
        }
      }
      for (const c of OVERWORLD_COAST_DATA.shelfContours) {
        const slices = sliceContourForRect(c, groundOriginX, groundOriginY, groundMaxX, groundMaxY, 64);
        if (slices.length > 0) {
          clipShelfContours.push(c);
          for (const s of slices) localShelfSlices.push(s);
        }
      }
      for (const c of OVERWORLD_COAST_DATA.lakeContours) {
        const slices = sliceContourForRect(c, groundOriginX, groundOriginY, groundMaxX, groundMaxY, 56);
        if (slices.length > 0) {
          clipLakeContours.push(c);
          for (const s of slices) localLakeSlices.push(s);
        }
      }
      for (const rv of OVERWORLD_COAST_DATA.riverPaths) {
        const slices = sliceRiverForRect(rv, groundOriginX, groundOriginY, groundMaxX, groundMaxY, 64);
        for (const s of slices) localRiverSlices.push(s);
      }
    }

    const hasSeaOrShelf = localCoastSlices.length > 0 || localShelfSlices.length > 0;
    if (hasSeaOrShelf || localLakeSlices.length > 0 || localRiverSlices.length > 0) {
      // Exact 10x10 chunk isometric diamond clip so neighboring chunks join with zero seams
      const ct = tileToScreen(x0 - 0.5, y0 - 0.5);
      const cr = tileToScreen(x1 + 0.5, y0 - 0.5);
      const cb = tileToScreen(x1 + 0.5, y1 + 0.5);
      const cl = tileToScreen(x0 - 0.5, y1 + 0.5);
      const cxMid = (cl.sx + cr.sx) * 0.5;
      const cyMid = (ct.sy + cb.sy) * 0.5;
      const expandPt = (px: number, py: number, amt: number): [number, number] => {
        const dx = px - cxMid;
        const dy = py - cyMid;
        const len = Math.hypot(dx, dy) || 1;
        return [px + (dx / len) * amt, py + (dy / len) * amt];
      };
      const [ctX, ctY] = expandPt(ct.sx, ct.sy, 0.7);
      const [crX, crY] = expandPt(cr.sx, cr.sy, 0.7);
      const [cbX, cbY] = expandPt(cb.sx, cb.sy, 0.7);
      const [clX, clY] = expandPt(cl.sx, cl.sy, 0.7);

      gctx.save();
      gctx.beginPath();
      gctx.moveTo(ctX, ctY);
      gctx.lineTo(crX, crY);
      gctx.lineTo(cbX, cbY);
      gctx.lineTo(clX, clY);
      gctx.closePath();
      gctx.clip();

      // Layer 1: Seamless deep↔shallow water fill + subtle ripples (eliminates diamond depth triangles)
      if (hasSeaOrShelf) {
      let deepCount = 0;
      let shallowCount = 0;
      for (let ty = my0; ty <= my1; ty++) {
        for (let tx = mx0; tx <= mx1; tx++) {
          if (!isEastSeaCell(tx, ty)) continue;
          if (grid[ty][tx] === TILES.DEEP_WATER) deepCount++;
          else shallowCount++;
        }
      }

      if (localShelfSlices.length > 0) {
        gctx.fillStyle = getTileTexturePattern(gctx, 'deep_water') || '#1b4867';
        gctx.fillRect(groundOriginX - 2, groundOriginY - 2, groundWorldW + 4, groundWorldH + 4);

        const maskW = Math.max(1, Math.ceil(groundWorldW));
        const maskH = Math.max(1, Math.ceil(groundWorldH));
        const shelfCanvas = this.getCoastScratchCanvas(maskW, maskH);
        const sctx = shelfCanvas.getContext('2d');
        if (sctx) {
          sctx.setTransform(1, 0, 0, 1, 0, 0);
          sctx.globalCompositeOperation = 'source-over';
          sctx.clearRect(0, 0, maskW, maskH);
          sctx.setTransform(1, 0, 0, 1, -groundOriginX, -groundOriginY);
          // Fill shallow interior solid white, then feather outward into deep water with 6 smooth steps
          sctx.fillStyle = '#ffffff';
          traceContourClipPath(sctx, clipShelfContours);
          sctx.fill();

          const shelfSteps = 6;
          for (const sc of localShelfSlices) {
            const mods = sc.points.map((p) => 0.88 + smoothNoise(p.gx, p.gy, 4.5, 8117) * 0.28);
            for (let i = 0; i < shelfSteps; i++) {
              const t = i / (shelfSteps - 1);
              const maxD = 26 - t * 23.5;
              const alpha = i === shelfSteps - 1 ? 0.62 : 0.11 + t * t * 0.24;
              fillCoastRibbon(
                sctx,
                sc,
                (_p, idx) => [-3, maxD * mods[idx]],
                `rgba(255, 255, 255, ${alpha.toFixed(3)})`
              );
            }
          }

          sctx.globalCompositeOperation = 'source-in';
          sctx.fillStyle = getTileTexturePattern(sctx, 'water') || '#30779e';
          sctx.fillRect(groundOriginX - 2, groundOriginY - 2, groundWorldW + 4, groundWorldH + 4);
          gctx.drawImage(shelfCanvas, groundOriginX, groundOriginY, groundWorldW, groundWorldH);
        }
      } else {
        const useDeep = deepCount > shallowCount;
        gctx.fillStyle = getTileTexturePattern(gctx, useDeep ? 'deep_water' : 'water') || (useDeep ? '#1b4867' : '#30779e');
        gctx.fillRect(groundOriginX - 2, groundOriginY - 2, groundWorldW + 4, groundWorldH + 4);
      }

      for (let sum = mx0 + my0; sum <= mx1 + my1; sum++) {
        const txStart = Math.max(mx0, sum - my1);
        const txEnd = Math.min(mx1, sum - my0);
        for (let tx = txStart; tx <= txEnd; tx++) {
          const ty = sum - tx;
          if (!isEastSeaCell(tx, ty)) continue;
          const p = tileToScreen(tx, ty);
          drawIsoTile(gctx, grid[ty][tx], p.sx, p.sy, tx, ty, 0, {
            location: null,
            hasUncollectedBook: false,
            neighbors: buildNeighbors(tx, ty),
            isIndoor: false,
            layer: 'ground',
            skipSeaCoastDecor: true,
            skipWaterFill: true,
          });
        }
      }
      } // end if (hasSeaOrShelf)

      // Taihu-only or inland-river chunk: paint normal land ground first so smooth lake/river passes sit cleanly on top
      if (!hasSeaOrShelf && (localLakeSlices.length > 0 || localRiverSlices.length > 0)) {
        for (let ty = my0; ty <= my1; ty++) {
          for (let tx = mx0; tx <= mx1; tx++) {
            const tile = grid[ty][tx];
            const isRiverOrBridge =
              localRiverSlices.length > 0 && (isNarrowRiverCell(tx, ty) || tile === TILES.BRIDGE);
            if (!isTaihuLakeCell(tx, ty) && !isRiverOrBridge) continue;
            const biome = inferCoveFillBiome(tx, ty);
            const p = tileToScreen(tx, ty);
            const pat = getTileTexturePattern(gctx, biome);
            gctx.fillStyle = pat || (biome === 'snow' ? '#d6e3ed' : biome === 'desert' ? '#c89e5d' : '#557b40');
            gctx.beginPath();
            gctx.moveTo(p.sx, p.sy - 17);
            gctx.lineTo(p.sx + 34, p.sy);
            gctx.lineTo(p.sx, p.sy + 17);
            gctx.lineTo(p.sx - 34, p.sy);
            gctx.closePath();
            gctx.fill();
          }
        }
        for (let sum = mx0 + my0; sum <= mx1 + my1; sum++) {
          const txStart = Math.max(mx0, sum - my1);
          const txEnd = Math.min(mx1, sum - my0);
          for (let tx = txStart; tx <= txEnd; tx++) {
            const ty = sum - tx;
            const tile = grid[ty][tx];
            if (isTaihuLakeCell(tx, ty)) continue;
            if (localRiverSlices.length > 0 && (isNarrowRiverCell(tx, ty) || tile === TILES.BRIDGE)) continue;
            const p = tileToScreen(tx, ty);
            const loc = tile === TILES.LANDMARK ? getLocationAt(tx, ty) : null;
            const drawTile = loc?.hidden ? TILES.DESERT : tile;
            const nearLake = touchesTaihuLake(tx, ty);
            drawIsoTile(gctx, drawTile, p.sx, p.sy, tx, ty, 0, {
              location: loc?.hidden ? null : loc,
              hasUncollectedBook: false,
              neighbors: buildNeighbors(tx, ty),
              isIndoor: false,
              layer: 'ground',
              skipSeaCoastDecor: nearLake,
            });
          }
        }
      }

      if (localCoastSlices.length > 0) {
      // Terrain-aware silky shallow shoals & cliff plunge shadows (sliced to chunk-local points)
      const hasSnowCoast = localCoastSlices.some((c) => c.points.some((p) => snowShoalStrength(p) > 0.05));
      const hasCliffCoast = localCoastSlices.some((c) => c.points.some((p) => cliffStrength(p) > 0.05));

      const shoalSteps = 6;
      for (const c of localCoastSlices) {
        const factors = c.points.map((p) => {
          const s = flatSandStrength(p);
          return s <= 0.04 ? 0 : (0.85 + smoothNoise(p.gx, p.gy, 4.2, 5209) * 0.35) * s;
        });
        for (let i = 0; i < shoalSteps; i++) {
          const t = i / (shoalSteps - 1);
          const maxD = 28 - t * 24;
          const color =
            t < 0.5 ? 'rgba(72, 168, 182, 0.088)' : 'rgba(148, 212, 198, 0.095)';
          fillCoastRibbon(
            gctx,
            c,
            (_p, idx) => (factors[idx] === 0 ? null : [-2, maxD * factors[idx]]),
            color
          );
        }
      }

      if (hasSnowCoast) {
        const snowShoalSteps = 6;
        for (const c of localCoastSlices) {
          const factors = c.points.map((p) => {
            const s = snowShoalStrength(p);
            return s <= 0.04 ? 0 : (0.85 + smoothNoise(p.gx, p.gy, 4.0, 5813) * 0.35) * s;
          });
          for (let i = 0; i < snowShoalSteps; i++) {
            const t = i / (snowShoalSteps - 1);
            const maxD = 26 - t * 22;
            const color =
              t < 0.5 ? 'rgba(104, 162, 198, 0.085)' : 'rgba(176, 214, 234, 0.10)';
            fillCoastRibbon(
              gctx,
              c,
              (_p, idx) => (factors[idx] === 0 ? null : [-2, maxD * factors[idx]]),
              color
            );
          }
        }
      }

      if (hasCliffCoast) {
        for (const c of localCoastSlices) {
          for (let i = 0; i < 6; i++) {
            const t = i / 5;
            const maxD = 12 - t * 8;
            fillCoastRibbon(
              gctx,
              c,
              (p) => {
                const s = cliffStrength(p);
                if (s <= 0.05) return null;
                return [-1, maxD * s + cliffDropY(p) * 0.4];
              },
              'rgba(14, 34, 50, 0.068)'
            );
          }
        }
      }

      // Layer 2: Smooth-clipped land ground (fills concave coves cleanly where curve bulges into water)
      gctx.save();
      traceContourClipPath(gctx, clipCoastContours);
      gctx.clip();

      for (let ty = my0; ty <= my1; ty++) {
        for (let tx = mx0; tx <= mx1; tx++) {
          if (!isEastSeaCell(tx, ty)) continue;
          // Never cove-fill an East Sea cell bordering a river mouth (keeps estuaries wide open)
          if (
            isNarrowRiverCell(tx + 1, ty) ||
            isNarrowRiverCell(tx - 1, ty) ||
            isNarrowRiverCell(tx, ty + 1) ||
            isNarrowRiverCell(tx, ty - 1)
          ) {
            continue;
          }
          let touchesLand = false;
          for (let dy = -1; dy <= 1 && !touchesLand; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (!isEastSeaCell(tx + dx, ty + dy)) {
                touchesLand = true;
                break;
              }
            }
          }
          if (!touchesLand) continue;
          const biome = inferCoveFillBiome(tx, ty);
          const p = tileToScreen(tx, ty);
          const pat = getTileTexturePattern(gctx, biome);
          gctx.fillStyle = pat || (biome === 'snow' ? '#d6e3ed' : biome === 'desert' ? '#c89e5d' : '#557b40');
          gctx.beginPath();
          gctx.moveTo(p.sx, p.sy - 17);
          gctx.lineTo(p.sx + 34, p.sy);
          gctx.lineTo(p.sx, p.sy + 17);
          gctx.lineTo(p.sx - 34, p.sy);
          gctx.closePath();
          gctx.fill();
        }
      }

      for (let sum = mx0 + my0; sum <= mx1 + my1; sum++) {
        const txStart = Math.max(mx0, sum - my1);
        const txEnd = Math.min(mx1, sum - my0);
        for (let tx = txStart; tx <= txEnd; tx++) {
          const ty = sum - tx;
          if (isEastSeaCell(tx, ty)) continue;
          if (isTaihuLakeCell(tx, ty)) {
            const biome = inferCoveFillBiome(tx, ty);
            const lp = tileToScreen(tx, ty);
            const lpat = getTileTexturePattern(gctx, biome);
            gctx.fillStyle = lpat || (biome === 'snow' ? '#d6e3ed' : biome === 'desert' ? '#c89e5d' : '#557b40');
            gctx.beginPath();
            gctx.moveTo(lp.sx, lp.sy - 17);
            gctx.lineTo(lp.sx + 34, lp.sy);
            gctx.lineTo(lp.sx, lp.sy + 17);
            gctx.lineTo(lp.sx - 34, lp.sy);
            gctx.closePath();
            gctx.fill();
            continue;
          }
          const p = tileToScreen(tx, ty);
          const tile = grid[ty][tx];
          if (localRiverSlices.length > 0 && (isNarrowRiverCell(tx, ty) || tile === TILES.BRIDGE)) {
            const biome = inferCoveFillBiome(tx, ty);
            const rpat = getTileTexturePattern(gctx, biome);
            gctx.fillStyle = rpat || (biome === 'snow' ? '#d6e3ed' : biome === 'desert' ? '#c89e5d' : '#557b40');
            gctx.beginPath();
            gctx.moveTo(p.sx, p.sy - 17);
            gctx.lineTo(p.sx + 34, p.sy);
            gctx.lineTo(p.sx, p.sy + 17);
            gctx.lineTo(p.sx - 34, p.sy);
            gctx.closePath();
            gctx.fill();
            continue;
          }
          const loc = tile === TILES.LANDMARK ? getLocationAt(tx, ty) : null;
          const drawTile = loc?.hidden ? TILES.DESERT : tile;
          const nb = buildNeighbors(tx, ty);
          const nearEastSea = touchesEastSea(tx, ty);
          const nearLake = touchesTaihuLake(tx, ty);
          drawIsoTile(gctx, drawTile, p.sx, p.sy, tx, ty, 0, {
            location: loc?.hidden ? null : loc,
            hasUncollectedBook: false,
            neighbors: nearEastSea
              ? {
                  ...nb,
                  seaN: isEastSeaCell(tx, ty - 1),
                  seaS: isEastSeaCell(tx, ty + 1),
                  seaE: isEastSeaCell(tx + 1, ty),
                  seaW: isEastSeaCell(tx - 1, ty),
                }
              : nb,
            isIndoor: false,
            layer: 'ground',
            skipSeaCoastDecor: nearEastSea || nearLake,
          });
        }
      }

      // Layer 3A: Stages 1 & 2 — Continuous warm sand beach (grass/flower/bamboo/forest)
      const hasFlatSand = localCoastSlices.some((c) => c.points.some((p) => flatSandStrength(p) > 0.04));
      if (hasFlatSand) {
        const maskW = Math.max(1, Math.ceil(groundWorldW));
        const maskH = Math.max(1, Math.ceil(groundWorldH));
        const maskCanvas = this.getCoastScratchCanvas(maskW, maskH);
        const mctx = maskCanvas.getContext('2d');
        if (mctx) {
          mctx.setTransform(1, 0, 0, 1, 0, 0);
          mctx.globalCompositeOperation = 'source-over';
          mctx.clearRect(0, 0, maskW, maskH);
          mctx.setTransform(1, 0, 0, 1, -groundOriginX, -groundOriginY);
          mctx.save();
          traceContourClipPath(mctx, clipCoastContours);
          mctx.clip();

          const beachSteps = 7;
          for (const c of localCoastSlices) {
            const widths = c.points.map((p) => {
              const s = flatSandStrength(p);
              return s <= 0.02 ? 0 : s * beachWidthFactor(p);
            });
            for (let i = 0; i < beachSteps; i++) {
              const t = i / (beachSteps - 1);
              const maxW = 24.0 - t * 19.2;
              const alpha = i === beachSteps - 1 ? 0.94 : 0.15 + t * t * 0.28;
              const white = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
              fillCoastRibbon(
                mctx,
                c,
                (_p, idx) => (widths[idx] === 0 ? null : [-maxW * widths[idx], 3]),
                white
              );
            }
          }
          mctx.restore();

          mctx.globalCompositeOperation = 'source-in';
          mctx.fillStyle = getTileTexturePattern(mctx, 'desert') || '#d8be8a';
          mctx.fillRect(groundOriginX - 2, groundOriginY - 2, groundWorldW + 4, groundWorldH + 4);
          mctx.globalCompositeOperation = 'source-atop';
          mctx.fillStyle = 'rgba(246, 232, 198, 0.34)';
          mctx.fillRect(groundOriginX - 2, groundOriginY - 2, groundWorldW + 4, groundWorldH + 4);

          gctx.drawImage(maskCanvas, groundOriginX, groundOriginY, groundWorldW, groundWorldH);
        }

        // Canopy-shaded earthy olive transition glaze where bamboo/forest borders sand
        for (const c of localCoastSlices) {
          for (let i = 0; i < 5; i++) {
            const t = i / 4;
            const innerW = 23.0 - t * 3.5;
            const outerW = 10.5 - t * 2.0;
            fillCoastRibbon(
              gctx,
              c,
              (p) => {
                const s = flatSandStrength(p) * woodlandShare(p);
                if (s <= 0.14) return null;
                const bf = beachWidthFactor(p);
                return [-innerW * s * bf, -outerW * s * bf];
              },
              'rgba(104, 118, 76, 0.055)'
            );
          }
        }

        // Soft damp wet-sand rim hugging the waterline (6 feather steps)
        for (const c of localCoastSlices) {
          for (let i = 0; i < 6; i++) {
            const t = i / 5;
            const rimW = 5.2 - t * 3.4;
            fillCoastRibbon(
              gctx,
              c,
              (p) => {
                const s = flatSandStrength(p);
                if (s <= 0.08) return null;
                return [-rimW * s * beachWidthFactor(p), 1.5];
              },
              'rgba(138, 110, 74, 0.06)'
            );
          }
        }

        // World-seeded organic pebbles and grass/moss tufts along sand↔land margin
        for (const c of localCoastSlices) {
          let nextMark = 0;
          for (let i = 0; i < c.points.length; i++) {
            const p = c.points[i];
            if (p.arcLen < nextMark) continue;
            const s = flatSandStrength(p);
            if (s < 0.36) continue;
            if (p.sx < groundOriginX - 10 || p.sx > groundMaxX + 10 || p.sy < groundOriginY - 10 || p.sy > groundMaxY + 10) {
              nextMark = p.arcLen + 14;
              continue;
            }
            const h1 = hash2D(Math.round(p.gx * 8), Math.round(p.gy * 8), 3109);
            const h2 = hash2D(Math.round(p.gx * 8), Math.round(p.gy * 8), 3187);
            const bw = 18 * s * beachWidthFactor(p);
            const isWood = woodlandShare(p) > 0.45;
            if (h1 > 0.54) {
              const gx = p.sx - p.nx * (bw * (0.72 + h2 * 0.28));
              const gy = p.sy - p.ny * (bw * (0.72 + h2 * 0.28));
              gctx.strokeStyle = isWood ? 'rgba(72, 102, 52, 0.54)' : 'rgba(96, 134, 66, 0.52)';
              gctx.lineWidth = 1.05;
              gctx.beginPath();
              gctx.moveTo(gx - 1.5, gy + 1.5);
              gctx.lineTo(gx - 2.3, gy - 2.2);
              gctx.moveTo(gx + 0.5, gy + 1.5);
              gctx.lineTo(gx + 1.2, gy - 2.8);
              gctx.stroke();
            } else if (h1 < 0.30) {
              const px = p.sx - p.nx * (4.5 + h2 * (bw * 0.45));
              const py = p.sy - p.ny * (4.5 + h2 * (bw * 0.45));
              gctx.fillStyle = isWood
                ? h2 > 0.5 ? 'rgba(112, 104, 86, 0.50)' : 'rgba(150, 142, 120, 0.48)'
                : h2 > 0.5 ? 'rgba(138, 122, 98, 0.46)' : 'rgba(182, 168, 140, 0.48)';
              gctx.beginPath();
              gctx.ellipse(px, py, 1.3 + h2 * 0.9, 0.8 + h2 * 0.4, h1 * Math.PI, 0, Math.PI * 2);
              gctx.fill();
            }
            nextMark = p.arcLen + 11 + h2 * 10;
          }
        }
      }

      // Layer 3B: Stage 3 — Cold snow shingle shoal (snow.jpg + cool slate-blue wash, zero yellow sand)
      if (hasSnowCoast) {
        const maskW = Math.max(1, Math.ceil(groundWorldW));
        const maskH = Math.max(1, Math.ceil(groundWorldH));
        const snowCanvas = this.getCoastScratchCanvas(maskW, maskH);
        const nctx = snowCanvas.getContext('2d');
        if (nctx) {
          nctx.setTransform(1, 0, 0, 1, 0, 0);
          nctx.globalCompositeOperation = 'source-over';
          nctx.clearRect(0, 0, maskW, maskH);
          nctx.setTransform(1, 0, 0, 1, -groundOriginX, -groundOriginY);
          nctx.save();
          traceContourClipPath(nctx, clipCoastContours);
          nctx.clip();
          const snowSteps = 6;
          for (const c of localCoastSlices) {
            const widths = c.points.map((p) => {
              const s = snowShoalStrength(p);
              return s <= 0.02 ? 0 : s * beachWidthFactor(p);
            });
            for (let i = 0; i < snowSteps; i++) {
              const t = i / (snowSteps - 1);
              const maxW = 22 - t * 17.5;
              const alpha = i === snowSteps - 1 ? 0.92 : 0.16 + t * t * 0.28;
              fillCoastRibbon(
                nctx,
                c,
                (_p, idx) => (widths[idx] === 0 ? null : [-maxW * widths[idx], 3]),
                `rgba(255, 255, 255, ${alpha.toFixed(3)})`
              );
            }
          }
          nctx.restore();
          nctx.globalCompositeOperation = 'source-in';
          nctx.fillStyle = getTileTexturePattern(nctx, 'snow') || '#d6e3ed';
          nctx.fillRect(groundOriginX - 2, groundOriginY - 2, groundWorldW + 4, groundWorldH + 4);
          nctx.globalCompositeOperation = 'source-atop';
          nctx.fillStyle = 'rgba(154, 178, 198, 0.44)';
          nctx.fillRect(groundOriginX - 2, groundOriginY - 2, groundWorldW + 4, groundWorldH + 4);

          gctx.drawImage(snowCanvas, groundOriginX, groundOriginY, groundWorldW, groundWorldH);
        }

        // Cool icy wet-slate waterline rim
        for (const c of localCoastSlices) {
          for (let i = 0; i < 5; i++) {
            const t = i / 4;
            const rimW = 5.0 - t * 3.2;
            fillCoastRibbon(
              gctx,
              c,
              (p) => {
                const s = snowShoalStrength(p);
                if (s <= 0.08) return null;
                return [-rimW * s * beachWidthFactor(p), 1.5];
              },
              'rgba(88, 116, 138, 0.068)'
            );
          }
        }

        // Cool grey shingle pebbles & frost specks along snow shoal
        for (const c of localCoastSlices) {
          let nextMark = 0;
          for (let i = 0; i < c.points.length; i++) {
            const p = c.points[i];
            if (p.arcLen < nextMark) continue;
            const s = snowShoalStrength(p);
            if (s < 0.36) continue;
            if (p.sx < groundOriginX - 10 || p.sx > groundMaxX + 10 || p.sy < groundOriginY - 10 || p.sy > groundMaxY + 10) {
              nextMark = p.arcLen + 14;
              continue;
            }
            const h1 = hash2D(Math.round(p.gx * 8), Math.round(p.gy * 8), 4211);
            const h2 = hash2D(Math.round(p.gx * 8), Math.round(p.gy * 8), 4273);
            const bw = 16 * s * beachWidthFactor(p);
            const px = p.sx - p.nx * (4.0 + h2 * (bw * 0.52));
            const py = p.sy - p.ny * (4.0 + h2 * (bw * 0.52));
            gctx.fillStyle = h1 > 0.45 ? 'rgba(118, 138, 156, 0.48)' : 'rgba(232, 242, 250, 0.52)';
            gctx.beginPath();
            gctx.ellipse(px, py, 1.3 + h2 * 0.85, 0.8 + h2 * 0.4, h1 * Math.PI, 0, Math.PI * 2);
            gctx.fill();
            nextMark = p.arcLen + 11 + h2 * 9;
          }
        }
      }

      // Layer 3C: Stage 4 — Weathered rocky cliff-top ledge inside land clip
      if (hasCliffCoast) {
        for (const c of localCoastSlices) {
          for (let i = 0; i < 8; i++) {
            const t = i / 7;
            const rimW = 12 - t * 8.5;
            fillCoastRibbon(
              gctx,
              c,
              (p) => {
                const s = cliffStrength(p);
                if (s <= 0.06) return null;
                return [-rimW * s, 2];
              },
              'rgba(98, 94, 86, 0.14)'
            );
          }
          // Subtle frosted highlight on snow-mountain cliff tops
          for (let i = 0; i < 4; i++) {
            const t = i / 3;
            const rimW = 7 - t * 4;
            fillCoastRibbon(
              gctx,
              c,
              (p) => {
                const s = cliffStrength(p);
                if (s <= 0.08 || p.weights.snowMountain < 0.12) return null;
                return [-rimW * s, 1.5];
              },
              'rgba(182, 198, 214, 0.14)'
            );
          }
        }
      }

      gctx.restore(); // release land clip

      // Extrude vertical rocky cliff walls on mountain segments (outside land clip, before surf)
      if (hasCliffCoast) {
        const cliffBounds = {
          minX: groundOriginX,
          minY: groundOriginY,
          maxX: groundMaxX,
          maxY: groundMaxY,
        };
        for (const c of localCoastSlices) {
          drawCoastCliffWalls(gctx, c, cliffBounds);
        }
      }

      // Layer 4: Organic broken surf foam + cliff-foot spray (attenuated near docks & river mouths)
      for (const c of localCoastSlices) {
        fillCoastRibbon(
          gctx,
          c,
          (p) => {
            const m = openCoastMask(p);
            if (m <= 0.08) return null;
            const dOff = cliffStrength(p) > 0.25 ? cliffDropY(p) * 0.45 : 0;
            const wave = 0.85 + smoothNoise(p.gx, p.gy, 2.8, 7103) * 0.45;
            return [-0.4 + dOff, (3.6 * wave + dOff) * m];
          },
          'rgba(226, 248, 255, 0.19)'
        );

        fillCoastRibbon(
          gctx,
          c,
          (p) => {
            const m = openCoastMask(p);
            if (m <= 0.28) return null;
            const cliff = cliffStrength(p) > 0.25;
            const dOff = cliff ? cliffDropY(p) * 0.55 + 0.8 : 0;
            const signal = smoothNoise(p.gx, p.gy, 2.4, 7307) * 2 - 1;
            const t = clamp01((signal + (cliff ? 0.35 : 0.16)) / 0.55);
            if (t <= 0.04) return null;
            const halfW = (0.3 + t * (cliff ? 1.15 : 0.85)) * m;
            const center = 1.0 + t * 0.7 + dOff;
            return [center - halfW, center + halfW];
          },
          'rgba(248, 253, 255, 0.58)'
        );

        fillCoastRibbon(
          gctx,
          c,
          (p) => {
            const m = openCoastMask(p);
            if (m <= 0.35) return null;
            const cliff = cliffStrength(p) > 0.25;
            const dOff = cliff ? cliffDropY(p) * 0.55 + 1.2 : 0;
            const signal = smoothNoise(p.gx, p.gy, 3.1, 7523) * 2 - 1;
            const t = clamp01((signal - 0.12) / 0.48);
            if (t <= 0.05) return null;
            const halfW = (0.2 + t * 0.55) * m;
            const center = 6.2 + t * 1.4 + dOff;
            return [center - halfW, center + halfW];
          },
          'rgba(224, 248, 255, 0.28)'
        );
      }
      } // end if (localCoastSlices.length > 0)

      // Smooth Taihu Lake (太湖) & Yanziwu garden isle pass (textured Jiangnan earthen bank + reeds + jade shallows)
      if (localLakeSlices.length > 0) {
        // Feathered world-space road.jpg earthen-pebble bank verge onto land along (nx, ny)
        const maskW = Math.max(1, Math.ceil(groundWorldW));
        const maskH = Math.max(1, Math.ceil(groundWorldH));
        const bankCanvas = this.getCoastScratchCanvas(maskW, maskH);
        const bctx = bankCanvas.getContext('2d');
        if (bctx) {
          bctx.setTransform(1, 0, 0, 1, 0, 0);
          bctx.globalCompositeOperation = 'source-over';
          bctx.clearRect(0, 0, maskW, maskH);
          bctx.setTransform(1, 0, 0, 1, -groundOriginX, -groundOriginY);
          const bankSteps = 6;
          for (const lc of localLakeSlices) {
            const factors = lc.points.map((p) => {
              const m = openCoastMask(p);
              return m <= 0.08 ? 0 : (0.78 + smoothNoise(p.gx, p.gy, 3.0, 9413) * 0.48) * m;
            });
            for (let i = 0; i < bankSteps; i++) {
              const t = i / (bankSteps - 1);
              const maxD = 14.5 - t * 12;
              const alpha = i === bankSteps - 1 ? 0.90 : 0.16 + t * t * 0.28;
              fillCoastRibbon(
                bctx,
                lc,
                (_p, idx) => (factors[idx] === 0 ? null : [-1.5, maxD * factors[idx]]),
                `rgba(255, 255, 255, ${alpha.toFixed(3)})`
              );
            }
          }
          bctx.globalCompositeOperation = 'source-in';
          bctx.fillStyle = getTileTexturePattern(bctx, 'road') || '#a8946e';
          bctx.fillRect(groundOriginX - 2, groundOriginY - 2, groundWorldW + 4, groundWorldH + 4);
          bctx.globalCompositeOperation = 'source-atop';
          bctx.fillStyle = 'rgba(158, 150, 114, 0.28)';
          bctx.fillRect(groundOriginX - 2, groundOriginY - 2, groundWorldW + 4, groundWorldH + 4);
          gctx.drawImage(bankCanvas, groundOriginX, groundOriginY, groundWorldW, groundWorldH);
        }

        // Damp earthen shoreline rim (4 steps)
        for (const lc of localLakeSlices) {
          for (let i = 0; i < 4; i++) {
            const t = i / 3;
            const maxD = 3.8 - t * 2.4;
            fillCoastRibbon(
              gctx,
              lc,
              (p) => {
                const m = openCoastMask(p);
                if (m <= 0.08) return null;
                return [-0.5, maxD * m];
              },
              'rgba(88, 76, 52, 0.095)'
            );
          }
        }

        // Clip to smooth Taihu Lake polygon (evenodd carves out Yanziwu island cleanly)
        gctx.save();
        traceContourClipPath(gctx, clipLakeContours);
        gctx.clip('evenodd');

        gctx.fillStyle = getTileTexturePattern(gctx, 'water') || '#30779e';
        gctx.fillRect(groundOriginX - 2, groundOriginY - 2, groundWorldW + 4, groundWorldH + 4);

        // Soft 5-step Jiangnan jade-teal shallow lake margin inward (-13px..+1px)
        for (const lc of localLakeSlices) {
          const masks = lc.points.map((p) => {
            const m = openCoastMask(p);
            return m <= 0.08 ? 0 : m;
          });
          for (let i = 0; i < 5; i++) {
            const t = i / 4;
            const dIn = 13 - t * 10;
            fillCoastRibbon(
              gctx,
              lc,
              (_p, idx) => (masks[idx] === 0 ? null : [-dIn * masks[idx], 1.5]),
              'rgba(116, 186, 182, 0.086)'
            );
          }
        }

        // Subtle animated ripples & glints inside Taihu Lake
        for (let sum = mx0 + my0; sum <= mx1 + my1; sum++) {
          const txStart = Math.max(mx0, sum - my1);
          const txEnd = Math.min(mx1, sum - my0);
          for (let tx = txStart; tx <= txEnd; tx++) {
            const ty = sum - tx;
            if (!isTaihuLakeCell(tx, ty)) continue;
            const lp = tileToScreen(tx, ty);
            drawIsoTile(gctx, TILES.WATER, lp.sx, lp.sy, tx, ty, 0, {
              location: null,
              hasUncollectedBook: false,
              neighbors: buildNeighbors(tx, ty),
              isIndoor: false,
              layer: 'ground',
              skipSeaCoastDecor: true,
              skipWaterFill: true,
            });
          }
        }

        // Delicate broken lakeside water shimmer (attenuated at docks and river inlets/outlets)
        for (const lc of localLakeSlices) {
          fillCoastRibbon(
            gctx,
            lc,
            (p) => {
              const m = openCoastMask(p);
              if (m <= 0.35) return null;
              const signal = smoothNoise(p.gx, p.gy, 2.8, 9127) * 2 - 1;
              const t = clamp01((signal + 0.1) / 0.6);
              if (t <= 0.04) return null;
              const halfW = (0.3 + t * 0.65) * m;
              const center = -1.1 - t * 0.4;
              return [center - halfW, center + halfW];
            },
            'rgba(228, 248, 255, 0.34)'
          );
        }

        gctx.restore(); // release lake clip

        // Soft 4-step water-to-earth edge feather straddling the waterline so no hard vector line remains
        for (const lc of localLakeSlices) {
          for (let i = 0; i < 4; i++) {
            const t = i / 3;
            const pad = 2.8 - t * 1.6;
            fillCoastRibbon(
              gctx,
              lc,
              (p) => {
                const m = openCoastMask(p);
                if (m <= 0.15) return null;
                return [-pad * m, (pad * 0.78) * m];
              },
              'rgba(124, 166, 142, 0.075)'
            );
          }

          // World-seeded mossy stones, lakeside reeds & soft grass tufts breaking up the bank silhouette
          let nextMark = 0;
          for (let i = 0; i < lc.points.length; i++) {
            const p = lc.points[i];
            if (p.arcLen < nextMark) continue;
            if (openCoastMask(p) <= 0.45) continue;
            if (p.sx < groundOriginX - 10 || p.sx > groundMaxX + 10 || p.sy < groundOriginY - 10 || p.sy > groundMaxY + 10) {
              nextMark = p.arcLen + 14;
              continue;
            }
            const h1 = hash2D(Math.round(p.gx * 8), Math.round(p.gy * 8), 9511);
            const h2 = hash2D(Math.round(p.gx * 8), Math.round(p.gy * 8), 9587);
            if (h1 < 0.36) {
              const bx = p.sx + p.nx * (1.2 + h2 * 4.2);
              const by = p.sy + p.ny * (1.2 + h2 * 4.2);
              gctx.fillStyle = h2 > 0.5 ? '#7b786e' : '#9c9688';
              gctx.beginPath();
              gctx.ellipse(bx, by, 1.8 + h2 * 1.4, 1.0 + h2 * 0.6, h1 * Math.PI, 0, Math.PI * 2);
              gctx.fill();
            } else if (h1 < 0.68) {
              const rx = p.sx + p.nx * (0.5 + h2 * 4.5);
              const ry = p.sy + p.ny * (0.5 + h2 * 4.5);
              gctx.strokeStyle = 'rgba(68, 110, 52, 0.72)';
              gctx.lineWidth = 1.05;
              gctx.beginPath();
              gctx.moveTo(rx - 1.4, ry + 1.2);
              gctx.lineTo(rx - 2.6, ry - 4.6 - h2 * 2);
              gctx.moveTo(rx + 0.3, ry + 1.2);
              gctx.lineTo(rx + 0.8, ry - 5.4 - h2 * 2);
              gctx.moveTo(rx + 2.0, ry + 1.2);
              gctx.lineTo(rx + 3.0, ry - 3.8 - h2 * 1.5);
              gctx.stroke();
            } else {
              const gx = p.sx + p.nx * (5.5 + h2 * 5.0);
              const gy = p.sy + p.ny * (5.5 + h2 * 5.0);
              gctx.strokeStyle = 'rgba(96, 134, 66, 0.56)';
              gctx.lineWidth = 1.0;
              gctx.beginPath();
              gctx.moveTo(gx - 1.2, gy + 1.2);
              gctx.lineTo(gx - 2.0, gy - 2.0);
              gctx.moveTo(gx + 0.8, gy + 1.2);
              gctx.lineTo(gx + 1.5, gy - 2.4);
              gctx.stroke();
            }
            nextMark = p.arcLen + 13 + h2 * 9;
          }
        }
      }

      // Smooth feathered inland riverbanks (strictly clipped to land) & alpha-feathered river water
      if (localRiverSlices.length > 0) {
        const maskW = Math.max(1, Math.ceil(groundWorldW));
        const maskH = Math.max(1, Math.ceil(groundWorldH));
        const rBankCanvas = this.getCoastScratchCanvas(maskW, maskH);
        const rbctx = rBankCanvas.getContext('2d');
        if (rbctx) {
          rbctx.setTransform(1, 0, 0, 1, 0, 0);
          rbctx.globalCompositeOperation = 'source-over';
          rbctx.clearRect(0, 0, maskW, maskH);
          rbctx.setTransform(1, 0, 0, 1, -groundOriginX, -groundOriginY);

          if (clipCoastContours.length > 0) {
            rbctx.save();
            traceContourClipPath(rbctx, clipCoastContours);
            rbctx.clip();
          }
          const rBankSteps = 5;
          for (const rv of localRiverSlices) {
            const mods = rv.points.map((p) =>
              p.bankFactor <= 0.12 ? 0 : (0.78 + smoothNoise(p.gx, p.gy, 3.0, 6571) * 0.44) * p.bankFactor
            );
            for (let i = 0; i < rBankSteps; i++) {
              const t = i / (rBankSteps - 1);
              const extraD = 10.5 - t * 8.0;
              const alpha = i === rBankSteps - 1 ? 0.88 : 0.16 + t * t * 0.28;
              fillRiverRibbon(
                rbctx,
                rv,
                (p, idx) => {
                  const m = mods[idx];
                  if (m === 0) return null;
                  return [-(p.halfWidth + extraD * m), -p.halfWidth + 1.5];
                },
                `rgba(255, 255, 255, ${alpha.toFixed(3)})`
              );
              fillRiverRibbon(
                rbctx,
                rv,
                (p, idx) => {
                  const m = mods[idx];
                  if (m === 0) return null;
                  return [p.halfWidth - 1.5, p.halfWidth + extraD * m];
                },
                `rgba(255, 255, 255, ${alpha.toFixed(3)})`
              );
            }
          }
          if (clipCoastContours.length > 0) {
            rbctx.restore();
          }
          if (clipLakeContours.length > 0) {
            rbctx.globalCompositeOperation = 'destination-out';
            traceContourClipPath(rbctx, clipLakeContours);
            rbctx.fill('evenodd');
          }

          rbctx.globalCompositeOperation = 'source-in';
          rbctx.fillStyle = getTileTexturePattern(rbctx, 'road') || '#a8946e';
          rbctx.fillRect(groundOriginX - 2, groundOriginY - 2, groundWorldW + 4, groundWorldH + 4);
          rbctx.globalCompositeOperation = 'source-atop';
          rbctx.fillStyle = 'rgba(154, 146, 108, 0.28)';
          rbctx.fillRect(groundOriginX - 2, groundOriginY - 2, groundWorldW + 4, groundWorldH + 4);

          // Damp earthen river rim (3 steps, clipped strictly to the land-masked bank)
          for (const rv of localRiverSlices) {
            for (let i = 0; i < 3; i++) {
              const t = i / 2;
              const extraD = 3.2 - t * 1.8;
              fillRiverRibbon(
                rbctx,
                rv,
                (p) => {
                  if (p.bankFactor <= 0.12) return null;
                  return [-(p.halfWidth + extraD * p.bankFactor), -p.halfWidth + 1.0];
                },
                'rgba(86, 74, 52, 0.14)'
              );
              fillRiverRibbon(
                rbctx,
                rv,
                (p) => {
                  if (p.bankFactor <= 0.12) return null;
                  return [p.halfWidth - 1.0, p.halfWidth + extraD * p.bankFactor];
                },
                'rgba(86, 74, 52, 0.14)'
              );
            }
          }
          gctx.drawImage(rBankCanvas, groundOriginX, groundOriginY, groundWorldW, groundWorldH);

          // Continuous flared river water with alpha-feathered open mouths (reuses rBankCanvas)
          rbctx.setTransform(1, 0, 0, 1, 0, 0);
          rbctx.globalCompositeOperation = 'source-over';
          rbctx.clearRect(0, 0, maskW, maskH);
          rbctx.setTransform(1, 0, 0, 1, -groundOriginX, -groundOriginY);
          const riverWaterPat = getTileTexturePattern(rbctx, 'water') || '#30779e';
          for (const rv of localRiverSlices) {
            fillRiverRibbon(rbctx, rv, (p) => [-p.halfWidth, p.halfWidth], riverWaterPat);

            // Soft 3-step jade-teal shallow margin hugging both riverbanks
            rbctx.globalCompositeOperation = 'source-atop';
            for (let i = 0; i < 3; i++) {
              const t = i / 2;
              const wIn = 3.8 - t * 2.2;
              fillRiverRibbon(
                rbctx,
                rv,
                (p) => {
                  if (p.bankFactor <= 0.1) return null;
                  const d = Math.min(p.halfWidth * 0.45, wIn * p.bankFactor);
                  return [-p.halfWidth, -p.halfWidth + d];
                },
                'rgba(116, 186, 182, 0.095)'
              );
              fillRiverRibbon(
                rbctx,
                rv,
                (p) => {
                  if (p.bankFactor <= 0.1) return null;
                  const d = Math.min(p.halfWidth * 0.45, wIn * p.bankFactor);
                  return [p.halfWidth - d, p.halfWidth];
                },
                'rgba(116, 186, 182, 0.095)'
              );
            }
            rbctx.globalCompositeOperation = 'source-over';

            // Feather open river mouths smoothly into sea/lake water to eliminate hard diagonal seams
            const fadeLen = rv.startOpen && rv.endOpen ? 24 : 34;
            const featherTip = (atStart: boolean): void => {
              const pTip = atStart ? rv.points[0] : rv.points[rv.points.length - 1];
              const pIn = atStart
                ? rv.points[Math.min(rv.points.length - 1, 2)]
                : rv.points[Math.max(0, rv.points.length - 3)];
              const dx = pIn.sx - pTip.sx;
              const dy = pIn.sy - pTip.sy;
              const len = Math.hypot(dx, dy) || 1;
              const ux = dx / len;
              const uy = dy / len;
              const padW = pTip.halfWidth + 16;

              const grad = rbctx.createLinearGradient(
                pTip.sx - ux * 4,
                pTip.sy - uy * 4,
                pTip.sx + ux * fadeLen,
                pTip.sy + uy * fadeLen
              );
              grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
              grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

              rbctx.save();
              rbctx.globalCompositeOperation = 'destination-out';
              rbctx.fillStyle = grad;
              rbctx.beginPath();
              rbctx.moveTo(pTip.sx - ux * 6 - pTip.nx * padW, pTip.sy - uy * 6 - pTip.ny * padW);
              rbctx.lineTo(pTip.sx - ux * 6 + pTip.nx * padW, pTip.sy - uy * 6 + pTip.ny * padW);
              rbctx.lineTo(pTip.sx + ux * fadeLen + pTip.nx * padW, pTip.sy + uy * fadeLen + pTip.ny * padW);
              rbctx.lineTo(pTip.sx + ux * fadeLen - pTip.nx * padW, pTip.sy + uy * fadeLen - pTip.ny * padW);
              rbctx.closePath();
              rbctx.fill();
              rbctx.restore();
            };
            if (rv.startOpen && rv.points.length >= 2) featherTip(true);
            if (rv.endOpen && rv.points.length >= 2) featherTip(false);
          }
          gctx.drawImage(rBankCanvas, groundOriginX, groundOriginY, groundWorldW, groundWorldH);
        }

        for (const rv of localRiverSlices) {
          // Soft water-to-bank edge feather straddling both waterlines (matching Taihu Lake)
          for (let i = 0; i < 3; i++) {
            const t = i / 2;
            const pad = 2.4 - t * 1.4;
            fillRiverRibbon(
              gctx,
              rv,
              (p) => (p.bankFactor <= 0.18 ? null : [-p.halfWidth - pad, -p.halfWidth + pad * 0.7]),
              'rgba(124, 166, 142, 0.065)'
            );
            fillRiverRibbon(
              gctx,
              rv,
              (p) => (p.bankFactor <= 0.18 ? null : [p.halfWidth - pad * 0.7, p.halfWidth + pad]),
              'rgba(124, 166, 142, 0.065)'
            );
          }

          // Subtle world-seeded flow ripples along river centerline (skip under bridges)
          let nextRipple = 0;
          gctx.strokeStyle = 'rgba(226, 246, 255, 0.28)';
          gctx.lineWidth = 1.05;
          for (let i = 1; i < rv.points.length - 1; i++) {
            const p = rv.points[i];
            if (p.arcLen < nextRipple || p.bridgeMask > 0.4) continue;
            if (p.sx < groundOriginX - 8 || p.sx > groundMaxX + 8 || p.sy < groundOriginY - 8 || p.sy > groundMaxY + 8) {
              nextRipple = p.arcLen + 18;
              continue;
            }
            const h1 = hash2D(Math.round(p.gx * 6), Math.round(p.gy * 6), 6619);
            const h2 = hash2D(Math.round(p.gx * 6), Math.round(p.gy * 6), 6679);
            const off = (h1 - 0.5) * p.halfWidth * 0.9;
            const rx = p.sx + p.nx * off;
            const ry = p.sy + p.ny * off;
            const tx = -p.ny;
            const ty = p.nx;
            const rLen = 4.5 + h2 * 4.5;
            gctx.beginPath();
            gctx.moveTo(rx - tx * rLen, ry - ty * rLen * 0.55);
            gctx.lineTo(rx + tx * rLen, ry + ty * rLen * 0.55);
            gctx.stroke();
            nextRipple = p.arcLen + 18 + h2 * 14;
          }

          // Sparse mossy stones & lakeside reeds breaking up riverbank silhouettes
          let nextMark = 0;
          for (let i = 0; i < rv.points.length; i++) {
            const p = rv.points[i];
            if (p.arcLen < nextMark || p.bankFactor <= 0.5 || p.bridgeMask >= 0.2) continue;
            if (p.sx < groundOriginX - 10 || p.sx > groundMaxX + 10 || p.sy < groundOriginY - 10 || p.sy > groundMaxY + 10) {
              nextMark = p.arcLen + 16;
              continue;
            }
            const h1 = hash2D(Math.round(p.gx * 8), Math.round(p.gy * 8), 6709);
            const h2 = hash2D(Math.round(p.gx * 8), Math.round(p.gy * 8), 6779);
            const side = h1 > 0.5 ? 1 : -1;
            const mx = p.sx + p.nx * side * (p.halfWidth + 1.2 + h2 * 3.0);
            const my = p.sy + p.ny * side * (p.halfWidth + 1.2 + h2 * 3.0);
            if (h1 < 0.34 || (h1 >= 0.5 && h1 < 0.67)) {
              gctx.fillStyle = h2 > 0.5 ? '#7b786e' : '#9c9688';
              gctx.beginPath();
              gctx.ellipse(mx, my, 1.5 + h2 * 1.1, 0.85 + h2 * 0.5, h1 * Math.PI, 0, Math.PI * 2);
              gctx.fill();
            } else {
              gctx.strokeStyle = 'rgba(68, 110, 52, 0.66)';
              gctx.lineWidth = 1.0;
              gctx.beginPath();
              gctx.moveTo(mx - 1.2, my + 1.0);
              gctx.lineTo(mx - 2.2, my - 3.8 - h2 * 1.8);
              gctx.moveTo(mx + 0.6, my + 1.0);
              gctx.lineTo(mx + 1.2, my - 4.4 - h2 * 1.6);
              gctx.stroke();
            }
            nextMark = p.arcLen + 16 + h2 * 12;
          }
        }

        // Draw bridges cleanly above the smooth river water
        for (let ty = my0; ty <= my1; ty++) {
          for (let tx = mx0; tx <= mx1; tx++) {
            if (grid[ty][tx] !== TILES.BRIDGE) continue;
            const bp = tileToScreen(tx, ty);
            drawIsoTile(gctx, TILES.BRIDGE, bp.sx, bp.sy, tx, ty, 0, {
              location: null,
              hasUncollectedBook: false,
              neighbors: buildNeighbors(tx, ty),
              isIndoor: false,
              layer: 'ground',
              skipWaterFill: true,
            });
          }
        }
      }

      gctx.restore(); // release chunk diamond clip

      // Props pass stays identical in back-to-front isometric order for [x0..x1, y0..y1]
      for (let sum = x0 + y0; sum <= x1 + y1; sum++) {
        const txStart = Math.max(x0, sum - y1);
        const txEnd = Math.min(x1, sum - y0);
        for (let tx = txStart; tx <= txEnd; tx++) {
          const ty = sum - tx;
          const tile = grid[ty][tx];
          const loc = tile === TILES.LANDMARK ? getLocationAt(tx, ty) : null;
          const drawTile = loc?.hidden ? TILES.DESERT : tile;
          if (
            drawTile === TILES.FOREST ||
            drawTile === TILES.BAMBOO ||
            drawTile === TILES.PEACH_TREE ||
            drawTile === TILES.MOUNTAIN ||
            drawTile === TILES.DOCK ||
            drawTile === TILES.LANDMARK
          ) {
            const p = tileToScreen(tx, ty);
            let px = p.sx;
            let py = p.sy;
            if (isCoastalTreeTile(drawTile)) {
              const adj = OVERWORLD_TREE_OFFSETS.get(ty * OVERWORLD_SIZE + tx);
              if (adj) {
                if (adj.skip) continue;
                px += adj.dx;
                py += adj.dy;
              }
            }
            drawIsoTile(pctx, drawTile, px, py, tx, ty, 0, {
              location: loc?.hidden ? null : loc,
              hasUncollectedBook: false,
              neighbors: buildNeighbors(tx, ty),
              isIndoor: false,
              layer: 'props',
            });
          }
        }
      }
    } else {
      for (let sum = x0 + y0; sum <= x1 + y1; sum++) {
        const txStart = Math.max(x0, sum - y1);
        const txEnd = Math.min(x1, sum - y0);
        for (let tx = txStart; tx <= txEnd; tx++) {
          const ty = sum - tx;
          const p = tileToScreen(tx, ty);
          const tile = grid[ty][tx];
          if (localRiverSlices.length > 0 && (isNarrowRiverCell(tx, ty) || tile === TILES.BRIDGE)) {
            const biome = inferCoveFillBiome(tx, ty);
            const rpat = getTileTexturePattern(gctx, biome);
            gctx.fillStyle = rpat || (biome === 'snow' ? '#d6e3ed' : biome === 'desert' ? '#c89e5d' : '#557b40');
            gctx.beginPath();
            gctx.moveTo(p.sx, p.sy - 17);
            gctx.lineTo(p.sx + 34, p.sy);
            gctx.lineTo(p.sx, p.sy + 17);
            gctx.lineTo(p.sx - 34, p.sy);
            gctx.closePath();
            gctx.fill();
            continue;
          }
          const loc = tile === TILES.LANDMARK ? getLocationAt(tx, ty) : null;
          const drawTile = loc?.hidden ? TILES.DESERT : tile;
          const neighbors = buildNeighbors(tx, ty);
          const tileOpts = {
            location: loc?.hidden ? null : loc,
            hasUncollectedBook: false,
            neighbors,
            isIndoor: false,
          };
          drawIsoTile(gctx, drawTile, p.sx, p.sy, tx, ty, 0, { ...tileOpts, layer: 'ground' });
          if (
            drawTile === TILES.FOREST ||
            drawTile === TILES.BAMBOO ||
            drawTile === TILES.PEACH_TREE ||
            drawTile === TILES.MOUNTAIN ||
            drawTile === TILES.DOCK ||
            drawTile === TILES.LANDMARK
          ) {
            let px = p.sx;
            let py = p.sy;
            if (this.smoothCoastEnabled && isCoastalTreeTile(drawTile)) {
              const adj = OVERWORLD_TREE_OFFSETS.get(ty * OVERWORLD_SIZE + tx);
              if (adj) {
                if (adj.skip) continue;
                px += adj.dx;
                py += adj.dy;
              }
            }
            drawIsoTile(pctx, drawTile, px, py, tx, ty, 0, { ...tileOpts, layer: 'props' });
          }
        }
      }
    }

    const chunk: OverworldChunk = {
      groundCanvas,
      groundOriginX,
      groundOriginY,
      groundWorldW,
      groundWorldH,
      propsCanvas,
      originX,
      originY,
      worldW,
      worldH,
    };
    this.chunkCache.set(key, chunk);
    if (!deferEvict && this.chunkCache.size > MAX_CACHED_CHUNKS) {
      const oldestKey = this.chunkCache.keys().next().value;
      if (oldestKey !== undefined) {
        const oldest = this.chunkCache.get(oldestKey);
        if (oldest) releaseChunk(oldest);
        this.chunkCache.delete(oldestKey);
      }
    }
    return chunk;
  }

  private renderOverworldGroundChunks(ctx: CanvasRenderingContext2D): boolean {
    if (typeof document === 'undefined') return false;
    this.ensureChunkCacheState();
    const minSx = this.camX - this.width * 0.5 - 64;
    const maxSx = this.camX + this.width * 0.5 + 64;
    const minSy = this.camY - this.height * 0.5 - 64;
    const maxSy = this.camY + this.height * 0.5 + 80;

    const numChunks = Math.ceil(OVERWORLD_SIZE / CHUNK_TILES);
    const visible: OverworldChunk[] = [];
    const visibleKeys = new Set<string>();
    let bakedThisFrame = 0;

    for (let csum = 0; csum <= (numChunks - 1) * 2; csum++) {
      const cxStart = Math.max(0, csum - (numChunks - 1));
      const cxEnd = Math.min(numChunks - 1, csum);
      for (let cx = cxStart; cx <= cxEnd; cx++) {
        const cy = csum - cx;
        const x0 = cx * CHUNK_TILES;
        const y0 = cy * CHUNK_TILES;
        const x1 = Math.min(OVERWORLD_SIZE - 1, x0 + CHUNK_TILES - 1);
        const y1 = Math.min(OVERWORLD_SIZE - 1, y0 + CHUNK_TILES - 1);

        const cMinX = tileToScreen(x0, y1).sx - CHUNK_PAD_X;
        const cMaxX = tileToScreen(x1, y0).sx + CHUNK_PAD_X;
        if (cMaxX < minSx || cMinX > maxSx) continue;
        const cMinY = tileToScreen(x0, y0).sy - CHUNK_PAD_TOP;
        const cMaxY = tileToScreen(x1, y1).sy + CHUNK_PAD_BOTTOM;
        if (cMaxY < minSy || cMinY > maxSy) continue;

        const key = `${cx},${cy}`;
        const wasCached = this.chunkCache.has(key);
        const chunk = this.getOrBuildOverworldChunk(cx, cy, true);
        if (!chunk) return false;
        if (!wasCached) bakedThisFrame++;
        visible.push(chunk);
        visibleKeys.add(key);
      }
    }
    if (visible.length === 0) return false;
    const prevSmoothing = ctx.imageSmoothingQuality;
    ctx.imageSmoothingQuality = 'low';
    // Pass 1: all ground diamonds across all chunks so no later tile/chunk clips an earlier landmark
    for (const chunk of visible) {
      if (chunk.groundCanvas.width === 0 || chunk.groundCanvas.height === 0) continue;
      ctx.drawImage(
        chunk.groundCanvas,
        chunk.groundOriginX,
        chunk.groundOriginY,
        chunk.groundWorldW,
        chunk.groundWorldH
      );
    }
    // Pass 2: all tall props (landmarks, mountains, trees, docks) in back-to-front isometric order
    for (const chunk of visible) {
      if (chunk.propsCanvas.width === 0 || chunk.propsCanvas.height === 0) continue;
      ctx.drawImage(chunk.propsCanvas, chunk.originX, chunk.originY, chunk.worldW, chunk.worldH);
    }
    ctx.imageSmoothingQuality = prevSmoothing;

    // Idle-frame pre-warm: bake at most 1 nearest border chunk strictly below prune limit (no eviction loop)
    const prewarmCap = Math.max(MAX_CACHED_CHUNKS, visibleKeys.size + 20);
    if (bakedThisFrame === 0 && this.chunkCache.size < prewarmCap) {
      const pMinSx = minSx - 220;
      const pMaxSx = maxSx + 220;
      const pMinSy = minSy - 120;
      const pMaxSy = maxSy + 120;
      let bestDistSq = Infinity;
      let bestCx = -1;
      let bestCy = -1;
      for (let cy = 0; cy < numChunks; cy++) {
        for (let cx = 0; cx < numChunks; cx++) {
          const key = `${cx},${cy}`;
          if (this.chunkCache.has(key)) continue;
          const x0 = cx * CHUNK_TILES;
          const y0 = cy * CHUNK_TILES;
          const x1 = Math.min(OVERWORLD_SIZE - 1, x0 + CHUNK_TILES - 1);
          const y1 = Math.min(OVERWORLD_SIZE - 1, y0 + CHUNK_TILES - 1);
          const cMinX = tileToScreen(x0, y1).sx - CHUNK_PAD_X;
          const cMaxX = tileToScreen(x1, y0).sx + CHUNK_PAD_X;
          if (cMaxX < pMinSx || cMinX > pMaxSx) continue;
          const cMinY = tileToScreen(x0, y0).sy - CHUNK_PAD_TOP;
          const cMaxY = tileToScreen(x1, y1).sy + CHUNK_PAD_BOTTOM;
          if (cMaxY < pMinSy || cMinY > pMaxSy) continue;
          const midX = (cMinX + cMaxX) * 0.5;
          const midY = (cMinY + cMaxY) * 0.5;
          const dSq = (midX - this.camX) * (midX - this.camX) + (midY - this.camY) * (midY - this.camY);
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            bestCx = cx;
            bestCy = cy;
          }
        }
      }
      if (bestCx >= 0) {
        this.getOrBuildOverworldChunk(bestCx, bestCy, true);
        visibleKeys.add(`${bestCx},${bestCy}`);
      }
    }

    this.pruneChunkCache(visibleKeys);
    return true;
  }

  getCameraTarget(targetX: number, targetY: number): Coord {
    const pos = tileToScreen(targetX, targetY);
    return { x: pos.sx, y: pos.sy };
  }

  snapCamera(tx: number, ty: number): void {
    const p = tileToScreen(tx, ty);
    this.camX = p.sx;
    this.camY = p.sy;
  }

  updateCamera(tx: number, ty: number, dt: number): void {
    const p = tileToScreen(tx, ty);
    const dx = p.sx - this.camX;
    const dy = p.sy - this.camY;
    if (dx * dx + dy * dy < 0.04) {
      this.camX = p.sx;
      this.camY = p.sy;
      return;
    }
    // Smooth exponential damping that filters 4-way grid staircase jitter into a silky glide
    const lerp = 1 - Math.exp(-dt * 0.009);
    this.camX += dx * lerp;
    this.camY += dy * lerp;
  }

  screenPointToTile(clientX: number, clientY: number): Coord {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left - this.width / 2 + this.camX;
    const sy = clientY - rect.top - this.height / 2 + this.camY;
    return screenToTile(sx, sy);
  }

  tileToCanvasPoint(tx: number, ty: number): Coord {
    const p = tileToScreen(tx, ty);
    return {
      x: p.sx - this.camX + this.width / 2,
      y: p.sy - this.camY + this.height / 2,
    };
  }

  renderWorld(
    ctx: CanvasRenderingContext2D,
    state: RenderWorldState,
    scene: SceneDef | null,
    hoverTile: Coord | null,
    time: number,
    isMoving: boolean,
    visualPlayerPos: Coord | null = null,
    walkDestination: Coord | null = null
  ): void {
    const isOverworld = state.mode === 'overworld' || !scene;
    const grid = isOverworld ? OVERWORLD_GRID : scene.grid;
    const w = isOverworld ? OVERWORLD_SIZE : scene.width;
    const h = isOverworld ? OVERWORLD_SIZE : scene.height;
    const playerPos = isOverworld ? state.overworldPos : state.scenePos || scene.spawn;
    const vp = visualPlayerPos || playerPos;

    const halfW = this.width * 0.5 + 96;
    const topCull = -this.height * 0.5 - 64;
    const botCull = this.height * 0.5 + 150;
    const camTile = screenToTile(this.camX, this.camY);
    const viewRadY = Math.ceil((this.height * 0.5 + 150) / 16) + 2;
    const viewRadDiff = Math.ceil(halfW / 32) + 2;
    const minSum = Math.floor(camTile.x + camTile.y) - viewRadY;
    const maxSum = Math.ceil(camTile.x + camTile.y) + viewRadY;
    const minDiff = Math.floor(camTile.x - camTile.y) - viewRadDiff;
    const maxDiff = Math.ceil(camTile.x - camTile.y) + viewRadDiff;

    const entitiesByKey = new Map<string, ((sx: number, sy: number) => void)[]>();
    const pushEntity = (key: string, fn: (sx: number, sy: number) => void): void => {
      const list = entitiesByKey.get(key);
      if (list) list.push(fn);
      else entitiesByKey.set(key, [fn]);
    };

    const playerTile = grid[playerPos.y]?.[playerPos.x];
    const onWater = isOverworld && (playerTile === TILES.WATER || playerTile === TILES.DEEP_WATER);
    const playerDrawScreen = tileToScreen(vp.x, vp.y);
    const playerDepthX = Math.max(0, Math.min(w - 1, Math.round(vp.x)));
    const playerDepthY = Math.max(0, Math.min(h - 1, Math.round(vp.y)));

    // Track boat wake trail when sailing on East Sea water
    if (onWater) {
      if (
        !this.lastWakePos ||
        Math.hypot(playerDrawScreen.sx - this.lastWakePos.sx, playerDrawScreen.sy - this.lastWakePos.sy) >= 9
      ) {
        this.boatWake.push({ sx: playerDrawScreen.sx, sy: playerDrawScreen.sy + 6, bornAt: time });
        if (this.boatWake.length > 18) this.boatWake.shift();
        this.lastWakePos = { sx: playerDrawScreen.sx, sy: playerDrawScreen.sy };
      }
    } else if (this.boatWake.length > 0) {
      this.lastWakePos = null;
    }
    while (this.boatWake.length > 0 && time - this.boatWake[0].bornAt > 1800) {
      this.boatWake.shift();
    }

    pushEntity(tileKey(playerDepthX, playerDepthY), () => {
      if (this.boatWake.length > 0) {
        this.renderBoatWake(ctx, time);
      }
      drawCharacterSprite(ctx, playerDrawScreen.sx, playerDrawScreen.sy, state.party[0]?.sprite, {
        facing: state.facing,
        time,
        isMoving,
        isBoat: onWater,
        isPlayer: true,
        name: state.party[0]?.name || '',
      });
    });

    if (!isOverworld && scene) {
      const openedChests = state.openedChests || [];
      for (const ch of scene.chests || []) {
        const opened = openedChests.includes(ch.id);
        const flipChest = ch.x >= scene.width / 2;
        pushEntity(tileKey(ch.x, ch.y), (sx, sy) => drawChest(ctx, sx, sy, opened, time, flipChest));
      }
      const centerDiff = (scene.width - scene.height) / 2;
      for (const npc of getSceneNpcs(scene.id, state)) {
        const prof =
          (npc.companionId && COMPANIONS_RECORD[npc.companionId]) ||
          (npc.enemyProfile && ENEMIES_RECORD[npc.enemyProfile]) ||
          (npc.profile && NPC_PROFILES_RECORD[npc.profile]) ||
          undefined;
        const npcFacing: Facing = npc.facing ?? (npc.x - npc.y < centerDiff ? 'e' : 's');
        pushEntity(tileKey(npc.x, npc.y), (sx, sy) => {
          drawCharacterSprite(ctx, sx, sy, prof?.sprite, {
            facing: npcFacing,
            time,
            name: npc.name,
          });
        });
      }
    }

    const sMin = Math.max(0, minSum);
    const sMax = Math.min(w + h - 2, maxSum);
    const labels: { sx: number; sy: number; name: string; locId?: string }[] = [];
    const mistAnchors: { sx: number; sy: number; seed: number }[] = [];

    const usedBakedChunks = isOverworld && this.renderOverworldGroundChunks(ctx);

    if (usedBakedChunks) {
      // Destination ripple & polished hover reticle on top of baked terrain
      const hasDest =
        walkDestination &&
        walkDestination.x >= 0 &&
        walkDestination.y >= 0 &&
        walkDestination.x < w &&
        walkDestination.y < h;
      if (hasDest && walkDestination) {
        const dp = tileToScreen(walkDestination.x, walkDestination.y);
        drawWorldTargetMarker(ctx, dp.sx, dp.sy, time, 'destination');
      }
      if (
        hoverTile &&
        hoverTile.x >= 0 &&
        hoverTile.y >= 0 &&
        hoverTile.x < w &&
        hoverTile.y < h &&
        !(hasDest && walkDestination && hoverTile.x === walkDestination.x && hoverTile.y === walkDestination.y)
      ) {
        const hp = tileToScreen(hoverTile.x, hoverTile.y);
        drawWorldTargetMarker(ctx, hp.sx, hp.sy, time, 'hover');
      }

      // Draw hidden landmarks dynamically on top of baked desert chunks
      // (unrevealed hidden landmarks fill the 2-tile back-row notch flush with the ridge)
      for (const loc of LOCATIONS) {
        if (!loc.hidden) continue;
        if (isLocationRevealed(loc, state)) {
          const p = tileToScreen(loc.x, loc.y);
          if (Math.abs(p.sx - this.camX) > halfW) continue;
          const dy = p.sy - this.camY;
          if (dy < topCull || dy > botCull) continue;
          drawIsoTile(ctx, TILES.LANDMARK, p.sx, p.sy, loc.x, loc.y, time, {
            location: loc,
            hasUncollectedBook: false,
            isIndoor: false,
            layer: 'props',
          });
        } else {
          for (const [mx, my] of [
            [loc.x - 1, loc.y - 1],
            [loc.x, loc.y - 1],
          ] as const) {
            if (mx < 0 || my < 0 || mx >= w || my >= h) continue;
            const p = tileToScreen(mx, my);
            if (Math.abs(p.sx - this.camX) > halfW) continue;
            const dy = p.sy - this.camY;
            if (dy < topCull || dy > botCull) continue;
            drawIsoTile(ctx, TILES.MOUNTAIN, p.sx, p.sy, mx, my, time, {
              location: null,
              hasUncollectedBook: false,
              neighbors: {
                n: grid[my - 1]?.[mx],
                s: grid[my + 1]?.[mx],
                e: grid[my]?.[mx + 1],
                w: grid[my]?.[mx - 1],
                ne: grid[my - 1]?.[mx + 1],
                nw: grid[my - 1]?.[mx - 1],
                se: grid[my + 1]?.[mx + 1],
                sw: grid[my + 1]?.[mx - 1],
              },
              isIndoor: false,
              layer: 'props',
            });
          }
        }
      }

      // Draw player (and boat wake)
      const playerEnts = entitiesByKey.get(tileKey(playerDepthX, playerDepthY));
      if (playerEnts) {
        for (const drawFn of playerEnts) drawFn(playerDrawScreen.sx, playerDrawScreen.sy);
      }

      // Re-draw only the small neighborhood of foreground tall props directly in front of the player,
      // clipped strictly to the player/boat sprite bounds so a closer prop can never overwrite a
      // further-forward landmark or cliff outside the player's silhouette (e.g. Xiake Island stele).
      const playerSum = playerDepthX + playerDepthY;
      const ocMinX = Math.max(0, playerDepthX - 2);
      const ocMaxX = Math.min(w - 1, playerDepthX + 5);
      const ocMinY = Math.max(0, playerDepthY - 2);
      const ocMaxY = Math.min(h - 1, playerDepthY + 5);
      const ocMaxSum = Math.min(w + h - 2, playerSum + 6);
      ctx.save();
      ctx.beginPath();
      ctx.rect(playerDrawScreen.sx - 44, playerDrawScreen.sy - 84, 88, 98);
      ctx.clip();
      for (let sum = playerSum + 1; sum <= ocMaxSum; sum++) {
        const txStart = Math.max(ocMinX, sum - ocMaxY);
        const txEnd = Math.min(ocMaxX, sum - ocMinY);
        for (let tx = txStart; tx <= txEnd; tx++) {
          const ty = sum - tx;
          const tile = grid[ty][tx];
          if (
            tile !== TILES.FOREST &&
            tile !== TILES.BAMBOO &&
            tile !== TILES.PEACH_TREE &&
            tile !== TILES.MOUNTAIN &&
            tile !== TILES.DOCK &&
            tile !== TILES.LANDMARK
          ) {
            continue;
          }
          const p = tileToScreen(tx, ty);
          if (Math.abs(p.sx - playerDrawScreen.sx) > 105) continue;
          if (p.sy < playerDrawScreen.sy - 8 || p.sy > playerDrawScreen.sy + 145) continue;
          let px = p.sx;
          let py = p.sy;
          if (this.smoothCoastEnabled && isCoastalTreeTile(tile)) {
            const adj = OVERWORLD_TREE_OFFSETS.get(ty * OVERWORLD_SIZE + tx);
            if (adj) {
              if (adj.skip) continue;
              px += adj.dx;
              py += adj.dy;
            }
          }
          const loc = tile === TILES.LANDMARK ? getLocationAt(tx, ty) : null;
          if (loc?.hidden && !isLocationRevealed(loc, state)) continue;
          const needNeighbors = tile === TILES.FOREST || tile === TILES.MOUNTAIN || tile === TILES.DOCK;
          const neighbors = needNeighbors
            ? {
                n: grid[ty - 1]?.[tx],
                s: grid[ty + 1]?.[tx],
                e: grid[ty]?.[tx + 1],
                w: grid[ty]?.[tx - 1],
                ne: grid[ty - 1]?.[tx + 1],
                nw: grid[ty - 1]?.[tx - 1],
                se: grid[ty + 1]?.[tx + 1],
                sw: grid[ty + 1]?.[tx - 1],
              }
            : undefined;
          drawIsoTile(ctx, tile, px, py, tx, ty, time, {
            location: loc,
            hasUncollectedBook: false,
            neighbors,
            isIndoor: false,
            layer: 'props',
          });
        }
      }
      ctx.restore();

      // Collect visible landmark plaques directly from the LOCATIONS table (skip unrevealed hidden locations)
      for (const loc of LOCATIONS) {
        if (!isLocationRevealed(loc, state)) continue;
        const p = tileToScreen(loc.x, loc.y);
        if (Math.abs(p.sx - this.camX) > halfW) continue;
        const dy = p.sy - this.camY;
        if (dy < topCull || dy > botCull) continue;
        labels.push({
          sx: p.sx,
          sy: p.sy - getLandmarkLabelOffset(loc),
          name: loc.name,
          locId: loc.id,
        });
      }

      // Collect visible precomputed mountain mist anchors
      if (!this.lowPowerMode) {
        for (const a of OVERWORLD_MIST_ANCHORS) {
          if (Math.abs(a.sx - this.camX) > halfW) continue;
          const dy = a.sy - this.camY;
          if (dy < topCull || dy > botCull) continue;
          mistAnchors.push(a);
        }
      }
    } else {
      const sceneBiomeOverride = (() => {
        if (!scene) return undefined;
        const loc = LOCATIONS.find((l) => l.sceneId === scene.id);
        if (!loc) return undefined;
        let snow = 0;
        let desert = 0;
        let grass = 0;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nt = OVERWORLD_GRID[loc.y + dy]?.[loc.x + dx];
            if (nt === TILES.SNOW) snow++;
            else if (nt === TILES.DESERT) desert++;
            else if (
              nt === TILES.GRASS ||
              nt === TILES.FLOWER ||
              nt === TILES.FOREST ||
              nt === TILES.BAMBOO ||
              nt === TILES.PEACH_TREE
            ) {
              grass++;
            }
          }
        }
        if (snow >= desert && snow >= grass && snow > 0) return 'snow' as const;
        if (desert > grass && desert > 0) return 'desert' as const;
        return 'grass' as const;
      })();
      const isSceneOpenSea = (nx: number, ny: number): boolean => {
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) return false;
        if (!isWaterTile(grid[ny][nx])) return false;
        return nx === 0 || ny === 0 || nx === w - 1 || ny === h - 1;
      };
      for (let sum = sMin; sum <= sMax; sum++) {
        const xStart = Math.max(0, sum - (h - 1), Math.floor((sum + minDiff) * 0.5));
        const xEnd = Math.min(w - 1, sum, Math.ceil((sum + maxDiff) * 0.5));
        for (let tx = xStart; tx <= xEnd; tx++) {
          const ty = sum - tx;
          const p = tileToScreen(tx, ty);
          if (Math.abs(p.sx - this.camX) > halfW) continue;
          const dy = p.sy - this.camY;
          if (dy < topCull || dy > botCull) continue;

          const tile = grid[ty][tx];
          const loc = isOverworld && tile === TILES.LANDMARK ? getLocationAt(tx, ty) : null;
          const neighbors = {
            n: grid[ty - 1]?.[tx],
            s: grid[ty + 1]?.[tx],
            e: grid[ty]?.[tx + 1],
            w: grid[ty]?.[tx - 1],
            ne: grid[ty - 1]?.[tx + 1],
            nw: grid[ty - 1]?.[tx - 1],
            se: grid[ty + 1]?.[tx + 1],
            sw: grid[ty + 1]?.[tx - 1],
            seaN: isOverworld ? isOverworldOpenSea(tx, ty - 1) : isSceneOpenSea(tx, ty - 1),
            seaS: isOverworld ? isOverworldOpenSea(tx, ty + 1) : isSceneOpenSea(tx, ty + 1),
            seaE: isOverworld ? isOverworldOpenSea(tx + 1, ty) : isSceneOpenSea(tx + 1, ty),
            seaW: isOverworld ? isOverworldOpenSea(tx - 1, ty) : isSceneOpenSea(tx - 1, ty),
            wideWaterN: isOverworld ? isWideOverworldWater(grid, tx, ty - 1) : false,
            wideWaterS: isOverworld ? isWideOverworldWater(grid, tx, ty + 1) : false,
            wideWaterE: isOverworld ? isWideOverworldWater(grid, tx + 1, ty) : false,
            wideWaterW: isOverworld ? isWideOverworldWater(grid, tx - 1, ty) : false,
          };

          drawIsoTile(ctx, tile, p.sx, p.sy, tx, ty, time, {
            location: loc,
            hasUncollectedBook: false,
            neighbors,
            isIndoor: !isOverworld,
            biomeOverride: sceneBiomeOverride,
          });

          if (!this.lowPowerMode && isOverworld && tile === TILES.MOUNTAIN) {
            const mCount =
              (neighbors.n === TILES.MOUNTAIN ? 1 : 0) +
              (neighbors.s === TILES.MOUNTAIN ? 1 : 0) +
              (neighbors.e === TILES.MOUNTAIN ? 1 : 0) +
              (neighbors.w === TILES.MOUNTAIN ? 1 : 0);
            const seed = hash2D(tx, ty, 881);
            if (mCount >= 2 && seed > 0.8) {
              mistAnchors.push({ sx: p.sx, sy: p.sy - 14, seed });
            }
          }

          if (walkDestination && walkDestination.x === tx && walkDestination.y === ty) {
            drawWorldTargetMarker(ctx, p.sx, p.sy, time, 'destination');
          } else if (hoverTile && hoverTile.x === tx && hoverTile.y === ty) {
            drawWorldTargetMarker(ctx, p.sx, p.sy, time, 'hover');
          }

          const ents = entitiesByKey.get(tileKey(tx, ty));
          if (ents) {
            for (const drawFn of ents) drawFn(p.sx, p.sy);
          }

          if (loc) {
            labels.push({
              sx: p.sx,
              sy: p.sy - getLandmarkLabelOffset(loc),
              name: loc.name,
              locId: loc.id,
            });
          }
        }
      }
    }

    // Living overworld atmospheric layers (world-space): mountain mist, cloud shadows, flying cranes
    if (isOverworld) {
      if (!this.lowPowerMode) {
        this.renderMountainMist(ctx, mistAnchors, time);
        this.renderCloudShadows(ctx, time);
      }
      this.renderFlyingCranes(ctx, time);
    }

    // Traditional lacquer landmark plaques
    const isEn = getLang() === 'en';
    ctx.font = isEn
      ? '600 12px "Cinzel", "EB Garamond", Georgia, serif'
      : '14px "Ma Shan Zheng", "Yuji Boku", "WuxiaBrush", "LXGW WenKai TC", "WuxiaKaiti", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const lb of labels) {
      const display = lb.locId
        ? tLocationName({ id: lb.locId, name: lb.name }, state.playerName)
        : t(lb.name);
      const tw = ctx.measureText(display).width;
      const pw = tw + 14;
      const ph = 20;
      const px = lb.sx - pw / 2;
      const py = lb.sy - ph / 2;

      ctx.fillStyle = 'rgba(20, 14, 10, 0.84)';
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, 4);
      ctx.fill();

      ctx.strokeStyle = 'rgba(224, 179, 84, 0.42)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#f0e2c4';
      ctx.fillText(display, lb.sx, lb.sy + 0.5);
    }
    ctx.textBaseline = 'alphabetic';
  }

  private renderBoatWake(ctx: CanvasRenderingContext2D, time: number): void {
    for (const node of this.boatWake) {
      const age = (time - node.bornAt) / 1800;
      if (age < 0 || age >= 1) continue;
      const alpha = (1 - age) * 0.44;
      const rx = 8 + age * 20;
      const ry = 3.5 + age * 9;
      ctx.strokeStyle = `rgba(225, 248, 255, ${alpha})`;
      ctx.lineWidth = 1.4 - age * 0.7;
      ctx.beginPath();
      ctx.ellipse(node.sx, node.sy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private renderMountainMist(
    ctx: CanvasRenderingContext2D,
    anchors: { sx: number; sy: number; seed: number }[],
    time: number
  ): void {
    if (anchors.length === 0) return;
    const sprite = this.mistSprite;
    const tSec = time * 0.001;
    if (sprite) {
      const prevAlpha = ctx.globalAlpha;
      for (const a of anchors) {
        const driftX = Math.sin(tSec * 0.28 + a.seed * 18) * 18;
        const driftY = Math.cos(tSec * 0.19 + a.seed * 11) * 4;
        const mx = a.sx + driftX;
        const my = a.sy + driftY;
        const rx = 38 + (a.seed - 0.8) * 90;
        const ry = rx * 0.34;
        ctx.globalAlpha = 0.75 + Math.sin(tSec * 0.4 + a.seed * 25) * 0.25;
        ctx.drawImage(sprite, mx - rx, my - ry, rx * 2, ry * 2);
      }
      ctx.globalAlpha = prevAlpha;
      return;
    }
    for (const a of anchors) {
      const driftX = Math.sin(tSec * 0.28 + a.seed * 18) * 18;
      const driftY = Math.cos(tSec * 0.19 + a.seed * 11) * 4;
      const mx = a.sx + driftX;
      const my = a.sy + driftY;
      const rx = 38 + (a.seed - 0.8) * 90;
      const ry = rx * 0.34;
      const pulse = 0.75 + Math.sin(tSec * 0.4 + a.seed * 25) * 0.25;

      ctx.save();
      ctx.translate(mx, my);
      ctx.scale(1, ry / rx);
      const grad = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
      grad.addColorStop(0, `rgba(234, 242, 248, ${0.2 * pulse})`);
      grad.addColorStop(0.55, `rgba(222, 234, 244, ${0.09 * pulse})`);
      grad.addColorStop(1, 'rgba(222, 234, 244, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private renderCloudShadows(ctx: CanvasRenderingContext2D, time: number): void {
    // Repeating world-space cloud shadow field drifting lazily SE across the Jianghu
    const sprite = this.cloudSprite;
    const cellW = 540;
    const cellH = 340;
    const driftX = time * 0.011;
    const driftY = time * 0.0045;
    const minCx = Math.floor((this.camX - this.width * 0.7 - driftX) / cellW);
    const maxCx = Math.ceil((this.camX + this.width * 0.7 - driftX) / cellW);
    const minCy = Math.floor((this.camY - this.height * 0.7 - driftY) / cellH);
    const maxCy = Math.ceil((this.camY + this.height * 0.7 - driftY) / cellH);

    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const h1 = hash2D(cx + 200, cy + 200, 313);
        if (h1 < 0.35) continue;
        const h2 = hash2D(cx + 200, cy + 200, 719);
        const sx = cx * cellW + h1 * cellW * 0.7 + driftX;
        const sy = cy * cellH + h2 * cellH * 0.7 + driftY;
        const r = 115 + h2 * 75;

        if (sprite) {
          const rx = r * 1.45;
          const ry = r * 0.56;
          ctx.drawImage(sprite, sx - rx, sy - ry, rx * 2, ry * 2);
          continue;
        }

        ctx.save();
        ctx.translate(sx, sy);
        ctx.scale(1.45, 0.56);
        const grad = ctx.createRadialGradient(0, 0, r * 0.12, 0, 0, r);
        grad.addColorStop(0, 'rgba(12, 18, 28, 0.11)');
        grad.addColorStop(0.6, 'rgba(12, 18, 28, 0.05)');
        grad.addColorStop(1, 'rgba(12, 18, 28, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  private renderFlyingCranes(ctx: CanvasRenderingContext2D, time: number): void {
    // Graceful white wuxia cranes gliding high above the overworld in small V-formations
    const tSec = time * 0.001;
    const spanW = 1400;
    const spanH = 900;
    for (let flock = 0; flock < 3; flock++) {
      const speed = 22 + flock * 5;
      const rawX = tSec * speed + flock * 470;
      const rawY = tSec * (8 + flock * 2) + flock * 290;
      // Anchor flock near camera modulo world span so players occasionally spot cranes anywhere on the map
      const baseX = this.camX - spanW / 2 + (((rawX - (this.camX - spanW / 2)) % spanW) + spanW) % spanW;
      const baseY = this.camY - spanH / 2 + (((rawY - (this.camY - spanH / 2)) % spanH) + spanH) % spanH;

      const birdCount = flock === 1 ? 3 : 2;
      for (let b = 0; b < birdCount; b++) {
        const bx = baseX - b * 16 + Math.sin(tSec * 0.9 + flock + b) * 3;
        const by = baseY + (b === 1 ? -9 : b === 2 ? 9 : 0) + Math.cos(tSec * 1.1 + b) * 2;
        const flap = Math.sin(tSec * 6.5 + flock * 2.3 + b * 1.1) * 4.2;

        // Soft distant ground shadow
        ctx.fillStyle = 'rgba(14, 18, 24, 0.14)';
        ctx.beginPath();
        ctx.ellipse(bx + 12, by + 34, 4.5, 1.8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Ink-wash white crane wings
        ctx.strokeStyle = 'rgba(248, 246, 238, 0.88)';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx - 6, by - flap);
        ctx.quadraticCurveTo(bx - 2, by - 2.5, bx, by);
        ctx.quadraticCurveTo(bx + 2, by - 2.5, bx + 6, by - flap);
        ctx.stroke();

        // Tiny dark crane wingtips & body dot
        ctx.fillStyle = 'rgba(38, 36, 34, 0.72)';
        ctx.beginPath();
        ctx.arc(bx + 1.2, by + 0.3, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  renderBattle(ctx: CanvasRenderingContext2D, battle: BattleState, hoverTile: Coord | null, time: number): void {
    const { width: w, height: h, grid } = battle;
    const active = getActiveUnit(battle);
    const reachable = battle.phase === 'move' && active?.team === 'ally' ? getReachableForActive(battle) : null;

    let skillDef: SkillDef | null = null;
    let aoeSet: Set<string> | null = null;
    if (battle.phase === 'skill_target' && battle.selectedSkillId) {
      skillDef = SKILLS_RECORD[battle.selectedSkillId] || null;
    }
    let itemDef: ItemDef | null = null;
    if (battle.phase === 'item_target' && battle.selectedItemId) {
      itemDef = ITEMS_RECORD[battle.selectedItemId] || null;
    }

    if (active && hoverTile && (skillDef || itemDef)) {
      const throwingDef = itemDef && itemDef.type === 'throwing' ? itemDef : null;
      const range = skillDef ? skillDef.range : throwingDef ? throwingDef.range || 4 : 1;
      const pattern = skillDef ? skillDef.pattern : throwingDef && throwingDef.radius ? 'diamond' : 'single';
      const radius = skillDef ? skillDef.radius : throwingDef ? throwingDef.radius || 0 : 0;
      if (pattern === 'self_aoe' || manhattan(active, hoverTile) <= range) {
        const tiles = getAffectedTiles(active, hoverTile, pattern, range, radius, w, h);
        aoeSet = new Set(tiles.map((t) => tileKey(t.x, t.y)));
      }
    }

    // Soft diorama shadow beneath the 16x16 battle stage
    const topP = tileToScreen(0, 0);
    const rightP = tileToScreen(w - 1, 0);
    const botP = tileToScreen(w - 1, h - 1);
    const leftP = tileToScreen(0, h - 1);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.beginPath();
    ctx.moveTo(topP.sx, topP.sy - 10);
    ctx.lineTo(rightP.sx + 34, rightP.sy + 14);
    ctx.lineTo(botP.sx, botP.sy + 32);
    ctx.lineTo(leftP.sx - 34, leftP.sy + 14);
    ctx.closePath();
    ctx.fill();

    const unitsByKey = new Map<string, BattleUnit>();
    for (const u of battle.units) {
      if (u.hp <= 0) continue;
      unitsByKey.set(tileKey(u.x, u.y), u);
    }

    const pulse = 0.55 + Math.sin(time * 0.0065) * 0.25;

    for (let sum = 0; sum <= w + h - 2; sum++) {
      for (let tx = 0; tx < w; tx++) {
        const ty = sum - tx;
        if (ty < 0 || ty >= h) continue;
        const p = tileToScreen(tx, ty);
        const neighbors = {
          n: grid[ty - 1]?.[tx],
          s: grid[ty + 1]?.[tx],
          e: grid[ty]?.[tx + 1],
          w: grid[ty]?.[tx - 1],
          ne: grid[ty - 1]?.[tx + 1],
          nw: grid[ty - 1]?.[tx - 1],
          se: grid[ty + 1]?.[tx + 1],
          sw: grid[ty + 1]?.[tx - 1],
        };
        drawIsoTile(ctx, grid[ty][tx], p.sx, p.sy, tx, ty, time, {
          neighbors,
          isIndoor: true,
          alwaysDrawProp: true,
        });

        const k = tileKey(tx, ty);
        if (reachable && reachable.has(k)) {
          drawTileOverlay(
            ctx,
            p.sx,
            p.sy,
            `rgba(86, 178, 232, ${0.18 + pulse * 0.12})`,
            `rgba(140, 218, 255, ${0.42 + pulse * 0.25})`,
            1.1
          );
        } else if (
          active &&
          skillDef &&
          (skillDef.pattern === 'self_aoe'
            ? manhattan(active, { x: tx, y: ty }) <= skillDef.radius
            : manhattan(active, { x: tx, y: ty }) <= skillDef.range)
        ) {
          const isHeal = skillDef.category === 'medical';
          drawTileOverlay(
            ctx,
            p.sx,
            p.sy,
            isHeal ? 'rgba(91, 191, 144, 0.24)' : 'rgba(217, 74, 56, 0.2)',
            isHeal ? 'rgba(130, 235, 180, 0.45)' : 'rgba(255, 130, 112, 0.4)',
            1
          );
        } else if (
          active &&
          itemDef &&
          itemDef.type === 'throwing' &&
          manhattan(active, { x: tx, y: ty }) <= (itemDef.range || 4)
        ) {
          drawTileOverlay(ctx, p.sx, p.sy, 'rgba(255, 173, 90, 0.22)', 'rgba(255, 200, 120, 0.45)', 1);
        }

        if (aoeSet && aoeSet.has(k)) {
          drawTileOverlay(ctx, p.sx, p.sy, `rgba(244, 210, 122, ${0.28 + pulse * 0.16})`, '#ffe494', 2);
        } else if (hoverTile && hoverTile.x === tx && hoverTile.y === ty) {
          drawTileOverlay(ctx, p.sx, p.sy, 'rgba(255,255,255,0.16)', '#fff2c2', 1.7);
        }

        const unit = unitsByKey.get(k);
        if (unit) {
          drawCharacterSprite(ctx, p.sx, p.sy, unit.sprite, {
            facing: unit.facing,
            time,
            isActive: Boolean(active && active.uid === unit.uid),
            isPlayer: unit.id === 'xiao_xiami' || unit.id === 'hero',
            inBattle: true,
            lunge: unit.lunge || 0,
            hpRatio: unit.hp / Math.max(1, unit.maxHp),
            mpRatio: unit.mp / Math.max(1, unit.maxMp),
            team: unit.team,
            name: unit.name,
            poisoned: unit.poisonLevel > 0,
          });
        }
      }
    }
  }

  renderAtmosphere(
    ctx: CanvasRenderingContext2D,
    state: GameState | null,
    scene: SceneDef | null,
    battle: BattleState | null,
    time: number
  ): void {
    const w = this.width;
    const h = this.height;

    // Subtle ambient drifting particles in overworld
    if (!this.lowPowerMode && !battle && (!state || state.mode === 'overworld' || !scene)) {
      const pos = state?.overworldPos || { x: Math.floor(OVERWORLD_SIZE / 2), y: Math.floor(OVERWORLD_SIZE / 2) };
      const isSnow = pos.y < 24;
      const isDesert = pos.x < 22 && pos.y >= 24;
      const tSec = time * 0.001;

      for (const m of this.motes) {
        const px = ((m.x + tSec * m.vx + Math.sin(tSec * 0.7 + m.phase) * 0.025) % 1 + 1) % 1;
        const py = ((m.y + tSec * m.vy) % 1 + 1) % 1;
        const x = px * w;
        const y = py * h;
        const alpha = 0.28 + Math.sin(tSec * 1.4 + m.phase) * 0.16;

        if (isSnow) {
          ctx.fillStyle = `rgba(235, 245, 255, ${alpha + 0.18})`;
          ctx.beginPath();
          ctx.arc(x, y, m.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (isDesert) {
          ctx.fillStyle = `rgba(235, 198, 130, ${alpha * 0.85})`;
          ctx.fillRect(x, y, m.size * 2.2, 1.2);
        } else {
          // Soft peach blossom / sunlit dust motes
          ctx.fillStyle = m.phase % 2 > 1 ? `rgba(255, 206, 218, ${alpha * 0.78})` : `rgba(255, 236, 175, ${alpha * 0.55})`;
          ctx.beginPath();
          ctx.ellipse(x, y, m.size * 1.3, m.size * 0.7, tSec + m.phase, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Room warm lantern glow + drifting golden dust motes
    if (!battle && state?.mode === 'scene' && scene) {
      const tSec = time * 0.001;
      for (let i = 0; i < 8; i++) {
        const m = this.motes[i];
        const px = ((m.x + tSec * m.vx * 0.45 + Math.sin(tSec * 0.5 + m.phase) * 0.02) % 1 + 1) % 1;
        const py = ((m.y - tSec * m.vy * 0.35) % 1 + 1) % 1;
        const alpha = 0.16 + Math.sin(tSec * 1.2 + m.phase) * 0.1;
        ctx.fillStyle = `rgba(255, 224, 152, ${alpha})`;
        ctx.beginPath();
        ctx.arc(px * w, py * h, m.size * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
      if (this.vignetteGradients) {
        ctx.fillStyle = this.vignetteGradients.scene;
        ctx.fillRect(0, 0, w, h);
      }
    } else if (this.vignetteGradients) {
      // Soft ink vignette framing overworld & battle
      ctx.fillStyle = battle ? this.vignetteGradients.battle : this.vignetteGradients.overworld;
      ctx.fillRect(0, 0, w, h);
    }
  }

  render(
    state: GameState | null,
    scene: SceneDef | null,
    battle: BattleState | null,
    hoverTile: Coord | null,
    time: number,
    isMoving: boolean,
    visualPlayerPos: Coord | null = null,
    walkDestination: Coord | null = null
  ): void {
    // Adaptive performance guard: on slower devices, skip heavy atmospheric overdraw without lowering resolution
    if (this.lastRenderTime > 0 && time > this.lastRenderTime) {
      const frameMs = time - this.lastRenderTime;
      if (frameMs < 250) {
        const clamped = Math.max(4, Math.min(100, frameMs));
        this.emaFrameMs = this.emaFrameMs * 0.92 + clamped * 0.08;
        if (!this.lowPowerMode) {
          if (this.emaFrameMs > 28) {
            this.slowFrameStreak++;
            if (this.slowFrameStreak >= 35) {
              this.lowPowerMode = true;
            }
          } else {
            this.slowFrameStreak = Math.max(0, this.slowFrameStreak - 1);
          }
        }
      }
    }
    this.lastRenderTime = time;

    this.ensureScreenGradients();
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Rich contextual backdrop gradient (cached per canvas size)
    if (this.bgGradients) {
      ctx.fillStyle = battle
        ? this.bgGradients.battle
        : state?.mode === 'scene'
          ? this.bgGradients.scene
          : this.bgGradients.overworld;
    } else {
      ctx.fillStyle = '#101518';
    }
    ctx.fillRect(0, 0, this.width, this.height);

    const sxOff = this.effects.shake > 0 ? (Math.random() - 0.5) * this.effects.shake : 0;
    const syOff = this.effects.shake > 0 ? (Math.random() - 0.5) * this.effects.shake : 0;

    ctx.save();
    ctx.translate(this.width / 2 - this.camX + sxOff, this.height / 2 - this.camY + syOff);

    if (battle) {
      this.renderBattle(ctx, battle, hoverTile, time);
    } else if (state) {
      this.renderWorld(ctx, state, scene, hoverTile, time, isMoving, visualPlayerPos, walkDestination);
    } else {
      this.renderWorld(
        ctx,
        { mode: 'overworld', overworldPos: { x: Math.floor(OVERWORLD_SIZE / 2), y: Math.floor(OVERWORLD_SIZE / 2) }, party: [], facing: 's', collectedBooks: [] },
        null,
        null,
        time,
        false,
        null,
        null
      );
    }

    this.effects.render(ctx);
    ctx.restore();

    this.renderAtmosphere(ctx, state, scene, battle, time);
    ctx.restore();

    if (state && !battle && this.minimapCtx && this.minimapCanvas) {
      const pos = state.overworldPos;
      const minimapKey = `${pos.x},${pos.y},${state.collectedBooks.length}`;
      if (minimapKey !== this.lastMinimapKey || time - this.lastMinimapTime >= 100) {
        this.renderMinimap(state, time);
        this.lastMinimapTime = time;
        this.lastMinimapKey = minimapKey;
      }
    }
  }

  private ensureMinimapCache(cw: number): HTMLCanvasElement | null {
    if (this.minimapCache && this.minimapCache.width === cw && this.minimapCache.height === cw) {
      return this.minimapCache;
    }
    if (typeof document === 'undefined') return null;
    const off = document.createElement('canvas');
    off.width = cw;
    off.height = cw;
    const octx = off.getContext('2d');
    if (!octx) return null;

    const size = OVERWORLD_SIZE;
    const scale = cw / size;
    // Aged silk-scroll base wash
    octx.fillStyle = '#ddd2b6';
    octx.fillRect(0, 0, cw, cw);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const t = OVERWORLD_GRID[y][x];
        const px = x * scale;
        const py = y * scale;
        const cell = Math.ceil(scale);
        octx.fillStyle = MINIMAP_COLORS[t] || '#b6b888';
        octx.fillRect(px, py, cell, cell);

        // Subtle Xuan-paper texture grain
        const grain = hash2D(x, y, 711);
        if (grain > 0.72) {
          octx.fillStyle = 'rgba(255, 248, 228, 0.14)';
          octx.fillRect(px, py, cell, cell);
        } else if (grain < 0.22) {
          octx.fillStyle = 'rgba(72, 52, 28, 0.08)';
          octx.fillRect(px, py, cell, cell);
        }

        // Ink coastline contour
        if (!isWaterTile(t)) {
          if (
            isWaterTile(OVERWORLD_GRID[y - 1]?.[x]) ||
            isWaterTile(OVERWORLD_GRID[y + 1]?.[x]) ||
            isWaterTile(OVERWORLD_GRID[y]?.[x - 1]) ||
            isWaterTile(OVERWORLD_GRID[y]?.[x + 1])
          ) {
            octx.fillStyle = 'rgba(54, 40, 26, 0.44)';
            octx.fillRect(px, py, cell, cell);
          }
        }
      }
    }

    // Warm antique tea-stain vignette & double scroll inner border
    const vig = octx.createRadialGradient(cw / 2, cw / 2, cw * 0.26, cw / 2, cw / 2, cw * 0.7);
    vig.addColorStop(0, 'rgba(244, 232, 198, 0.04)');
    vig.addColorStop(0.75, 'rgba(84, 58, 28, 0.12)');
    vig.addColorStop(1, 'rgba(46, 30, 14, 0.42)');
    octx.fillStyle = vig;
    octx.fillRect(0, 0, cw, cw);

    octx.strokeStyle = 'rgba(92, 64, 34, 0.55)';
    octx.lineWidth = 1;
    octx.strokeRect(2.5, 2.5, cw - 5, cw - 5);

    this.minimapCache = off;
    return off;
  }

  renderMinimap(state: GameState, time = 0): void {
    const mctx = this.minimapCtx;
    const mcanvas = this.minimapCanvas;
    if (!mctx || !mcanvas) return;
    const size = OVERWORLD_SIZE;
    const cw = mcanvas.width;
    const scale = cw / size;
    mctx.clearRect(0, 0, cw, cw);

    const cache = this.ensureMinimapCache(cw);
    if (cache) {
      mctx.drawImage(cache, 0, 0);
    }

    const discovered = new Set(state.discoveredLocations || []);
    for (const loc of LOCATIONS) {
      if (!isLocationRevealed(loc, state)) continue;
      const isDisc = discovered.has(loc.id);
      const lx = (loc.x + 0.5) * scale;
      const ly = (loc.y + 0.5) * scale;
      mctx.fillStyle = isDisc ? '#2e8a62' : '#6c5a44';
      mctx.beginPath();
      mctx.arc(lx, ly, 1.9, 0, Math.PI * 2);
      mctx.fill();
      mctx.strokeStyle = 'rgba(36, 23, 14, 0.75)';
      mctx.lineWidth = 0.7;
      mctx.stroke();
    }

    // Pulsing player beacon
    const p = state.overworldPos;
    const px = (p.x + 0.5) * scale;
    const py = (p.y + 0.5) * scale;
    const ring = 4 + (Math.sin(time * 0.006) * 0.5 + 0.5) * 3;
    mctx.strokeStyle = 'rgba(255, 90, 75, 0.7)';
    mctx.lineWidth = 1;
    mctx.beginPath();
    mctx.arc(px, py, ring, 0, Math.PI * 2);
    mctx.stroke();

    mctx.fillStyle = '#ff3b30';
    mctx.beginPath();
    mctx.arc(px, py, 3, 0, Math.PI * 2);
    mctx.fill();
    mctx.strokeStyle = '#fff';
    mctx.lineWidth = 1;
    mctx.stroke();

    // Tiny compass N indicator
    mctx.font = 'bold 9px "Cinzel", "LXGW WenKai TC", "WuxiaKaiti", Georgia, serif';
    mctx.fillStyle = 'rgba(244, 210, 122, 0.85)';
    mctx.textAlign = 'right';
    mctx.fillText(t('ui.n'), cw - 4, 11);
  }
}
