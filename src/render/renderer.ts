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
import { hash2D } from '../core/rng.ts';
import { tileToScreen, screenToTile, tileKey, getAffectedTiles, manhattan } from '../core/iso.ts';
import { drawIsoTile, drawChest, drawTileOverlay, drawWorldTargetMarker, drawGrassSeaBeach, getLandmarkLabelOffset, isNarrowRiverChannel } from './tiles.ts';
import { preloadLandmarkSprites, getLandmarkAssetsVersion } from './landmarkSprites.ts';
import { preloadTerrainSprites, getTerrainAssetsVersion, resetTilePatterns } from './terrainSprites.ts';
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
const MAX_CACHED_CHUNKS = 28;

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

function isOverworldOpenSea(x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= OVERWORLD_SIZE || y >= OVERWORLD_SIZE) return false;
  return OVERWORLD_SEA_MAP[y * OVERWORLD_SIZE + x] === 1;
}

function overworldCoastNeighbors(tx: number, ty: number) {
  const grid = OVERWORLD_GRID;
  return {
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
  };
}

/** Paint beaches after the ground tiles, so inland sand is not clipped to one diamond. */
function paintOverworldGrassBeaches(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): void {
  const grid = OVERWORLD_GRID;
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const tile = grid[ty]?.[tx];
      if (tile !== TILES.GRASS && tile !== TILES.FLOWER) continue;
      const p = tileToScreen(tx, ty);
      drawGrassSeaBeach(ctx, p.sx, p.sy, tx, ty, overworldCoastNeighbors(tx, ty));
    }
  }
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
  private emaFrameMs: number;
  private slowFrameStreak: number;
  private lastRenderTime: number;
  private chunkCache: Map<string, OverworldChunk>;
  private chunkCacheAssetsVersion: number;
  private chunkCacheScale: number;
  private mistSprite: HTMLCanvasElement | null;
  private cloudSprite: HTMLCanvasElement | null;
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
    this.emaFrameMs = 16.7;
    this.slowFrameStreak = 0;
    this.lastRenderTime = 0;
    this.chunkCache = new Map();
    this.chunkCacheAssetsVersion = -1;
    this.chunkCacheScale = 1;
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

  private getOrBuildOverworldChunk(cx: number, cy: number): OverworldChunk | null {
    if (typeof document === 'undefined') return null;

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
    for (let sum = x0 + y0; sum <= x1 + y1; sum++) {
      const txStart = Math.max(x0, sum - y1);
      const txEnd = Math.min(x1, sum - y0);
      for (let tx = txStart; tx <= txEnd; tx++) {
        const ty = sum - tx;
        const p = tileToScreen(tx, ty);
        const tile = grid[ty][tx];
        const loc = tile === TILES.LANDMARK ? getLocationAt(tx, ty) : null;
        const drawTile = loc?.hidden ? TILES.DESERT : tile;
        const neighbors = {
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
          openSea: isOverworldOpenSea(tx, ty),
        };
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
          drawIsoTile(pctx, drawTile, p.sx, p.sy, tx, ty, 0, { ...tileOpts, layer: 'props' });
        }
      }
    }
    paintOverworldGrassBeaches(
      gctx,
      Math.max(0, x0 - 1),
      Math.max(0, y0 - 1),
      Math.min(OVERWORLD_SIZE - 1, x1 + 1),
      Math.min(OVERWORLD_SIZE - 1, y1 + 1)
    );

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
    if (this.chunkCache.size > MAX_CACHED_CHUNKS) {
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
    const minSx = this.camX - this.width * 0.5 - 64;
    const maxSx = this.camX + this.width * 0.5 + 64;
    const minSy = this.camY - this.height * 0.5 - 64;
    const maxSy = this.camY + this.height * 0.5 + 80;

    const numChunks = Math.ceil(OVERWORLD_SIZE / CHUNK_TILES);
    const visible: OverworldChunk[] = [];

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

        const chunk = this.getOrBuildOverworldChunk(cx, cy);
        if (!chunk) return false;
        visible.push(chunk);
      }
    }
    if (visible.length === 0) return false;
    // Pass 1: all ground diamonds across all chunks so no later tile/chunk clips an earlier landmark
    for (const chunk of visible) {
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
      ctx.drawImage(chunk.propsCanvas, chunk.originX, chunk.originY, chunk.worldW, chunk.worldH);
    }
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
    // Smooth exponential damping that tracks continuous visualPlayerPos without start-stop lurching
    const lerp = 1 - Math.exp(-dt * 0.011);
    this.camX += (p.sx - this.camX) * lerp;
    this.camY += (p.sy - this.camY) * lerp;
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
          drawIsoTile(ctx, tile, p.sx, p.sy, tx, ty, time, {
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
            openSea: isOverworld ? isOverworldOpenSea(tx, ty) : isSceneOpenSea(tx, ty),
          };

          drawIsoTile(ctx, tile, p.sx, p.sy, tx, ty, time, {
            location: loc,
            hasUncollectedBook: false,
            neighbors,
            isIndoor: !isOverworld,
            biomeOverride: sceneBiomeOverride,
          });
          if (isOverworld) {
            paintOverworldGrassBeaches(
              ctx,
              Math.max(0, tx - 1),
              Math.max(0, ty - 1),
              Math.min(OVERWORLD_SIZE - 1, tx + 1),
              Math.min(OVERWORLD_SIZE - 1, ty + 1)
            );
          }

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
