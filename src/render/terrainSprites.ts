import mountainGreenUrl from '../assets/terrain/mountain_green.png';
import mountainSnowUrl from '../assets/terrain/mountain_snow.png';
import mountainDesertUrl from '../assets/terrain/mountain_desert.png';
import hillGreenUrl from '../assets/terrain/hill_green.png';
import hillRockUrl from '../assets/terrain/hill_rock.png';
import forestAUrl from '../assets/terrain/forest_a.png';
import forestBUrl from '../assets/terrain/forest_b.png';
import treePineUrl from '../assets/terrain/tree_pine.png';
import treeAutumnUrl from '../assets/terrain/tree_autumn.png';
import treeSnowUrl from '../assets/terrain/tree_snow.png';
import bambooUrl from '../assets/terrain/bamboo.png';
import bambooSparseUrl from '../assets/terrain/bamboo_sparse.png';
import treePeachUrl from '../assets/terrain/tree_peach.png';
import dockUrl from '../assets/terrain/dock.png';

import tileGrassUrl from '../assets/tiles/grass.jpg';
import tileRoadUrl from '../assets/tiles/road.jpg';
import tileSnowUrl from '../assets/tiles/snow.jpg';
import tileDesertUrl from '../assets/tiles/desert.jpg';
import tileWaterUrl from '../assets/tiles/water.jpg';
import tileDeepWaterUrl from '../assets/tiles/deep_water.jpg';
import tileWoodFloorUrl from '../assets/tiles/wood_floor.jpg';
import tileStoneFloorUrl from '../assets/tiles/stone_floor.jpg';

export type TerrainSpriteKey =
  | 'mountain_green'
  | 'mountain_snow'
  | 'mountain_desert'
  | 'hill_green'
  | 'hill_rock'
  | 'forest_a'
  | 'forest_b'
  | 'tree_pine'
  | 'tree_autumn'
  | 'tree_snow'
  | 'bamboo'
  | 'bamboo_sparse'
  | 'tree_peach'
  | 'dock';

export type TileTextureKey =
  | 'grass'
  | 'road'
  | 'snow'
  | 'desert'
  | 'water'
  | 'deep_water'
  | 'wood_floor'
  | 'stone_floor';

export interface TerrainSpriteSpec {
  url: string;
  drawWidth: number;
  baseOffsetY: number;
}

export const TERRAIN_SPRITE_SPECS: Record<TerrainSpriteKey, TerrainSpriteSpec> = {
  mountain_green: { url: mountainGreenUrl, drawWidth: 82, baseOffsetY: 18 },
  mountain_snow: { url: mountainSnowUrl, drawWidth: 86, baseOffsetY: 18 },
  mountain_desert: { url: mountainDesertUrl, drawWidth: 84, baseOffsetY: 18 },
  hill_green: { url: hillGreenUrl, drawWidth: 74, baseOffsetY: 16 },
  hill_rock: { url: hillRockUrl, drawWidth: 74, baseOffsetY: 16 },
  forest_a: { url: forestAUrl, drawWidth: 56, baseOffsetY: 14 },
  forest_b: { url: forestBUrl, drawWidth: 54, baseOffsetY: 14 },
  tree_pine: { url: treePineUrl, drawWidth: 44, baseOffsetY: 14 },
  tree_autumn: { url: treeAutumnUrl, drawWidth: 56, baseOffsetY: 14 },
  tree_snow: { url: treeSnowUrl, drawWidth: 42, baseOffsetY: 14 },
  bamboo: { url: bambooUrl, drawWidth: 42, baseOffsetY: 13 },
  bamboo_sparse: { url: bambooSparseUrl, drawWidth: 38, baseOffsetY: 13 },
  tree_peach: { url: treePeachUrl, drawWidth: 52, baseOffsetY: 14 },
  dock: { url: dockUrl, drawWidth: 72, baseOffsetY: 18 },
};

const TILE_TEXTURE_URLS: Record<TileTextureKey, string> = {
  grass: tileGrassUrl,
  road: tileRoadUrl,
  snow: tileSnowUrl,
  desert: tileDesertUrl,
  water: tileWaterUrl,
  deep_water: tileDeepWaterUrl,
  wood_floor: tileWoodFloorUrl,
  stone_floor: tileStoneFloorUrl,
};

const imageCache = new Map<TerrainSpriteKey, HTMLImageElement>();
const tileImageCache = new Map<TileTextureKey, HTMLImageElement>();
let patternCache = new WeakMap<CanvasRenderingContext2D, Map<TileTextureKey, CanvasPattern>>();
let terrainAssetsVersion = 0;

export function resetTilePatterns(): void {
  patternCache = new WeakMap();
}

export function getTerrainAssetsVersion(): number {
  return terrainAssetsVersion;
}

export function getTerrainSpriteImage(key: TerrainSpriteKey): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = imageCache.get(key);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      terrainAssetsVersion += 1;
    };
    img.src = TERRAIN_SPRITE_SPECS[key].url;
    imageCache.set(key, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function getTileTexturePattern(
  ctx: CanvasRenderingContext2D,
  key: TileTextureKey
): CanvasPattern | null {
  if (typeof Image === 'undefined') return null;
  let ctxPatterns = patternCache.get(ctx);
  if (ctxPatterns) {
    const existing = ctxPatterns.get(key);
    if (existing) return existing;
  }
  let img = tileImageCache.get(key);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      terrainAssetsVersion += 1;
    };
    img.src = TILE_TEXTURE_URLS[key];
    tileImageCache.set(key, img);
  }
  if (!img.complete || img.naturalWidth === 0) return null;
  const pat = ctx.createPattern(img, 'repeat');
  if (!pat) return null;
  // Project architectural floor patterns onto the 2:1 isometric ground plane (TILE_W:TILE_H = 64:32)
  // Scale 0.5 maps the 192x192 texture cleanly onto an exact 3x3 isometric tile period (96x48 per axis).
  if (
    (key === 'wood_floor' || key === 'stone_floor') &&
    typeof DOMMatrix !== 'undefined' &&
    typeof pat.setTransform === 'function'
  ) {
    const s = 0.5;
    pat.setTransform(new DOMMatrix([s, 0.5 * s, -s, 0.5 * s, 0, 0]));
  }
  if (!ctxPatterns) {
    ctxPatterns = new Map();
    patternCache.set(ctx, ctxPatterns);
  }
  ctxPatterns.set(key, pat);
  return pat;
}

export function preloadTerrainSprites(): void {
  if (typeof Image === 'undefined') return;
  for (const key of Object.keys(TERRAIN_SPRITE_SPECS) as TerrainSpriteKey[]) {
    getTerrainSpriteImage(key);
  }
  for (const key of Object.keys(TILE_TEXTURE_URLS) as TileTextureKey[]) {
    if (!tileImageCache.has(key)) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        terrainAssetsVersion += 1;
      };
      img.src = TILE_TEXTURE_URLS[key];
      tileImageCache.set(key, img);
    }
  }
}
