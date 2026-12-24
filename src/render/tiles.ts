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
  ne?: TileId;
  nw?: TileId;
  se?: TileId;
  sw?: TileId;
  seaN?: boolean;
  seaS?: boolean;
  seaE?: boolean;
  seaW?: boolean;
};

export type TileDrawOptions = {
  location?: LocationDef | null;
  hasUncollectedBook?: boolean;
  neighbors?: TileNeighbors;
};

function isLandTile(tile: TileId | undefined): boolean {
  return tile !== undefined && tile !== TILES.WATER && tile !== TILES.DEEP_WATER;
}

function isPureWater(tile: TileId | undefined): boolean {
  return tile === TILES.WATER || tile === TILES.DEEP_WATER;
}

function fillWaterWedge(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  vx: number,
  vy: number,
  m1x: number,
  m1y: number,
  m2x: number,
  m2y: number,
  ctrlX: number,
  ctrlY: number,
  deep: boolean,
  time: number,
  wave: number
): void {
  const driftX = (time * (deep ? 0.005 : 0.009)) % 160;
  const driftY = Math.sin(time * 0.0009) * 3;
  const pat = getTileTexturePattern(ctx, deep ? 'deep_water' : 'water');

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(m1x, m1y);
  ctx.lineTo(vx, vy);
  ctx.lineTo(m2x, m2y);
  ctx.quadraticCurveTo(ctrlX, ctrlY, m1x, m1y);
  ctx.closePath();
  if (pat) {
    ctx.clip();
    ctx.translate(driftX, driftY);
    ctx.fillStyle = pat;
    ctx.fillRect(sx - TILE_W / 2 - driftX - 2, sy - TILE_H / 2 - driftY - 2, TILE_W + 4, TILE_H + 4);
  } else {
    ctx.fillStyle = deep ? '#1b4867' : '#30779e';
    ctx.fill();
  }
  ctx.restore();

  // Curved sandy beach + animated surf foam along the rounded headland
  ctx.strokeStyle = 'rgba(186, 174, 134, 0.42)';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(m1x, m1y);
  ctx.quadraticCurveTo(ctrlX, ctrlY, m2x, m2y);
  ctx.stroke();

  ctx.strokeStyle = `rgba(232, 248, 255, ${0.32 + wave * 0.28})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(m1x, m1y);
  ctx.quadraticCurveTo(ctrlX, ctrlY, m2x, m2y);
  ctx.stroke();
}

function drawLandCoastRounding(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  time: number,
  neighbors?: TileNeighbors
): void {
  if (!neighbors) return;
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  const wave = Math.sin(time * 0.0024 + tx * 0.72 + ty * 0.54) * 0.5 + 0.5;

  const mnX = sx + hw * 0.5;
  const mnY = sy - hh * 0.5;
  const meX = sx + hw * 0.5;
  const meY = sy + hh * 0.5;
  const msX = sx - hw * 0.5;
  const msY = sy + hh * 0.5;
  const mwX = sx - hw * 0.5;
  const mwY = sy - hh * 0.5;

  // Each protruding land corner where two adjacent orthogonal neighbors are open sea (not narrow river channels)
  const corners: [
    TileId | undefined,
    TileId | undefined,
    boolean | undefined,
    boolean | undefined,
    number,
    number,
    number,
    number,
    number,
    number,
  ][] = [
    [neighbors.w, neighbors.n, neighbors.seaW, neighbors.seaN, sx, sy - hh - 0.3, mwX, mwY, mnX, mnY],
    [neighbors.n, neighbors.e, neighbors.seaN, neighbors.seaE, sx + hw + 0.4, sy, mnX, mnY, meX, meY],
    [neighbors.e, neighbors.s, neighbors.seaE, neighbors.seaS, sx, sy + hh + 0.3, meX, meY, msX, msY],
    [neighbors.s, neighbors.w, neighbors.seaS, neighbors.seaW, sx - hw - 0.4, sy, msX, msY, mwX, mwY],
  ];

  for (const [t1, t2, sea1, sea2, vx, vy, m1x, m1y, m2x, m2y] of corners) {
    if (!isPureWater(t1) || !isPureWater(t2) || !sea1 || !sea2) continue;
    const deep = t1 === TILES.DEEP_WATER && t2 === TILES.DEEP_WATER;
    const ctrlX = sx + (vx - sx) * 0.48;
    const ctrlY = sy + (vy - sy) * 0.48;
    fillWaterWedge(ctx, sx, sy, vx, vy, m1x, m1y, m2x, m2y, ctrlX, ctrlY, deep, time, wave);
  }
}

function drawWaterCoveRounding(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  wave: number,
  neighbors?: TileNeighbors
): void {
  if (!neighbors) return;
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;

  const mnX = sx + hw * 0.5;
  const mnY = sy - hh * 0.5;
  const meX = sx + hw * 0.5;
  const meY = sy + hh * 0.5;
  const msX = sx - hw * 0.5;
  const msY = sy + hh * 0.5;
  const mwX = sx - hw * 0.5;
  const mwY = sy - hh * 0.5;

  const corners: [TileId | undefined, TileId | undefined, number, number, number, number, number, number][] = [
    [neighbors.w, neighbors.n, sx, sy - hh - 0.3, mwX, mwY, mnX, mnY],
    [neighbors.n, neighbors.e, sx + hw + 0.4, sy, mnX, mnY, meX, meY],
    [neighbors.e, neighbors.s, sx, sy + hh + 0.3, meX, meY, msX, msY],
    [neighbors.s, neighbors.w, sx - hw - 0.4, sy, msX, msY, mwX, mwY],
  ];

  for (const [t1, t2, vx, vy, m1x, m1y, m2x, m2y] of corners) {
    if (!isLandTile(t1) || !isLandTile(t2)) continue;
    // Skip rounding next to docks/bridges so piers connect cleanly
    if (t1 === TILES.DOCK || t2 === TILES.DOCK || t1 === TILES.BRIDGE || t2 === TILES.BRIDGE) continue;

    let biome: 'grass' | 'snow' | 'desert' = 'grass';
    if (t1 === TILES.SNOW || t2 === TILES.SNOW) biome = 'snow';
    else if (t1 === TILES.DESERT || t2 === TILES.DESERT) biome = 'desert';
    else biome = inferSurroundingBiome(tx, ty, neighbors);

    const ctrlX = sx + (vx - sx) * 0.48;
    const ctrlY = sy + (vy - sy) * 0.48;
    const pat = getTileTexturePattern(ctx, biome);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(m1x, m1y);
    ctx.lineTo(vx, vy);
    ctx.lineTo(m2x, m2y);
    ctx.quadraticCurveTo(ctrlX, ctrlY, m1x, m1y);
    ctx.closePath();
    ctx.fillStyle = pat || (biome === 'snow' ? '#d6e3ed' : biome === 'desert' ? '#c89e5d' : '#557b40');
    ctx.fill();
    ctx.restore();

    // Smooth curved bay beach & surf foam
    ctx.strokeStyle = 'rgba(186, 174, 134, 0.42)';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(m1x, m1y);
    ctx.quadraticCurveTo(ctrlX, ctrlY, m2x, m2y);
    ctx.stroke();

    ctx.strokeStyle = `rgba(232, 248, 255, ${0.32 + wave * 0.28})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(m1x, m1y);
    ctx.quadraticCurveTo(ctrlX, ctrlY, m2x, m2y);
    ctx.stroke();
  }
}

