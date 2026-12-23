import type { LocationDef, TileId } from '../types.ts';
import { TILE_W, TILE_H, TILES } from '../core/constants.ts';
import { hash2D } from '../core/rng.ts';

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

export type TileDrawOptions = {
  location?: LocationDef | null;
  hasUncollectedBook?: boolean;
};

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
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;

  switch (tile) {
    case TILES.WATER:
    case TILES.DEEP_WATER: {
      const deep = tile === TILES.DEEP_WATER;
      const wave = Math.sin(time * 0.0028 + tx * 0.7 + ty * 0.5) * 0.5 + 0.5;
      ctx.fillStyle = deep ? '#1e4a69' : '#2f7299';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      ctx.strokeStyle = deep
        ? `rgba(140, 200, 235, ${0.12 + wave * 0.14})`
        : `rgba(195, 235, 255, ${0.22 + wave * 0.22})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sx - 12 + wave * 6, sy - 2);
      ctx.lineTo(sx + 4 + wave * 6, sy - 2);
      ctx.moveTo(sx - 4 - wave * 5, sy + 5);
      ctx.lineTo(sx + 11 - wave * 5, sy + 5);
      ctx.stroke();
      break;
    }

    case TILES.GRASS: {
      ctx.fillStyle = n > 0.5 ? '#5e8247' : '#557840';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      if (n > 0.72) {
        ctx.fillStyle = '#6f9653';
        ctx.fillRect(sx - 4 + n * 8, sy - 2, 2, 4);
        ctx.fillRect(sx + 2, sy + 1, 2, 3);
      }
      break;
    }

    case TILES.FLOWER: {
      ctx.fillStyle = '#668a4d';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      ctx.fillStyle = n > 0.5 ? '#e88ea0' : '#f2b1be';
      ctx.beginPath();
      ctx.arc(sx - 8, sy - 2, 2.2, 0, Math.PI * 2);
      ctx.arc(sx + 6, sy + 3, 2, 0, Math.PI * 2);
      ctx.arc(sx + 2, sy - 5, 1.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case TILES.ROAD: {
      ctx.fillStyle = n > 0.5 ? '#b3956a' : '#a88a61';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      ctx.strokeStyle = 'rgba(65, 45, 25, 0.25)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      break;
    }

    case TILES.FOREST: {
      ctx.fillStyle = '#4c6d39';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      ctx.fillStyle = '#4f3524';
      ctx.fillRect(sx - 2, sy - 10, 4, 12);
      ctx.fillStyle = '#2d522c';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 34);
      ctx.lineTo(sx - 15, sy - 8);
      ctx.lineTo(sx + 15, sy - 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3d6e38';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 40);
      ctx.lineTo(sx - 11, sy - 19);
      ctx.lineTo(sx + 11, sy - 19);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case TILES.BAMBOO: {
      ctx.fillStyle = '#4d7344';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      ctx.strokeStyle = '#6da659';
      ctx.lineWidth = 2.4;
      for (const ox of [-7, 0, 7]) {
        ctx.beginPath();
        ctx.moveTo(sx + ox, sy + 2);
        ctx.lineTo(sx + ox + (ox === 0 ? 1 : -1), sy - 24);
        ctx.stroke();
        ctx.fillStyle = '#7ec468';
        ctx.beginPath();
        ctx.ellipse(sx + ox + 4, sy - 21, 5, 2, -0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case TILES.SNOW: {
      ctx.fillStyle = n > 0.5 ? '#d8e4ec' : '#cbd9e4';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      ctx.strokeStyle = 'rgba(130, 165, 190, 0.25)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      break;
    }

    case TILES.DESERT: {
      ctx.fillStyle = n > 0.5 ? '#cfa86b' : '#c49b5e';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 232, 185, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx - 14, sy + 2);
      ctx.quadraticCurveTo(sx, sy - 4, sx + 14, sy + 2);
      ctx.stroke();
      break;
    }

    case TILES.MOUNTAIN: {
      ctx.fillStyle = '#6d665c';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      ctx.fillStyle = '#5c554c';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 40);
      ctx.lineTo(sx - hw + 2, sy + 2);
      ctx.lineTo(sx, sy + hh - 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#877e71';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 40);
      ctx.lineTo(sx + hw - 2, sy + 2);
      ctx.lineTo(sx, sy + hh - 2);
      ctx.closePath();
      ctx.fill();

      if (ty < 26 || n > 0.65) {
        ctx.fillStyle = '#edf3f7';
        ctx.beginPath();
        ctx.moveTo(sx, sy - 40);
        ctx.lineTo(sx - 10, sy - 24);
        ctx.lineTo(sx, sy - 20);
        ctx.lineTo(sx + 10, sy - 24);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case TILES.BRIDGE: {
      ctx.fillStyle = '#2d6e94';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      drawPrism(ctx, sx, sy, 4, '#a67b4d', '#73502c', '#8c633a', TILE_W - 4, TILE_H - 4);
      break;
    }

    case TILES.DOCK: {
      ctx.fillStyle = '#2c6c91';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      drawPrism(ctx, sx, sy, 5, '#997046', '#69492a', '#805a35', TILE_W - 2, TILE_H - 2);
      break;
    }

    case TILES.WOOD_FLOOR: {
      ctx.fillStyle = n > 0.5 ? '#8f643e' : '#855c37';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      ctx.strokeStyle = 'rgba(42, 24, 10, 0.35)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      break;
    }

    case TILES.STONE_FLOOR: {
      ctx.fillStyle = n > 0.5 ? '#8a857c' : '#7f7a71';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      ctx.strokeStyle = 'rgba(30, 28, 24, 0.35)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      break;
    }

    case TILES.WALL: {
      drawPrism(ctx, sx, sy, 28, '#9e3c2f', '#5c241c', '#7a3126');
      ctx.strokeStyle = 'rgba(244, 210, 122, 0.2)';
      ctx.lineWidth = 0.8;
      drawDiamond(ctx, sx, sy - 28);
      ctx.stroke();
      break;
    }

    case TILES.PILLAR: {
      ctx.fillStyle = '#7f7a71';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      drawPrism(ctx, sx, sy, 32, '#d4a657', '#7d2018', '#a32b21', 26, 13);
      break;
    }

    case TILES.BED: {
      ctx.fillStyle = '#855c37';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      drawPrism(ctx, sx, sy, 9, '#b84239', '#6e231d', '#8c3028', 46, 23);
      drawPrism(ctx, sx, sy - 9, 4, '#f0e2c4', '#c9b898', '#dfd0b0', 18, 9);
      break;
    }

    case TILES.ALTAR: {
      ctx.fillStyle = '#7f7a71';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      drawPrism(ctx, sx, sy, 14, '#e0b354', '#7a251d', '#a33329', 42, 21);
      ctx.fillStyle = 'rgba(255, 224, 130, 0.85)';
      ctx.beginPath();
      ctx.arc(sx, sy - 20, 5 + Math.sin(time * 0.005) * 1.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case TILES.PORTAL: {
      ctx.fillStyle = '#526370';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      const pulse = 0.55 + Math.sin(time * 0.005) * 0.3;
      ctx.strokeStyle = `rgba(244, 210, 122, ${pulse})`;
      ctx.lineWidth = 2.4;
      drawDiamond(ctx, sx, sy, TILE_W - 14, TILE_H - 7);
      ctx.stroke();
      ctx.fillStyle = `rgba(244, 210, 122, ${pulse * 0.25})`;
      ctx.fill();
      break;
    }

    case TILES.LANDMARK: {
      ctx.fillStyle = '#b3956a';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      const loc = options.location;
      const roof = loc?.roofColor || '#9e3226';
      drawPrism(ctx, sx, sy, 16, '#d9c49d', '#6e523a', '#8c694a', 46, 23);
      ctx.fillStyle = roof;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 38);
      ctx.lineTo(sx + 29, sy - 16);
      ctx.lineTo(sx, sy - 4);
      ctx.lineTo(sx - 29, sy - 16);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#f4d27a';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      if (options.hasUncollectedBook) {
        const bob = Math.sin(time * 0.005) * 3;
        ctx.fillStyle = 'rgba(244, 210, 122, 0.9)';
        ctx.beginPath();
        ctx.arc(sx, sy - 46 + bob, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    default: {
      ctx.fillStyle = '#557840';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      break;
    }
  }
}

export function drawChest(ctx: CanvasRenderingContext2D, sx: number, sy: number, opened = false, time = 0): void {
  if (opened) {
    drawPrism(ctx, sx, sy, 7, '#4f3a29', '#38281c', '#453122', 26, 13);
    return;
  }
  drawPrism(ctx, sx, sy, 11, '#d9a441', '#6e4520', '#8f5b2a', 26, 13);
  const glow = 0.4 + Math.sin(time * 0.006) * 0.25;
  ctx.fillStyle = `rgba(255, 230, 140, ${glow})`;
  ctx.beginPath();
  ctx.arc(sx, sy - 11, 3.2, 0, Math.PI * 2);
  ctx.fill();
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
