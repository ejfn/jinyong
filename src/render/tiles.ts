import type { LocationDef, TileId } from '../types.ts';
import { TILE_W, TILE_H, TILES } from '../core/constants.ts';
import { hash2D } from '../core/rng.ts';
import {
  LANDMARK_SPRITE_SPECS,
  getLandmarkSpriteImage,
  resolveLandmarkSpriteKey,
} from './landmarkSprites.ts';
import {
  TERRAIN_SPRITE_SPECS,
  getTerrainSpriteImage,
  getTileTexturePattern,
  type TerrainSpriteKey,
  type TileTextureKey,
} from './terrainSprites.ts';
import { getCharacterSpriteImage } from './characterSprites.ts';

function drawDiamond(ctx: CanvasRenderingContext2D, sx: number, sy: number, w = TILE_W, h = TILE_H): void {
  ctx.beginPath();
  ctx.moveTo(sx, sy - h / 2);
  ctx.lineTo(sx + w / 2, sy);
  ctx.lineTo(sx, sy + h / 2);
  ctx.lineTo(sx - w / 2, sy);
  ctx.closePath();
}

function drawPrism(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  height: number,
  topColor: string,
  leftColor: string,
  rightColor: string,
  w = TILE_W,
  h = TILE_H
): void {
  const hw = w / 2;
  const hh = h / 2;
  // Left face
  ctx.fillStyle = leftColor;
  ctx.beginPath();
  ctx.moveTo(sx - hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh - height);
  ctx.lineTo(sx - hw, sy - height);
  ctx.closePath();
  ctx.fill();

  // Right face
  ctx.fillStyle = rightColor;
  ctx.beginPath();
  ctx.moveTo(sx + hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh - height);
  ctx.lineTo(sx + hw, sy - height);
  ctx.closePath();
  ctx.fill();

  // Top face
  ctx.fillStyle = topColor;
  drawDiamond(ctx, sx, sy - height, w, h);
  ctx.fill();
}

export type TileNeighbors = {
  n?: TileId;
  s?: TileId;
  e?: TileId;
  w?: TileId;
};

export type TileDrawOptions = {
  location?: LocationDef | null;
  hasUncollectedBook?: boolean;
  neighbors?: TileNeighbors;
};

function isLandTile(tile: TileId | undefined): boolean {
  return tile !== undefined && tile !== TILES.WATER && tile !== TILES.DEEP_WATER;
}

function fillGroundDiamond(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  textureKey: TileTextureKey,
  fallbackColor: string,
  scrollX = 0,
  scrollY = 0
): void {
  const pat = getTileTexturePattern(ctx, textureKey);
  if (pat) {
    if (scrollX !== 0 || scrollY !== 0) {
      ctx.save();
      drawDiamond(ctx, sx, sy, TILE_W + 0.8, TILE_H + 0.5);
      ctx.clip();
      ctx.translate(scrollX, scrollY);
      ctx.fillStyle = pat;
      ctx.fillRect(sx - TILE_W / 2 - scrollX - 1, sy - TILE_H / 2 - scrollY - 1, TILE_W + 2, TILE_H + 2);
      ctx.restore();
    } else {
      ctx.fillStyle = pat;
      drawDiamond(ctx, sx, sy, TILE_W + 0.8, TILE_H + 0.5);
      ctx.fill();
    }
    return;
  }
  ctx.fillStyle = fallbackColor;
  drawDiamond(ctx, sx, sy);
  ctx.fill();
}