function isWaterConnected(tile: TileId | undefined): boolean {
  return (
    tile === TILES.WATER ||
    tile === TILES.DEEP_WATER ||
    tile === TILES.BRIDGE ||
    tile === TILES.DOCK
  );
}

function isNarrowRiverChannel(neighbors?: TileNeighbors): boolean {
  if (!neighbors) return false;
  const hasN = isWaterConnected(neighbors.n);
  const hasS = isWaterConnected(neighbors.s);
  const hasE = isWaterConnected(neighbors.e);
  const hasW = isWaterConnected(neighbors.w);
  const count = (hasN ? 1 : 0) + (hasS ? 1 : 0) + (hasE ? 1 : 0) + (hasW ? 1 : 0);
  if (count <= 1) return true;
  if (count === 2) {
    if ((hasN && hasS) || (hasE && hasW)) return true;
    if (hasN && hasE) return !isWaterConnected(neighbors.ne);
    if (hasN && hasW) return !isWaterConnected(neighbors.nw);
    if (hasS && hasE) return !isWaterConnected(neighbors.se);
    if (hasS && hasW) return !isWaterConnected(neighbors.sw);
  }
  return false;
}

function inferSurroundingBiome(
  tx: number,
  ty: number,
  neighbors?: TileNeighbors
): 'grass' | 'snow' | 'desert' {
  if (neighbors) {
    let grass = 0;
    let snow = 0;
    let desert = 0;
    const samples: [TileId | undefined, number, number, number][] = [
      [neighbors.n, tx, ty - 1, 2],
      [neighbors.s, tx, ty + 1, 2],
      [neighbors.e, tx + 1, ty, 2],
      [neighbors.w, tx - 1, ty, 2],
      [neighbors.ne, tx + 1, ty - 1, 1],
      [neighbors.nw, tx - 1, ty - 1, 1],
      [neighbors.se, tx + 1, ty + 1, 1],
      [neighbors.sw, tx - 1, ty + 1, 1],
    ];
    for (const [tile, ntx, nty, weight] of samples) {
      const b = getTileGroundBiome(tile, ntx, nty);
      if (b === 'grass') grass += weight;
      else if (b === 'snow') snow += weight;
      else if (b === 'desert') desert += weight;
    }
    if (grass > 0 || snow > 0 || desert > 0) {
      if (snow >= grass && snow >= desert && snow > 0) return 'snow';
      if (desert > grass && desert >= snow) return 'desert';
      return 'grass';
    }
  }
  if (ty < 22) return 'snow';
  if (tx < 21 && ty <= 48) return 'desert';
  return 'grass';
}

