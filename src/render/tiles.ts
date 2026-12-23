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
      const wave = Math.sin(time * 0.0026 + tx * 0.72 + ty * 0.54) * 0.5 + 0.5;
      const wave2 = Math.cos(time * 0.0019 + tx * 0.45 - ty * 0.65) * 0.5 + 0.5;

      const grad = ctx.createLinearGradient(sx, sy - hh, sx, sy + hh);
      if (deep) {
        grad.addColorStop(0, '#183f5d');
        grad.addColorStop(1, '#215273');
      } else {
        grad.addColorStop(0, '#2a6c92');
        grad.addColorStop(1, '#3983aa');
      }
      ctx.fillStyle = grad;
      drawDiamond(ctx, sx, sy);
      ctx.fill();

      // Shoreline foam where water meets land
      const nb = options.neighbors;
      if (nb) {
        ctx.strokeStyle = `rgba(225, 245, 255, ${0.28 + wave * 0.22})`;
        ctx.lineWidth = 2;
        if (isLandTile(nb.n)) {
          ctx.beginPath();
          ctx.moveTo(sx, sy - hh + 1);
          ctx.lineTo(sx + hw - 2, sy - 1);
          ctx.stroke();
        }
        if (isLandTile(nb.w)) {
          ctx.beginPath();
          ctx.moveTo(sx, sy - hh + 1);
          ctx.lineTo(sx - hw + 2, sy - 1);
          ctx.stroke();
        }
        if (isLandTile(nb.e)) {
          ctx.beginPath();
          ctx.moveTo(sx + hw - 2, sy + 1);
          ctx.lineTo(sx, sy + hh - 1);
          ctx.stroke();
        }
        if (isLandTile(nb.s)) {
          ctx.beginPath();
          ctx.moveTo(sx - hw + 2, sy + 1);
          ctx.lineTo(sx, sy + hh - 1);
          ctx.stroke();
        }
      }

      // Layered animated ripples
      ctx.strokeStyle = deep
        ? `rgba(145, 205, 240, ${0.14 + wave * 0.14})`
        : `rgba(210, 242, 255, ${0.22 + wave * 0.22})`;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(sx - 13 + wave * 6, sy - 3);
      ctx.quadraticCurveTo(sx - 4 + wave * 6, sy - 5, sx + 5 + wave * 6, sy - 3);
      ctx.moveTo(sx - 5 - wave2 * 5, sy + 5);
      ctx.quadraticCurveTo(sx + 3 - wave2 * 5, sy + 3, sx + 11 - wave2 * 5, sy + 5);
      ctx.stroke();

      // Subtle sunlight glint
      if (!deep && n > 0.72 && wave > 0.72) {
        ctx.fillStyle = `rgba(255, 252, 232, ${(wave - 0.72) * 2.2})`;
        ctx.beginPath();
        ctx.arc(sx + (n2 - 0.5) * 16, sy + (n - 0.8) * 10, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case TILES.GRASS: {
      const gTone = n > 0.66 ? '#5e8446' : n > 0.33 ? '#557b40' : '#4e733a';
      ctx.fillStyle = gTone;
      drawDiamond(ctx, sx, sy);
      ctx.fill();

      // Soft top-edge sunlit bevel
      ctx.strokeStyle = 'rgba(210, 235, 165, 0.09)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(sx - hw, sy);
      ctx.lineTo(sx, sy - hh);
      ctx.lineTo(sx + hw, sy);
      ctx.stroke();

      // Painterly grass tufts
      if (n > 0.58) {
        const gx = sx + (n2 - 0.5) * 22;
        const gy = sy + (n - 0.75) * 10;
        const sway = Math.sin(time * 0.0022 + tx + ty) * 1.1;
        ctx.strokeStyle = '#739d54';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(gx - 2, gy + 2);
        ctx.lineTo(gx - 3 + sway, gy - 3);
        ctx.moveTo(gx, gy + 2);
        ctx.lineTo(gx + sway, gy - 4);
        ctx.moveTo(gx + 2, gy + 2);
        ctx.lineTo(gx + 3.5 + sway, gy - 2.5);
        ctx.stroke();
      }
      break;
    }

    case TILES.FLOWER: {
      ctx.fillStyle = n > 0.5 ? '#618748' : '#597f43';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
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
      ctx.fillStyle = n > 0.5 ? '#b49468' : '#a9895e';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      // Subtle packed-earth inner highlight
      ctx.fillStyle = 'rgba(236, 212, 168, 0.14)';
      drawDiamond(ctx, sx, sy, TILE_W - 14, TILE_H - 7);
      ctx.fill();
      // Cobblestones / pebbles
      ctx.fillStyle = 'rgba(84, 58, 34, 0.25)';
      ctx.beginPath();
      ctx.ellipse(sx - 7 + n * 6, sy - 2, 3.2, 1.6, 0.1, 0, Math.PI * 2);
      ctx.ellipse(sx + 6 - n2 * 5, sy + 3, 2.6, 1.3, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(65, 45, 25, 0.2)';
      ctx.lineWidth = 0.8;
      drawDiamond(ctx, sx, sy);
      ctx.stroke();
      break;
    }

    case TILES.FOREST: {
      ctx.fillStyle = '#476835';
      drawDiamond(ctx, sx, sy);
      ctx.fill();

      const sway = Math.sin(time * 0.0018 + tx * 0.7 + ty * 0.4) * 1.2;
      // Ground cast shadow
      ctx.fillStyle = 'rgba(18, 28, 14, 0.34)';
      ctx.beginPath();
      ctx.ellipse(sx + 3, sy + 2, 15, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Trunk with highlight
      ctx.fillStyle = '#4a3120';
      ctx.fillRect(sx - 2.5, sy - 11, 5, 13);
      ctx.fillStyle = '#684730';
      ctx.fillRect(sx - 1.5, sy - 10, 1.6, 11);

      // 3-tier Chinese pine canopy
      const tiers: [number, number, string, string][] = [
        [-8, 17, '#224222', '#2d562c'],
        [-19, 14, '#2a5229', '#386b35'],
        [-29, 10, '#366832', '#4c8444'],
      ];
      for (let i = 0; i < tiers.length; i++) {
        const [baseY, halfW, dark, light] = tiers[i];
        const tipX = sx + sway * (0.4 + i * 0.35);
        const tipY = sy + baseY - 14;
        // Shadow half
        ctx.fillStyle = dark;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(sx - halfW, sy + baseY);
        ctx.lineTo(sx, sy + baseY + 3);
        ctx.closePath();
        ctx.fill();
        // Sunlit half
        ctx.fillStyle = light;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(sx, sy + baseY + 3);
        ctx.lineTo(sx + halfW, sy + baseY);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case TILES.BAMBOO: {
      ctx.fillStyle = '#476d3f';
      drawDiamond(ctx, sx, sy);
      ctx.fill();

      // Dappled shadow
      ctx.fillStyle = 'rgba(18, 32, 16, 0.28)';
      ctx.beginPath();
      ctx.ellipse(sx + 2, sy + 2, 14, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      const sway = Math.sin(time * 0.0022 + tx * 0.8 + ty * 0.6) * 1.6;
      const stalks: [number, number, number][] = [
        [-8, 25, -1],
        [-1, 30, 0.8],
        [7, 23, -0.5],
      ];
      for (const [ox, height, lean] of stalks) {
        const topX = sx + ox + lean + sway;
        const topY = sy - height;
        ctx.strokeStyle = '#5c944b';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(sx + ox, sy + 2);
        ctx.lineTo(topX, topY);
        ctx.stroke();

        // Bamboo node rings
        ctx.strokeStyle = '#92cc7a';
        ctx.lineWidth = 1;
        for (const frac of [0.33, 0.66]) {
          const nx = sx + ox + (topX - (sx + ox)) * frac;
          const ny = sy + 2 + (topY - (sy + 2)) * frac;
          ctx.beginPath();
          ctx.moveTo(nx - 2, ny);
          ctx.lineTo(nx + 2, ny);
          ctx.stroke();
        }

        // Leaf cluster
        ctx.fillStyle = '#7ec468';
        ctx.beginPath();
        ctx.ellipse(topX + 4, topY + 2, 5.5, 1.9, -0.38, 0, Math.PI * 2);
        ctx.ellipse(topX - 4, topY + 5, 4.8, 1.7, 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case TILES.SNOW: {
      const grad = ctx.createLinearGradient(sx, sy - hh, sx, sy + hh);
      grad.addColorStop(0, n > 0.5 ? '#e4eef5' : '#dae6ef');
      grad.addColorStop(1, '#c6d7e4');
      ctx.fillStyle = grad;
      drawDiamond(ctx, sx, sy);
      ctx.fill();

      // Soft snowdrift ridge
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sx - 12, sy + 1);
      ctx.quadraticCurveTo(sx, sy - 4, sx + 12, sy + 1);
      ctx.stroke();

      // Crisp frost sparkle
      if (n > 0.7 && Math.sin(time * 0.004 + tx * 3 + ty) > 0.65) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx + (n2 - 0.5) * 18, sy + (n - 0.8) * 10, 2, 2);
      }
      break;
    }

    case TILES.DESERT: {
      const grad = ctx.createLinearGradient(sx - hw, sy, sx + hw, sy);
      grad.addColorStop(0, n > 0.5 ? '#cfa564' : '#c69b5b');
      grad.addColorStop(1, '#dfb979');
      ctx.fillStyle = grad;
      drawDiamond(ctx, sx, sy);
      ctx.fill();

      // Wind-rippled sand ridges
      ctx.strokeStyle = 'rgba(255, 236, 192, 0.34)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(sx - 15, sy + 1);
      ctx.quadraticCurveTo(sx - 2, sy - 4, sx + 13, sy + 1);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(135, 92, 42, 0.18)';
      ctx.beginPath();
      ctx.moveTo(sx - 12, sy + 3);
      ctx.quadraticCurveTo(sx, sy - 1, sx + 12, sy + 3);
      ctx.stroke();
      break;
    }

    case TILES.MOUNTAIN: {
      ctx.fillStyle = '#625c53';
      drawDiamond(ctx, sx, sy);
      ctx.fill();

      const peakH = 38 + Math.floor(n * 10);
      // Secondary rear peak for depth
      ctx.fillStyle = '#4e4840';
      ctx.beginPath();
      ctx.moveTo(sx - 11, sy - peakH + 12);
      ctx.lineTo(sx - hw + 1, sy);
      ctx.lineTo(sx + 2, sy + 4);
      ctx.closePath();
      ctx.fill();

      // Main peak shadow slope (left)
      ctx.fillStyle = '#575047';
      ctx.beginPath();
      ctx.moveTo(sx, sy - peakH);
      ctx.lineTo(sx - hw + 2, sy + 2);
      ctx.lineTo(sx, sy + hh - 1);
      ctx.closePath();
      ctx.fill();

      // Main peak sunlit slope (right)
      ctx.fillStyle = '#8b8173';
      ctx.beginPath();
      ctx.moveTo(sx, sy - peakH);
      ctx.lineTo(sx + hw - 2, sy + 2);
      ctx.lineTo(sx, sy + hh - 1);
      ctx.closePath();
      ctx.fill();

      // Ink ridge line
      ctx.strokeStyle = 'rgba(30, 24, 19, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx, sy - peakH);
      ctx.lineTo(sx - 3, sy - peakH * 0.45);
      ctx.lineTo(sx + 1, sy + hh - 3);
      ctx.stroke();

      // Snow cap for northern or tall peaks
      if (ty < 26 || n > 0.62) {
        ctx.fillStyle = '#eef5f9';
        ctx.beginPath();
        ctx.moveTo(sx, sy - peakH);
        ctx.lineTo(sx - 10, sy - peakH + 15);
        ctx.lineTo(sx - 3, sy - peakH + 12);
        ctx.lineTo(sx, sy - peakH + 17);
        ctx.lineTo(sx + 4, sy - peakH + 12);
        ctx.lineTo(sx + 10, sy - peakH + 15);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case TILES.BRIDGE: {
      ctx.fillStyle = '#2a6b90';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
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
      ctx.fillStyle = '#29688d';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      drawPrism(ctx, sx, sy, 6, '#a3774a', '#654526', '#7f5833', TILE_W - 2, TILE_H - 2);
      ctx.strokeStyle = 'rgba(54, 34, 16, 0.38)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(sx - 14, sy - 6);
      ctx.lineTo(sx + 14, sy - 6);
      ctx.moveTo(sx - 10, sy - 10);
      ctx.lineTo(sx + 10, sy - 2);
      ctx.stroke();
      // Mooring bollard
      ctx.fillStyle = '#5c3c20';
      ctx.fillRect(sx - 16, sy - 13, 3.2, 7);
      ctx.fillStyle = '#d9b56c';
      ctx.fillRect(sx - 16.5, sy - 14, 4.2, 2);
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
      ctx.fillStyle = '#b49468';
      drawDiamond(ctx, sx, sy);
      ctx.fill();
      const loc = options.location;
      const roof = loc?.roofColor || '#9e3226';

      // Soft building shadow
      ctx.fillStyle = 'rgba(18, 12, 8, 0.34)';
      ctx.beginPath();
      ctx.ellipse(sx + 4, sy + 4, 26, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Stone terrace plinth
      drawPrism(ctx, sx, sy, 4, '#c4b69b', '#7a7060', '#968a77', 50, 25);
      // Hall walls
      drawPrism(ctx, sx, sy - 4, 14, '#e5d4b2', '#74563d', '#94704f', 42, 21);

      // Warm lit doorway & windows
      ctx.fillStyle = '#f5c76b';
      ctx.fillRect(sx + 6, sy - 13, 5, 7);
      ctx.fillStyle = '#6b251c';
      ctx.fillRect(sx - 12, sy - 12, 5, 6);

      // Curved upturned Chinese eaves roof (飞檐)
      ctx.fillStyle = roof;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 40);
      ctx.quadraticCurveTo(sx + 14, sy - 24, sx + 31, sy - 17);
      ctx.lineTo(sx, sy - 4);
      ctx.lineTo(sx - 31, sy - 17);
      ctx.quadraticCurveTo(sx - 14, sy - 24, sx, sy - 40);
      ctx.closePath();
      ctx.fill();

      // Roof ridge highlight & gold trim
      ctx.strokeStyle = '#f4d27a';
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sx, sy - 40);
      ctx.lineTo(sx, sy - 4);
      ctx.strokeStyle = 'rgba(255, 232, 165, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Finial ornament
      ctx.fillStyle = '#f4d27a';
      ctx.beginPath();
      ctx.arc(sx, sy - 41, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Glowing golden Heavenly Book beacon when uncollected
      if (options.hasUncollectedBook) {
        const bob = Math.sin(time * 0.0045) * 3;
        const by = sy - 50 + bob;
        const glow = ctx.createRadialGradient(sx, by, 2, sx, by, 13);
        glow.addColorStop(0, 'rgba(255, 232, 130, 0.92)');
        glow.addColorStop(1, 'rgba(255, 210, 90, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(sx, by, 13, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffe58f';
        ctx.fillRect(sx - 4, by - 5, 8, 10);
        ctx.strokeStyle = '#9e3226';
        ctx.lineWidth = 1.1;
        ctx.strokeRect(sx - 4, by - 5, 8, 10);
      }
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

export function drawChest(ctx: CanvasRenderingContext2D, sx: number, sy: number, opened = false, time = 0): void {
  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.beginPath();
  ctx.ellipse(sx + 1, sy + 2, 14, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (opened) {
    drawPrism(ctx, sx, sy, 7, '#4a3525', '#322318', '#3f2c1e', 26, 13);
    return;
  }
  drawPrism(ctx, sx, sy, 11, '#d9a441', '#6e4520', '#8f5b2a', 26, 13);
  // Brass bands & lockplate
  ctx.strokeStyle = '#f4d27a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(sx - 6, sy - 11);
  ctx.lineTo(sx - 6, sy);
  ctx.moveTo(sx + 6, sy - 11);
  ctx.lineTo(sx + 6, sy);
  ctx.stroke();

  const glow = 0.45 + Math.sin(time * 0.006) * 0.3;
  ctx.fillStyle = `rgba(255, 236, 150, ${glow})`;
  ctx.beginPath();
  ctx.arc(sx, sy - 12, 4, 0, Math.PI * 2);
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