export function drawIsoTile(
  ctx: CanvasRenderingContext2D,
  tile: TileId,
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  time: number,
  options: TileDrawOptions = {}
): void {
  const n = hash2D(tx, ty, 777);
  const n2 = hash2D(tx, ty, 1319);
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;

  switch (tile) {
    case TILES.WATER:
    case TILES.DEEP_WATER: {
      const deep = tile === TILES.DEEP_WATER;
      const wave = Math.sin(time * 0.0024 + tx * 0.72 + ty * 0.54) * 0.5 + 0.5;
      const wave2 = Math.cos(time * 0.0018 + tx * 0.45 - ty * 0.65) * 0.5 + 0.5;
      const driftX = ((time * (deep ? 0.005 : 0.009)) % 160);
      const driftY = Math.sin(time * 0.0009) * 3;

      fillGroundDiamond(
        ctx,
        sx,
        sy,
        deep ? 'deep_water' : 'water',
        deep ? '#1b4867' : '#30779e',
        driftX,
        driftY
      );

      // Soft sandy/wet bank + animated surf foam where water meets land
      const nb = options.neighbors;
      if (nb) {
        const edges: [boolean, number, number, number, number][] = [
          [isLandTile(nb.n), sx, sy - hh + 1, sx + hw - 1, sy - 0.5],
          [isLandTile(nb.w), sx, sy - hh + 1, sx - hw + 1, sy - 0.5],
          [isLandTile(nb.e), sx + hw - 1, sy + 0.5, sx, sy + hh - 1],
          [isLandTile(nb.s), sx - hw + 1, sy + 0.5, sx, sy + hh - 1],
        ];
        for (const [hasLand, x1, y1, x2, y2] of edges) {
          if (!hasLand) continue;
          // Warm shallow shoal band
          ctx.strokeStyle = 'rgba(186, 174, 134, 0.34)';
          ctx.lineWidth = 4.2;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          // Animated white surf line
          ctx.strokeStyle = `rgba(232, 248, 255, ${0.32 + wave * 0.28})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      }

      // Layered animated ripples
      ctx.strokeStyle = deep
        ? `rgba(150, 210, 244, ${0.12 + wave * 0.14})`
        : `rgba(220, 246, 255, ${0.2 + wave * 0.22})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(sx - 12 + wave * 5, sy - 3);
      ctx.quadraticCurveTo(sx - 3 + wave * 5, sy - 5, sx + 5 + wave * 5, sy - 3);
      ctx.moveTo(sx - 5 - wave2 * 4, sy + 5);
      ctx.quadraticCurveTo(sx + 3 - wave2 * 4, sy + 3, sx + 10 - wave2 * 4, sy + 5);
      ctx.stroke();

      // Subtle sunlight glint
      if (!deep && n > 0.72 && wave > 0.74) {
        ctx.fillStyle = `rgba(255, 252, 232, ${(wave - 0.74) * 2.4})`;
        ctx.beginPath();
        ctx.arc(sx + (n2 - 0.5) * 16, sy + (n - 0.8) * 10, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case TILES.GRASS: {
      fillGroundDiamond(ctx, sx, sy, 'grass', n > 0.5 ? '#587e42' : '#50753c');

      // Subtle painterly grass tufts on scattered tiles
      if (n > 0.68) {
        const gx = sx + (n2 - 0.5) * 22;
        const gy = sy + (n - 0.82) * 10;
        const sway = Math.sin(time * 0.0022 + tx + ty) * 1.0;
        ctx.strokeStyle = 'rgba(130, 174, 92, 0.72)';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(gx - 2, gy + 2);
        ctx.lineTo(gx - 3 + sway, gy - 3);
        ctx.moveTo(gx, gy + 2);
        ctx.lineTo(gx + sway, gy - 4);
        ctx.moveTo(gx + 2, gy + 2);
        ctx.lineTo(gx + 3.2 + sway, gy - 2.5);
        ctx.stroke();
      }
      break;
    }

    case TILES.FLOWER: {
      fillGroundDiamond(ctx, sx, sy, 'grass', n > 0.5 ? '#618748' : '#597f43');
      const sway = Math.sin(time * 0.0028 + tx * 0.9 + ty) * 1.1;
      const petals = n > 0.6 ? ['#f09ab0', '#ffd0dc'] : n > 0.3 ? ['#f6c85f', '#ffe8a3'] : ['#f5a9c4', '#ffffff'];
      const spots: [number, number][] = [
        [-9, -2],
        [6, 3],
        [1, -5],
        [-2, 4],
      ];
      for (let i = 0; i < spots.length; i++) {
        const [ox, oy] = spots[i];
        ctx.fillStyle = '#3d612e';
        ctx.fillRect(sx + ox - 0.5, sy + oy, 1.2, 3);
        ctx.fillStyle = petals[i % 2];
        ctx.beginPath();
        ctx.arc(sx + ox + sway * 0.6, sy + oy - 0.5, i === 0 ? 2.3 : 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case TILES.ROAD: {
      fillGroundDiamond(ctx, sx, sy, 'road', n > 0.5 ? '#b49468' : '#a9895e');
      // Soft packed-earth highlight & worn road edge
      ctx.fillStyle = 'rgba(240, 218, 176, 0.12)';
      drawDiamond(ctx, sx, sy, TILE_W - 14, TILE_H - 7);
      ctx.fill();
      ctx.strokeStyle = 'rgba(72, 50, 28, 0.16)';
      ctx.lineWidth = 0.9;
      drawDiamond(ctx, sx, sy);
      ctx.stroke();
      break;
    }

    case TILES.FOREST: {
      const nb = options.neighbors;
      const adjSnow =
        nb !== undefined &&
        (nb.n === TILES.SNOW || nb.s === TILES.SNOW || nb.e === TILES.SNOW || nb.w === TILES.SNOW);
      const isNorthern = ty < 22 || adjSnow;
      fillGroundDiamond(ctx, sx, sy, isNorthern ? 'snow' : 'grass', isNorthern ? '#cedbe5' : '#4a6d37');

      // Airy, varied woodland mix so forests read cleanly instead of repeating noise
      let key: TerrainSpriteKey;
      if (isNorthern) {
        key = n < 0.72 ? 'tree_snow' : 'tree_pine';
      } else if (n < 0.4) {
        key = 'tree_pine';
      } else if (n < 0.64) {
        key = 'forest_a';
      } else if (n < 0.84) {
        key = 'forest_b';
      } else {
        key = 'tree_autumn';
      }

      const jitterX = (n2 - 0.5) * 8;
      const jitterY = (n - 0.5) * 4;
      const scale = 0.88 + n2 * 0.14;
      const flip = n2 > 0.5;
      if (!drawTerrainProp(ctx, key, sx + jitterX, sy + jitterY, scale, flip, 16, 7)) {
        ctx.fillStyle = '#2d562c';
        ctx.beginPath();
        ctx.arc(sx, sy - 14, 14, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case TILES.BAMBOO: {
      fillGroundDiamond(ctx, sx, sy, 'grass', n > 0.5 ? '#4a7041' : '#44683c');

      // Leave ~28% of tiles as sunlit mossy glades so bamboo groves breathe naturally
      if (n < 0.28) {
        ctx.fillStyle = 'rgba(28, 52, 24, 0.16)';
        ctx.beginPath();
        ctx.ellipse(sx + (n2 - 0.5) * 10, sy + (n - 0.14) * 8, 12, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      const bKey: TerrainSpriteKey = n < 0.76 ? 'bamboo_sparse' : 'bamboo';
      const jitterX = (n2 - 0.5) * 10;
      const jitterY = (n - 0.5) * 5;
      const scale = 0.86 + n2 * 0.16;
      const flip = n2 > 0.5;
      if (!drawTerrainProp(ctx, bKey, sx + jitterX, sy + jitterY, scale, flip, 12, 5.5)) {
        ctx.fillStyle = '#5c944b';
        ctx.fillRect(sx - 4, sy - 22, 8, 24);
      }
      break;
    }

    case TILES.SNOW: {
      fillGroundDiamond(ctx, sx, sy, 'snow', n > 0.5 ? '#e2ecf4' : '#d6e3ed');

      // Crisp frost sparkle
      if (n > 0.72 && Math.sin(time * 0.004 + tx * 3 + ty) > 0.68) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx + (n2 - 0.5) * 18, sy + (n - 0.8) * 10, 2, 2);
      }
      break;
    }

    case TILES.DESERT: {
      fillGroundDiamond(ctx, sx, sy, 'desert', n > 0.5 ? '#cfa564' : '#c69b5b');

      // Subtle sunlit sand-ripple glint
      if (n > 0.65) {
        ctx.strokeStyle = 'rgba(255, 238, 196, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx - 13, sy + 1);
        ctx.quadraticCurveTo(sx - 1, sy - 3, sx + 11, sy + 1);
        ctx.stroke();
      }
      break;
    }

    case TILES.MOUNTAIN: {
      const nb = options.neighbors;
      const adjSnow =
        nb !== undefined &&
        (nb.n === TILES.SNOW || nb.s === TILES.SNOW || nb.e === TILES.SNOW || nb.w === TILES.SNOW);
      const adjDesert =
        nb !== undefined &&
        (nb.n === TILES.DESERT || nb.s === TILES.DESERT || nb.e === TILES.DESERT || nb.w === TILES.DESERT);
      const isSnow = ty < 23 || adjSnow;
      const isDesert = !isSnow && ((tx < 23 && ty <= 50) || adjDesert);
      fillGroundDiamond(
        ctx,
        sx,
        sy,
        isSnow ? 'snow' : isDesert ? 'desert' : 'grass',
        isSnow ? '#cddae4' : isDesert ? '#c99f5e' : '#557542'
      );

      // Mix foothills/hills on range edges and varied interior peaks
      const onEdge =
        nb !== undefined &&
        (nb.n !== TILES.MOUNTAIN ||
          nb.s !== TILES.MOUNTAIN ||
          nb.e !== TILES.MOUNTAIN ||
          nb.w !== TILES.MOUNTAIN);

      let key: TerrainSpriteKey;
      if (isSnow) {
        key = 'mountain_snow';
      } else if (isDesert) {
        key = 'mountain_desert';
      } else if (onEdge && n < 0.52) {
        key = n < 0.32 ? 'hill_green' : 'hill_rock';
      } else if (n < 0.22) {
        key = 'hill_green';
      } else if (n < 0.38) {
        key = 'hill_rock';
      } else {
        key = 'mountain_green';
      }

      const scale = 0.92 + n * 0.14;
      const flip = n2 > 0.5;
      const isHill = key === 'hill_green' || key === 'hill_rock';
      if (!drawTerrainProp(ctx, key, sx, sy, scale, flip, isHill ? 24 : 28, isHill ? 10 : 12)) {
        ctx.fillStyle = '#625c53';
        ctx.beginPath();
        ctx.moveTo(sx, sy - 36);
        ctx.lineTo(sx - hw + 2, sy + 2);
        ctx.lineTo(sx + hw - 2, sy + 2);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case TILES.BRIDGE: {
      fillGroundDiamond(ctx, sx, sy, 'water', '#2a6b90', ((time * 0.009) % 160), 0);
      // Support pilings
      ctx.fillStyle = '#4e351d';
      ctx.fillRect(sx - 14, sy + 1, 3, 7);
      ctx.fillRect(sx + 11, sy + 1, 3, 7);
      drawPrism(ctx, sx, sy, 5, '#b08252', '#704d2a', '#8c6238', TILE_W - 4, TILE_H - 4);
      // Plank seams
      ctx.strokeStyle = 'rgba(56, 36, 18, 0.4)';
      ctx.lineWidth = 0.9;
      for (const off of [-8, 0, 8]) {
        ctx.beginPath();
        ctx.moveTo(sx + off - 9, sy - 5 + off * 0.2);
        ctx.lineTo(sx + off + 9, sy - 5 - off * 0.2);
        ctx.stroke();
      }
      // Wooden railing posts
      ctx.fillStyle = '#d4a66a';
      ctx.fillRect(sx - 14, sy - 11, 2.2, 6);
      ctx.fillRect(sx + 12, sy - 11, 2.2, 6);
      break;
    }

    case TILES.DOCK: {
      fillGroundDiamond(ctx, sx, sy, 'water', '#29688d', ((time * 0.009) % 160), 0);
      if (!drawTerrainProp(ctx, 'dock', sx, sy, 1, false, 22, 10)) {
        drawPrism(ctx, sx, sy, 6, '#a3774a', '#654526', '#7f5833', TILE_W - 2, TILE_H - 2);
      }
      break;
    }

    case TILES.WOOD_FLOOR: {
      ctx.fillStyle = n > 0.5 ? '#916640' : '#875e39';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      // Subtle wood plank grain lines
      ctx.strokeStyle = 'rgba(48, 28, 12, 0.28)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(sx - hw * 0.5, sy - hh * 0.5);
      ctx.lineTo(sx + hw * 0.5, sy + hh * 0.5);
      ctx.moveTo(sx - hw * 0.25, sy - hh * 0.75);
      ctx.lineTo(sx + hw * 0.75, sy + hh * 0.25);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(244, 210, 148, 0.08)';
      drawDiamond(ctx, sx, sy);
      ctx.stroke();
      break;
    }

    case TILES.STONE_FLOOR: {
      ctx.fillStyle = n > 0.5 ? '#8c867c' : '#807a70';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      // Inner flagstone bevel
      ctx.strokeStyle = 'rgba(255, 248, 232, 0.1)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(sx - hw + 3, sy);
      ctx.lineTo(sx, sy - hh + 2);
      ctx.lineTo(sx + hw - 3, sy);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(28, 24, 20, 0.35)';
      drawDiamond(ctx, sx, sy);
      ctx.stroke();
      break;
    }

    case TILES.WALL: {
      // Base stone plinth
      drawPrism(ctx, sx, sy, 6, '#7a7268', '#4f4a43', '#615a52');
      // Main vermilion/lacquer wall body
      drawPrism(ctx, sx, sy - 6, 22, '#7d2f24', '#562018', '#732c22');
      // Traditional grey-tile roof coping on top
      drawPrism(ctx, sx, sy - 28, 4, '#565c64', '#383d44', '#484e57', TILE_W + 2, TILE_H + 1);
      ctx.strokeStyle = 'rgba(244, 210, 122, 0.24)';
      ctx.lineWidth = 0.8;
      drawDiamond(ctx, sx, sy - 32, TILE_W + 2, TILE_H + 1);
      ctx.stroke();
      break;
    }

    case TILES.PILLAR: {
      ctx.fillStyle = '#807a70';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      // Soft floor shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.ellipse(sx + 3, sy + 2, 13, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Stone plinth
      drawPrism(ctx, sx, sy, 4, '#9c958a', '#635e56', '#7a746b', 28, 14);
      // Vermilion lacquered column
      drawPrism(ctx, sx, sy - 4, 28, '#e3b55a', '#7c1f17', '#a62c22', 22, 11);
      // Gold collar band
      ctx.strokeStyle = '#f4d27a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sx - 11, sy - 25);
      ctx.lineTo(sx, sy - 20);
      ctx.lineTo(sx + 11, sy - 25);
      ctx.stroke();
      break;
    }

    case TILES.BED: {
      ctx.fillStyle = '#875e39';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      // Carved wood bed frame
      drawPrism(ctx, sx, sy, 6, '#6e4526', '#4a2d17', '#5c391e', 48, 24);
      // Crimson silk quilt
      drawPrism(ctx, sx, sy - 5, 5, '#c4463b', '#7a251f', '#9c322a', 42, 21);
      // Gold quilt trim
      ctx.strokeStyle = 'rgba(244, 210, 122, 0.55)';
      ctx.lineWidth = 1;
      drawDiamond(ctx, sx, sy - 10, 38, 19);
      ctx.stroke();
      // Embroidered pillow
      drawPrism(ctx, sx - 6, sy - 10, 4, '#f5e7cb', '#cbb997', '#e2d2b1', 18, 9);
      break;
    }

    case TILES.ALTAR: {
      ctx.fillStyle = '#807a70';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      drawPrism(ctx, sx, sy, 14, '#e3b659', '#75231b', '#9e3127', 42, 21);
      // Incense censer
      drawPrism(ctx, sx, sy - 14, 5, '#c99334', '#7a5418', '#9c6d22', 14, 7);
      // Warm flickering flame + aura
      const flicker = Math.sin(time * 0.008 + tx) * 1.1;
      const glow = ctx.createRadialGradient(sx, sy - 23, 2, sx, sy - 23, 24);
      glow.addColorStop(0, 'rgba(255, 232, 145, 0.85)');
      glow.addColorStop(0.5, 'rgba(240, 150, 55, 0.28)');
      glow.addColorStop(1, 'rgba(240, 150, 55, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy - 23, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff1b8';
      ctx.beginPath();
      ctx.arc(sx, sy - 22 + flicker * 0.4, 3.6 + flicker * 0.3, 0, Math.PI * 2);
      ctx.fill();

      // Subtle rising incense wisp
      const smokeY = (time * 0.014) % 14;
      ctx.strokeStyle = `rgba(240, 234, 220, ${0.42 * (1 - smokeY / 14)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 25);
      ctx.quadraticCurveTo(sx + Math.sin(time * 0.004) * 4, sy - 30 - smokeY * 0.5, sx, sy - 36 - smokeY);
      ctx.stroke();
      break;
    }

    case TILES.PORTAL: {
      ctx.fillStyle = '#4f606d';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      const pulse = 0.55 + Math.sin(time * 0.0045) * 0.3;
      const glow = ctx.createRadialGradient(sx, sy, 3, sx, sy, 26);
      glow.addColorStop(0, `rgba(244, 210, 122, ${pulse * 0.42})`);
      glow.addColorStop(1, 'rgba(244, 210, 122, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 26, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(244, 210, 122, ${pulse})`;
      ctx.lineWidth = 2.2;
      drawDiamond(ctx, sx, sy, TILE_W - 14, TILE_H - 7);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 240, 185, ${pulse * 0.8})`;
      ctx.lineWidth = 1.1;
      drawDiamond(ctx, sx, sy, TILE_W - 28, TILE_H - 14);
      ctx.stroke();
      break;
    }

    case TILES.LANDMARK: {
      drawSpecializedLandmark(ctx, sx, sy, time, options.location || null, Boolean(options.hasUncollectedBook));
      break;
    }

    default: {
      ctx.fillStyle = '#557b40';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      break;
    }
  }
}

function drawTerrainProp(
  ctx: CanvasRenderingContext2D,
  key: TerrainSpriteKey,
  sx: number,
  sy: number,
  scale = 1,
  flip = false,
  shadowRx = 20,
  shadowRy = 9
): boolean {
  const img = getTerrainSpriteImage(key);
  if (!img) return false;
  const spec = TERRAIN_SPRITE_SPECS[key];
  const drawW = spec.drawWidth * scale;
  const drawH = (img.naturalHeight / img.naturalWidth) * drawW;

  ctx.fillStyle = 'rgba(14, 18, 10, 0.25)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 4, shadowRx * scale, shadowRy * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  const prevSmooth = ctx.imageSmoothingEnabled;
  const prevQuality = ctx.imageSmoothingQuality;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (flip) {
    ctx.save();
    ctx.translate(sx, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, -drawW / 2, sy + spec.baseOffsetY - drawH, drawW, drawH);
    ctx.restore();
  } else {
    ctx.drawImage(img, sx - drawW / 2, sy + spec.baseOffsetY - drawH, drawW, drawH);
  }

  ctx.imageSmoothingEnabled = prevSmooth;
  ctx.imageSmoothingQuality = prevQuality;
  return true;
}

export function getLandmarkLabelOffset(loc: LocationDef | null): number {
  const key = resolveLandmarkSpriteKey(loc);
  return LANDMARK_SPRITE_SPECS[key].labelOffsetY;
}

function drawSpecializedLandmark(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  _time: number,
  loc: LocationDef | null,
  _hasUncollectedBook: boolean
): void {
  const id = loc?.id || '';
  const roof = loc?.roofColor || '#9e3226';
  const region = loc?.region || '';

  // Contextual biome ground tile beneath the landmark
  let groundKey: TileTextureKey = 'grass';
  let ground = '#557b40';
  if (
    region === '雪山' ||
    id === 'miaorenfeng_home' ||
    id === 'binghuo_island' ||
    id === 'chuangwang_cave' ||
    id === 'tangshi_cave'
  ) {
    groundKey = 'snow';
    ground = '#cfdce6';
  } else if (region === '西域' || id === 'gaochang_maze') {
    groundKey = 'desert';
    ground = '#cca262';
  } else if (id === 'yanziwu') {
    groundKey = 'grass';
    ground = '#557b40';
  } else if (id === 'xiaoxiami_home' || id === 'nanxian_house' || id === 'heluo_inn' || id === 'yuelai_inn') {
    groundKey = 'road';
    ground = '#a9895e';
  }
  fillGroundDiamond(ctx, sx, sy, groundKey, ground);

  const key = resolveLandmarkSpriteKey(loc);
  const spec = LANDMARK_SPRITE_SPECS[key];

  // Upper-left-lit cast shadow (shifted down-right) + tight base contact shadow
  ctx.fillStyle = 'rgba(14, 10, 6, 0.2)';
  ctx.beginPath();
  ctx.ellipse(sx + 6, sy + 5, Math.round(spec.drawWidth * 0.36), Math.round(spec.drawWidth * 0.145), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(14, 10, 6, 0.24)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 4, Math.round(spec.drawWidth * 0.3), Math.round(spec.drawWidth * 0.12), 0, 0, Math.PI * 2);
  ctx.fill();

  const img = getLandmarkSpriteImage(key);

  if (img) {
    const drawW = spec.drawWidth;
    const drawH = (img.naturalHeight / img.naturalWidth) * drawW;
    const dx = sx - drawW / 2;
    const dy = sy + spec.baseOffsetY - drawH;

    const prevSmooth = ctx.imageSmoothingEnabled;
    const prevQuality = ctx.imageSmoothingQuality;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, dx, dy, drawW, drawH);
    ctx.imageSmoothingEnabled = prevSmooth;
    ctx.imageSmoothingQuality = prevQuality;
    return;
  }

  // Brief fallback while sprite image decodes on first paint
  drawPrism(ctx, sx, sy, 14, '#e6d5b5', '#6e523a', '#8c694b', 38, 19);
  ctx.fillStyle = roof;
  drawDiamond(ctx, sx, sy - 16, 44, 22);
  ctx.fill();
}

export function drawChest(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  opened = false,
  time = 0,
  flipX = false
): void {
  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(sx + 1, sy + 3, 15, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const chestImg = getCharacterSpriteImage(opened ? 'chest_open' : 'chest');
  if (chestImg) {
    const drawW = 34;
    const drawH = (chestImg.naturalHeight / chestImg.naturalWidth) * drawW;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (flipX) {
      ctx.translate(sx, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(chestImg, -drawW / 2, sy + 8 - drawH, drawW, drawH);
    } else {
      ctx.drawImage(chestImg, sx - drawW / 2, sy + 8 - drawH, drawW, drawH);
    }
    ctx.restore();

    if (!opened) {
      const glow = 0.45 + Math.sin(time * 0.006) * 0.3;
      ctx.fillStyle = `rgba(255, 236, 150, ${glow})`;
      ctx.beginPath();
      ctx.arc(sx, sy - 14, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (opened) {
    drawPrism(ctx, sx, sy, 7, '#4a3525', '#322318', '#3f2c1e', 26, 13);
    return;
  }
  drawPrism(ctx, sx, sy, 11, '#d9a441', '#6e4520', '#8f5b2a', 26, 13);
}

export function drawTileOverlay(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  fill: string,
  stroke: string | null = null,
  lineWidth = 1.5
): void {
  drawDiamond(ctx, sx, sy, TILE_W - 4, TILE_H - 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}