function drawOrganicRiverWater(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  time: number,
  neighbors?: TileNeighbors
): void {
  const wave = Math.sin(time * 0.0024 + tx * 0.72 + ty * 0.54) * 0.5 + 0.5;

  // Infer surrounding land biome by weighted 8-neighbor vote so riverbanks match neighbors seamlessly
  const baseBiome = inferSurroundingBiome(tx, ty, neighbors);

  fillGroundDiamond(
    ctx,
    sx,
    sy,
    baseBiome,
    baseBiome === 'snow' ? '#d6e3ed' : baseBiome === 'desert' ? '#c89e5d' : '#557b40'
  );
  drawBiomeTransitions(ctx, baseBiome, sx, sy, tx, ty, neighbors);

  const dirs: [number, number][] = [];
  if (isWaterConnected(neighbors?.n)) dirs.push([16, -16]);
  if (isWaterConnected(neighbors?.s)) dirs.push([-16, 16]);
  if (isWaterConnected(neighbors?.e)) dirs.push([16, 16]);
  if (isWaterConnected(neighbors?.w)) dirs.push([-16, -16]);

  const strokeChannel = (ox = 0, oy = 0): void => {
    ctx.beginPath();
    if (dirs.length === 0) {
      ctx.arc(ox, oy, 4, 0, Math.PI * 2);
    } else if (dirs.length === 2) {
      const [p1, p2] = dirs;
      const isStraight = p1[0] === -p2[0] && p1[1] === -p2[1];
      ctx.moveTo(p1[0] + ox, p1[1] + oy);
      if (isStraight) {
        ctx.lineTo(p2[0] + ox, p2[1] + oy);
      } else {
        ctx.quadraticCurveTo(ox, oy, p2[0] + ox, p2[1] + oy);
      }
    } else {
      for (const [dx, dy] of dirs) {
        ctx.moveTo(ox, oy);
        ctx.lineTo(dx + ox, dy + oy);
      }
    }
    ctx.stroke();
  };

  ctx.save();
  drawDiamond(ctx, sx, sy, TILE_W + 0.8, TILE_H + 0.5);
  ctx.clip();
  ctx.translate(sx, sy);
  ctx.scale(1, 0.5);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Warm sandy/earthy riverbank verge
  ctx.strokeStyle = baseBiome === 'snow' ? 'rgba(176, 198, 212, 0.62)' : 'rgba(166, 156, 118, 0.62)';
  ctx.lineWidth = 35;
  strokeChannel();

  // Animated gentle shoreline foam
  ctx.strokeStyle = `rgba(226, 246, 255, ${0.34 + wave * 0.22})`;
  ctx.lineWidth = 30;
  strokeChannel();

  // Main flowing water body with scrolling water texture
  const waterPat = getTileTexturePattern(ctx, 'water');
  if (waterPat) {
    const driftX = (time * 0.009) % 160;
    const driftY = Math.sin(time * 0.0009) * 3;
    ctx.save();
    ctx.translate(driftX, driftY * 2);
    ctx.strokeStyle = waterPat;
    ctx.lineWidth = 26.5;
    strokeChannel(-driftX, -driftY * 2);
    ctx.restore();
  } else {
    ctx.strokeStyle = '#30779e';
    ctx.lineWidth = 26.5;
    strokeChannel();
  }

  // Soft sunlit mid-stream current sheen
  ctx.strokeStyle = `rgba(206, 242, 255, ${0.14 + wave * 0.1})`;
  ctx.lineWidth = 9;
  strokeChannel();

  ctx.restore();

  // Scenic headwater spring stones & swaying reeds at river sources (dirs.length === 1)
  if (dirs.length === 1) {
    const [dx, dy] = dirs[0];
    // Opposite side of the outgoing river direction is the rounded spring bank
    const bx = sx - dx * 0.42;
    const by = sy - dy * 0.21;
    const sway = Math.sin(time * 0.0026 + tx + ty) * 1.1;

    // Smooth mossy river stones framing the spring headwater
    ctx.fillStyle = '#7b786e';
    ctx.beginPath();
    ctx.ellipse(bx - 4, by + 1, 4.2, 2.3, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#999487';
    ctx.beginPath();
    ctx.ellipse(bx + 3.5, by - 1, 3.2, 1.8, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Small cluster of lakeside reeds
    ctx.strokeStyle = 'rgba(72, 114, 54, 0.85)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(bx - 1, by + 1);
    ctx.lineTo(bx - 2.5 + sway, by - 6);
    ctx.moveTo(bx + 1.5, by + 1);
    ctx.lineTo(bx + 2 + sway, by - 7);
    ctx.moveTo(bx + 3.5, by + 1.5);
    ctx.lineTo(bx + 5 + sway * 0.8, by - 5);
    ctx.stroke();
  }
}

type GroundBiome = 'grass' | 'snow' | 'desert' | 'none';

function getTileGroundBiome(tile: TileId | undefined, tx: number, ty: number): GroundBiome {
  if (tile === undefined) return 'none';
  switch (tile) {
    case TILES.GRASS:
    case TILES.FLOWER:
    case TILES.BAMBOO:
      return 'grass';
    case TILES.SNOW:
      return 'snow';
    case TILES.DESERT:
      return 'desert';
    case TILES.FOREST:
      return ty < 22 ? 'snow' : 'grass';
    case TILES.MOUNTAIN:
      if (ty < 23) return 'snow';
      if (tx < 23 && ty <= 50) return 'desert';
      return 'grass';
    default:
      return 'none';
  }
}

function isRoadConnectable(tile: TileId | undefined): boolean {
  return (
    tile === TILES.ROAD ||
    tile === TILES.BRIDGE ||
    tile === TILES.DOCK ||
    tile === TILES.LANDMARK
  );
}

const BIOME_BLEND_RGB: Record<'grass' | 'snow' | 'desert', string> = {
  snow: '222, 234, 244',
  desert: '206, 165, 102',
  grass: '92, 128, 66',
};

function drawBiomeTransitions(
  ctx: CanvasRenderingContext2D,
  selfBiome: 'grass' | 'snow' | 'desert',
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  neighbors?: TileNeighbors
): void {
  if (!neighbors) return;
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  const edges: [TileId | undefined, number, number, number, number, number, number, number][] = [
    [neighbors.n, tx, ty - 1, sx, sy - hh, sx + hw, sy, 11],
    [neighbors.w, tx - 1, ty, sx, sy - hh, sx - hw, sy, 23],
    [neighbors.e, tx + 1, ty, sx + hw, sy, sx, sy + hh, 37],
    [neighbors.s, tx, ty + 1, sx - hw, sy, sx, sy + hh, 53],
  ];

  for (const [nbTile, ntx, nty, x1, y1, x2, y2, seed] of edges) {
    const nbBiome = getTileGroundBiome(nbTile, ntx, nty);
    if (nbBiome === 'none' || nbBiome === selfBiome) continue;

    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5;
    const reach = nbBiome === 'snow' ? 0.72 : nbBiome === 'desert' ? 0.68 : 0.52;
    const gx = mx + (sx - mx) * reach;
    const gy = my + (sy - my) * reach;

    const rgb = BIOME_BLEND_RGB[nbBiome];
    const peakAlpha = nbBiome === 'snow' ? 0.74 : nbBiome === 'desert' ? 0.68 : 0.44;
    const grad = ctx.createLinearGradient(mx, my, gx, gy);
    grad.addColorStop(0, `rgba(${rgb}, ${peakAlpha})`);
    grad.addColorStop(0.5, `rgba(${rgb}, ${peakAlpha * 0.42})`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(sx, sy);
    ctx.closePath();
    ctx.fill();

    // Organic edge flecks so transitions feel hand-painted rather than geometric
    const h1 = hash2D(tx, ty, seed);
    const h2 = hash2D(tx, ty, seed + 101);
    const px = x1 + (x2 - x1) * (0.25 + h1 * 0.5) + (sx - mx) * (0.14 + h2 * 0.22);
    const py = y1 + (y2 - y1) * (0.25 + h1 * 0.5) + (sy - my) * (0.14 + h2 * 0.22);
    if (nbBiome === 'snow') {
      ctx.fillStyle = 'rgba(242, 248, 255, 0.55)';
      ctx.beginPath();
      ctx.ellipse(px, py, 3.6 + h2 * 2, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (nbBiome === 'desert') {
      ctx.fillStyle = 'rgba(222, 186, 124, 0.48)';
      ctx.beginPath();
      ctx.ellipse(px, py, 3.2 + h1 * 1.8, 1.3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(108, 148, 76, 0.46)';
      ctx.beginPath();
      ctx.arc(px, py, 1.6 + h1 * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft diagonal corner dabs so snow/desert borders never show pinched diamond vertices
  const diagCorners: [TileId | undefined, number, number, number, number][] = [
    [neighbors.nw, tx - 1, ty - 1, sx, sy - hh],
    [neighbors.ne, tx + 1, ty - 1, sx + hw, sy],
    [neighbors.se, tx + 1, ty + 1, sx, sy + hh],
    [neighbors.sw, tx - 1, ty + 1, sx - hw, sy],
  ];
  for (const [dTile, dtx, dty, vx, vy] of diagCorners) {
    const dBiome = getTileGroundBiome(dTile, dtx, dty);
    if (dBiome === 'none' || dBiome === selfBiome) continue;
    const rgb = BIOME_BLEND_RGB[dBiome];
    const alpha = dBiome === 'snow' ? 0.42 : dBiome === 'desert' ? 0.36 : 0.24;
    ctx.save();
    drawDiamond(ctx, sx, sy, TILE_W + 0.8, TILE_H + 0.5);
    ctx.clip();
    const grad = ctx.createRadialGradient(vx, vy, 1, vx, vy, 16);
    grad.addColorStop(0, `rgba(${rgb}, ${alpha})`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(vx, vy, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawConnectedRoad(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  time: number,
  n: number,
  n2: number,
  neighbors?: TileNeighbors
): void {
  // Choose underlying biome by weighted 8-neighbor vote so roads rest organically on grass, snow, or desert
  const baseBiome = inferSurroundingBiome(tx, ty, neighbors);

  fillGroundDiamond(
    ctx,
    sx,
    sy,
    baseBiome,
    baseBiome === 'snow' ? '#d6e3ed' : baseBiome === 'desert' ? '#c89e5d' : '#557b40'
  );
  drawBiomeTransitions(ctx, baseBiome, sx, sy, tx, ty, neighbors);

  const hasN = isRoadConnectable(neighbors?.n);
  const hasS = isRoadConnectable(neighbors?.s);
  const hasE = isRoadConnectable(neighbors?.e);
  const hasW = isRoadConnectable(neighbors?.w);
  const dirs: [number, number][] = [];
  if (hasN) dirs.push([16, -16]);
  if (hasS) dirs.push([-16, 16]);
  if (hasE) dirs.push([16, 16]);
  if (hasW) dirs.push([-16, -16]);

  const roadPat = getTileTexturePattern(ctx, 'road');
  const strokeRoadPath = (): void => {
    ctx.beginPath();
    if (dirs.length === 0) {
      ctx.arc(0, 0, 2, 0, Math.PI * 2);
    } else if (dirs.length === 2) {
      const [p1, p2] = dirs;
      const isStraight = p1[0] === -p2[0] && p1[1] === -p2[1];
      ctx.moveTo(p1[0], p1[1]);
      if (isStraight) {
        ctx.lineTo(p2[0], p2[1]);
      } else {
        ctx.quadraticCurveTo(0, 0, p2[0], p2[1]);
      }
    } else {
      for (const [dx, dy] of dirs) {
        ctx.moveTo(0, 0);
        ctx.lineTo(dx, dy);
      }
    }
    ctx.stroke();
  };

  ctx.save();
  drawDiamond(ctx, sx, sy, TILE_W + 0.8, TILE_H + 0.5);
  ctx.clip();
  ctx.translate(sx, sy);
  ctx.scale(1, 0.5);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft earthy shoulder / recessed bank
  ctx.strokeStyle = baseBiome === 'snow' ? 'rgba(92, 82, 68, 0.34)' : 'rgba(62, 44, 24, 0.32)';
  ctx.lineWidth = 23;
  strokeRoadPath();

  // Main packed-earth road body
  ctx.strokeStyle = roadPat || (n > 0.5 ? '#b69568' : '#aa8a5e');
  ctx.lineWidth = 18;
  strokeRoadPath();

  // Subtle sunlit worn center track
  ctx.strokeStyle = 'rgba(244, 224, 184, 0.24)';
  ctx.lineWidth = 8.5;
  strokeRoadPath();

  // Scattered flagstone pebbles along the road surface
  if (n > 0.42) {
    ctx.fillStyle = 'rgba(120, 96, 68, 0.34)';
    ctx.beginPath();
    ctx.arc((n2 - 0.5) * 10, (n - 0.5) * 10, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Roadside stone lantern near landmarks (adds welcoming wuxia atmosphere)
  const nearLandmark =
    neighbors?.n === TILES.LANDMARK ||
    neighbors?.s === TILES.LANDMARK ||
    neighbors?.e === TILES.LANDMARK ||
    neighbors?.w === TILES.LANDMARK;
  if (nearLandmark && n > 0.46) {
    const lx = sx + (n2 > 0.5 ? 14 : -14);
    const ly = sy - 1;
    const flicker = 0.72 + Math.sin(time * 0.006 + tx * 2 + ty) * 0.22;
    // Soft lantern glow
    const glow = ctx.createRadialGradient(lx, ly - 10, 1, lx, ly - 10, 13);
    glow.addColorStop(0, `rgba(255, 214, 128, ${0.42 * flicker})`);
    glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly - 10, 13, 0, Math.PI * 2);
    ctx.fill();
    // Pedestal & shaft
    ctx.fillStyle = '#6f6a60';
    ctx.fillRect(lx - 2.2, ly - 2, 4.4, 2.5);
    ctx.fillStyle = '#8b857a';
    ctx.fillRect(lx - 1.3, ly - 9, 2.6, 7);
    // Warm paper lantern chamber
    ctx.fillStyle = '#ffe59e';
    ctx.fillRect(lx - 1.8, ly - 12, 3.6, 3);
    // Curved stone cap
    ctx.fillStyle = '#5a554c';
    ctx.beginPath();
    ctx.moveTo(lx - 4, ly - 12);
    ctx.lineTo(lx, ly - 15);
    ctx.lineTo(lx + 4, ly - 12);
    ctx.closePath();
    ctx.fill();
  }
}

function drawOrientedBridge(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  time: number,
  neighbors?: TileNeighbors
): void {
  const wave = Math.sin(time * 0.0024 + tx * 0.72 + ty * 0.54) * 0.5 + 0.5;
  if (isNarrowRiverChannel(neighbors)) {
    drawOrganicRiverWater(ctx, sx, sy, tx, ty, time, neighbors);
  } else {
    fillGroundDiamond(ctx, sx, sy, 'water', '#2a6b90', (time * 0.009) % 160, Math.sin(time * 0.0009) * 3);
  }

  // Determine bridge span axis: N-S (SW↔NE) vs E-W (NW↔SE)
  const nsScore = (isLandTile(neighbors?.n) ? 1 : 0) + (isLandTile(neighbors?.s) ? 1 : 0);
  const ewScore = (isLandTile(neighbors?.e) ? 1 : 0) + (isLandTile(neighbors?.w) ? 1 : 0);
  const isNS = nsScore > ewScore;

  // Span endpoints along the bridge axis, plus half-width vector perpendicular in iso space
  const ax = sx - 18;
  const ay = isNS ? sy + 9 : sy - 9;
  const bx = sx + 18;
  const by = isNS ? sy - 9 : sy + 9;
  const ux = isNS ? 10 : -10;
  const uy = 5;

  const archH = (t: number): number => 3.5 + Math.sin(t * Math.PI) * 6.5;
  const pt = (t: number, side: number, lift = 0): [number, number] => [
    ax + (bx - ax) * t + ux * side,
    ay + (by - ay) * t + uy * side - archH(t) - lift,
  ];

  // Subtle dark shadow on the water beneath the arch
  ctx.fillStyle = 'rgba(10, 22, 34, 0.34)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 4, 21, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gentle water foam at both stone abutments
  ctx.strokeStyle = `rgba(224, 246, 255, ${0.28 + wave * 0.2})`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(ax + ux * 0.2, ay + uy * 0.2 + 2, 7, 3, 0, 0, Math.PI * 2);
  ctx.moveTo(bx + ux * 0.2 + 7, by + uy * 0.2 + 2);
  ctx.ellipse(bx + ux * 0.2, by + uy * 0.2 + 2, 7, 3, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Back railing (drawn behind deck for proper depth)
  const drawRailing = (side: number, railColor: string, postColor: string): void => {
    const postTs = [0.08, 0.36, 0.64, 0.92];
    ctx.strokeStyle = railColor;
    ctx.lineWidth = 1.6;
    for (const railLift of [3.4, 6.8]) {
      ctx.beginPath();
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        const [rx, ry] = pt(t, side, railLift);
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.stroke();
    }
    for (const t of postTs) {
      const [px, py] = pt(t, side, 0);
      ctx.strokeStyle = postColor;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, py - 8.2);
      ctx.stroke();
      // Carved finial cap
      ctx.fillStyle = '#e8d4a8';
      ctx.beginPath();
      ctx.arc(px, py - 8.6, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  drawRailing(-0.92, '#7d2f24', '#5c2018');

  // Front stone arch side wall with carved arch opening underneath
  ctx.fillStyle = '#7c7468';
  ctx.beginPath();
  const [f0x, f0y] = pt(0, 1);
  ctx.moveTo(f0x, f0y);
  for (let i = 1; i <= 8; i++) {
    const [fx, fy] = pt(i / 8, 1);
    ctx.lineTo(fx, fy);
  }
  const [f1x, f1y] = pt(1, 1);
  ctx.lineTo(f1x, f1y + 6);
  // Arch cutout underside
  const [archMidX, archMidY] = pt(0.5, 1);
  ctx.quadraticCurveTo(archMidX, archMidY + 3.5, f0x, f0y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(42, 36, 28, 0.45)';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Arched cedar/stone deck surface
  ctx.fillStyle = '#b98d5c';
  ctx.beginPath();
  for (let i = 0; i <= 8; i++) {
    const [dx, dy] = pt(i / 8, -1);
    if (i === 0) ctx.moveTo(dx, dy);
    else ctx.lineTo(dx, dy);
  }
  for (let i = 8; i >= 0; i--) {
    const [dx, dy] = pt(i / 8, 1);
    ctx.lineTo(dx, dy);
  }
  ctx.closePath();
  ctx.fill();

  // Sunlit crown highlight on deck
  ctx.strokeStyle = 'rgba(255, 236, 198, 0.35)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i <= 8; i++) {
    const [cx, cy] = pt(i / 8, 0);
    if (i === 0) ctx.moveTo(cx, cy);
    else ctx.lineTo(cx, cy);
  }
  ctx.stroke();

  // Cross-plank seams following the bridge curve
  ctx.strokeStyle = 'rgba(64, 42, 22, 0.36)';
  ctx.lineWidth = 0.85;
  for (let i = 1; i <= 7; i++) {
    const t = i / 8;
    const [p1x, p1y] = pt(t, -0.95);
    const [p2x, p2y] = pt(t, 0.95);
    ctx.beginPath();
    ctx.moveTo(p1x, p1y);
    ctx.lineTo(p2x, p2y);
    ctx.stroke();
  }

  // Front vermilion lacquer railing
  drawRailing(0.92, '#a83a2c', '#7a251c');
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

      if (!deep && isNarrowRiverChannel(options.neighbors)) {
        drawOrganicRiverWater(ctx, sx, sy, tx, ty, time, options.neighbors);
      } else {
        const driftX = (time * (deep ? 0.005 : 0.009)) % 160;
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

        // Soft sandy/wet bank + animated surf foam where water meets land, plus shallow↔deep water feathering
        const nb = options.neighbors;
        if (nb) {
          const edges: [TileId | undefined, number, number, number, number, boolean, boolean][] = [
            [
              nb.n,
              sx,
              sy - hh + 1,
              sx + hw - 1,
              sy - 0.5,
              (isPureWater(nb.w) && isPureWater(nb.nw)) || (isLandTile(nb.w) && nb.w !== TILES.DOCK && nb.w !== TILES.BRIDGE),
              (isPureWater(nb.e) && isPureWater(nb.ne)) || (isLandTile(nb.e) && nb.e !== TILES.DOCK && nb.e !== TILES.BRIDGE),
            ],
            [
              nb.w,
              sx,
              sy - hh + 1,
              sx - hw + 1,
              sy - 0.5,
              (isPureWater(nb.n) && isPureWater(nb.nw)) || (isLandTile(nb.n) && nb.n !== TILES.DOCK && nb.n !== TILES.BRIDGE),
              (isPureWater(nb.s) && isPureWater(nb.sw)) || (isLandTile(nb.s) && nb.s !== TILES.DOCK && nb.s !== TILES.BRIDGE),
            ],
            [
              nb.e,
              sx + hw - 1,
              sy + 0.5,
              sx,
              sy + hh - 1,
              (isPureWater(nb.n) && isPureWater(nb.ne)) || (isLandTile(nb.n) && nb.n !== TILES.DOCK && nb.n !== TILES.BRIDGE),
              (isPureWater(nb.s) && isPureWater(nb.se)) || (isLandTile(nb.s) && nb.s !== TILES.DOCK && nb.s !== TILES.BRIDGE),
            ],
            [
              nb.s,
              sx - hw + 1,
              sy + 0.5,
              sx,
              sy + hh - 1,
              (isPureWater(nb.w) && isPureWater(nb.sw)) || (isLandTile(nb.w) && nb.w !== TILES.DOCK && nb.w !== TILES.BRIDGE),
              (isPureWater(nb.e) && isPureWater(nb.se)) || (isLandTile(nb.e) && nb.e !== TILES.DOCK && nb.e !== TILES.BRIDGE),
            ],
          ];
          for (const [nbTile, x1, y1, x2, y2, trimStart, trimEnd] of edges) {
            if (isLandTile(nbTile)) {
              const sx1 = trimStart ? (x1 + x2) * 0.5 : x1;
              const sy1 = trimStart ? (y1 + y2) * 0.5 : y1;
              const sx2 = trimEnd ? (x1 + x2) * 0.5 : x2;
              const sy2 = trimEnd ? (y1 + y2) * 0.5 : y2;
              if (sx1 !== sx2 || sy1 !== sy2) {
                // Warm shallow shoal band
                ctx.strokeStyle = 'rgba(186, 174, 134, 0.34)';
                ctx.lineWidth = 4.2;
                ctx.beginPath();
                ctx.moveTo(sx1, sy1);
                ctx.lineTo(sx2, sy2);
                ctx.stroke();
                // Animated white surf line
                ctx.strokeStyle = `rgba(232, 248, 255, ${0.32 + wave * 0.28})`;
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(sx1, sy1);
                ctx.lineTo(sx2, sy2);
                ctx.stroke();
              }
            } else if (!deep && nbTile === TILES.DEEP_WATER) {
              const mx = (x1 + x2) * 0.5;
              const my = (y1 + y2) * 0.5;
              const grad = ctx.createLinearGradient(mx, my, mx + (sx - mx) * 0.78, my + (sy - my) * 0.78);
              grad.addColorStop(0, 'rgba(22, 62, 92, 0.58)');
              grad.addColorStop(0.55, 'rgba(22, 62, 92, 0.24)');
              grad.addColorStop(1, 'rgba(22, 62, 92, 0)');
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.moveTo(x1, y1);
              ctx.lineTo(x2, y2);
              ctx.lineTo(sx, sy);
              ctx.closePath();
              ctx.fill();
            } else if (deep && nbTile === TILES.WATER) {
              const mx = (x1 + x2) * 0.5;
              const my = (y1 + y2) * 0.5;
              const grad = ctx.createLinearGradient(mx, my, mx + (sx - mx) * 0.72, my + (sy - my) * 0.72);
              grad.addColorStop(0, 'rgba(54, 130, 172, 0.45)');
              grad.addColorStop(0.55, 'rgba(54, 130, 172, 0.18)');
              grad.addColorStop(1, 'rgba(54, 130, 172, 0)');
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.moveTo(x1, y1);
              ctx.lineTo(x2, y2);
              ctx.lineTo(sx, sy);
              ctx.closePath();
              ctx.fill();
            }
          }
          // Soft diagonal shallow↔deep water corner blending
          const targetWater = deep ? TILES.WATER : TILES.DEEP_WATER;
          const waterDiags: [TileId | undefined, number, number][] = [
            [nb.nw, sx, sy - hh],
            [nb.ne, sx + hw, sy],
            [nb.se, sx, sy + hh],
            [nb.sw, sx - hw, sy],
          ];
          for (const [dTile, vx, vy] of waterDiags) {
            if (dTile !== targetWater) continue;
            ctx.save();
            drawDiamond(ctx, sx, sy, TILE_W + 0.8, TILE_H + 0.5);
            ctx.clip();
            const grad = ctx.createRadialGradient(vx, vy, 1, vx, vy, 15);
            grad.addColorStop(0, deep ? 'rgba(54, 130, 172, 0.34)' : 'rgba(22, 62, 92, 0.4)');
            grad.addColorStop(1, 'rgba(22, 62, 92, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(vx, vy, 15, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          // Round concave inner bay corners smoothly
          drawWaterCoveRounding(ctx, sx, sy, tx, ty, wave, nb);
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
      drawBiomeTransitions(ctx, 'grass', sx, sy, tx, ty, options.neighbors);
      drawLandCoastRounding(ctx, sx, sy, tx, ty, time, options.neighbors);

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
      drawBiomeTransitions(ctx, 'grass', sx, sy, tx, ty, options.neighbors);
      drawLandCoastRounding(ctx, sx, sy, tx, ty, time, options.neighbors);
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
      drawConnectedRoad(ctx, sx, sy, tx, ty, time, n, n2, options.neighbors);
      break;
    }

    case TILES.FOREST: {
      const nb = options.neighbors;
      const isNorthern = inferSurroundingBiome(tx, ty, nb) === 'snow';
      fillGroundDiamond(ctx, sx, sy, isNorthern ? 'snow' : 'grass', isNorthern ? '#cedbe5' : '#4a6d37');
      drawBiomeTransitions(ctx, isNorthern ? 'snow' : 'grass', sx, sy, tx, ty, nb);
      drawLandCoastRounding(ctx, sx, sy, tx, ty, time, nb);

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
      drawBiomeTransitions(ctx, 'grass', sx, sy, tx, ty, options.neighbors);
      drawLandCoastRounding(ctx, sx, sy, tx, ty, time, options.neighbors);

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
      drawBiomeTransitions(ctx, 'snow', sx, sy, tx, ty, options.neighbors);
      drawLandCoastRounding(ctx, sx, sy, tx, ty, time, options.neighbors);

      // Crisp frost sparkle
      if (n > 0.72 && Math.sin(time * 0.004 + tx * 3 + ty) > 0.68) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx + (n2 - 0.5) * 18, sy + (n - 0.8) * 10, 2, 2);
      }
      break;
    }

    case TILES.DESERT: {
      fillGroundDiamond(ctx, sx, sy, 'desert', n > 0.5 ? '#cfa564' : '#c69b5b');
      drawBiomeTransitions(ctx, 'desert', sx, sy, tx, ty, options.neighbors);
      drawLandCoastRounding(ctx, sx, sy, tx, ty, time, options.neighbors);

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
      const mountainBiome = inferSurroundingBiome(tx, ty, nb);
      const isSnow = mountainBiome === 'snow';
      const isDesert = mountainBiome === 'desert';
      fillGroundDiamond(
        ctx,
        sx,
        sy,
        mountainBiome,
        isSnow ? '#cddae4' : isDesert ? '#c99f5e' : '#557542'
      );
      drawBiomeTransitions(ctx, mountainBiome, sx, sy, tx, ty, nb);
      drawLandCoastRounding(ctx, sx, sy, tx, ty, time, nb);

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
      const jitterX = (n2 - 0.5) * 6;
      const jitterY = (n - 0.5) * 3;
      const mx = sx + jitterX;
      const my = sy + jitterY;
      if (!drawTerrainProp(ctx, key, mx, my, scale, flip, isHill ? 24 : 28, isHill ? 10 : 12)) {
        ctx.fillStyle = '#625c53';
        ctx.beginPath();
        ctx.moveTo(sx, sy - 36);
        ctx.lineTo(sx - hw + 2, sy + 2);
        ctx.lineTo(sx + hw - 2, sy + 2);
        ctx.closePath();
        ctx.fill();
      } else if (nb) {
        // Soften the mountain sprite's diamond V-base into surrounding snowdrifts / sand dunes / foothills
        const exposedS = nb.s !== TILES.MOUNTAIN;
        const exposedE = nb.e !== TILES.MOUNTAIN;
        if (exposedS || exposedE) {
          const rgb = isSnow ? '226, 234, 244' : isDesert ? '210, 174, 114' : '92, 124, 68';
          const peakA = isSnow ? 0.92 : isDesert ? 0.84 : 0.62;
          const drawDrift = (dx: number, dy: number, rx: number, ry: number): void => {
            ctx.save();
            ctx.translate(mx + dx, my + dy);
            ctx.scale(1, ry / rx);
            const g = ctx.createRadialGradient(0, 0, rx * 0.18, 0, 0, rx);
            g.addColorStop(0, `rgba(${rgb}, ${peakA})`);
            g.addColorStop(0.55, `rgba(${rgb}, ${peakA * 0.52})`);
            g.addColorStop(1, `rgba(${rgb}, 0)`);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(0, 0, rx, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          };
          if (exposedS) {
            drawDrift(-28 * scale, 2 * scale, 16 * scale, 7.5 * scale);
            drawDrift(-19 * scale, 6 * scale, 18 * scale, 8 * scale);
            drawDrift(-8 * scale, 11 * scale, 17 * scale, 8 * scale);
          }
          if (exposedE) {
            drawDrift(28 * scale, 2 * scale, 16 * scale, 7.5 * scale);
            drawDrift(19 * scale, 6 * scale, 18 * scale, 8 * scale);
            drawDrift(8 * scale, 11 * scale, 17 * scale, 8 * scale);
          }
          if (exposedS && exposedE) {
            drawDrift(0, 13 * scale, 22 * scale, 10 * scale);
          }
        }
      }
      break;
    }

    case TILES.BRIDGE: {
      drawOrientedBridge(ctx, sx, sy, tx, ty, time, options.neighbors);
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
      drawSpecializedLandmark(
        ctx,
        sx,
        sy,
        tx,
        ty,
        time,
        options.location || null,
        Boolean(options.hasUncollectedBook),
        options.neighbors
      );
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
  tx: number,
  ty: number,
  time: number,
  loc: LocationDef | null,
  hasUncollectedBook: boolean,
  neighbors?: TileNeighbors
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
  if (groundKey === 'grass' || groundKey === 'snow' || groundKey === 'desert') {
    drawBiomeTransitions(ctx, groundKey, sx, sy, tx, ty, neighbors);
  }

  const key = resolveLandmarkSpriteKey(loc);
  const spec = LANDMARK_SPRITE_SPECS[key];

  // Subtle breathing golden-ink aura for landmarks guarding an uncollected Heavenly Book
  if (hasUncollectedBook) {
    const pulse = 0.55 + Math.sin(time * 0.0032 + sx * 0.02) * 0.35;
    const rx = Math.round(spec.drawWidth * 0.42);
    const ry = Math.round(spec.drawWidth * 0.18);
    ctx.save();
    ctx.translate(sx, sy + 2);
    ctx.scale(1, ry / Math.max(1, rx));
    const aura = ctx.createRadialGradient(0, 0, rx * 0.18, 0, 0, rx);
    aura.addColorStop(0, `rgba(255, 224, 128, ${0.32 * pulse})`);
    aura.addColorStop(0.6, `rgba(240, 184, 72, ${0.16 * pulse})`);
    aura.addColorStop(1, 'rgba(240, 184, 72, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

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
  } else {
    // Brief fallback while sprite image decodes on first paint
    drawPrism(ctx, sx, sy, 14, '#e6d5b5', '#6e523a', '#8c694b', 38, 19);
    ctx.fillStyle = roof;
    drawDiamond(ctx, sx, sy - 16, 44, 22);
    ctx.fill();
  }

  // Gentle rising golden ink-sparks for uncollected Heavenly Books
  if (hasUncollectedBook) {
    for (let i = 0; i < 3; i++) {
      const cycle = ((time * 0.00045 + i * 0.33 + sx * 0.007) % 1 + 1) % 1;
      const sparkX = sx + Math.sin(cycle * Math.PI * 2 + i * 2.1) * 14;
      const sparkY = sy - 6 - cycle * 36;
      const alpha = Math.sin(cycle * Math.PI) * 0.72;
      ctx.fillStyle = `rgba(255, 232, 150, ${alpha})`;
      ctx.beginPath();
      ctx.arc(sparkX, sparkY, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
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
