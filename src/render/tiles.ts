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
import { inferMountainBiome } from './mountainBiome.ts';
import { inferLandmarkGround } from './landmarkGround.ts';
import {
  EDGE_CORNERS,
  collectGrassShoreChains,
  cornerLandOffsets,
  driftedShorePoints,
  easeShoreEnds,
  grassBeachSides,
  grassBeachTips,
  grassShoreEndPins,
  inlandShorePoints,
  isGrassBeachTile,
  offsetShorePoints,
  resampleShoreChain,
  shoreSandTiles,
  shoreWidthAtCorner,
  smoothShoreChain,
  type CoastCorner,
  type CoastSide,
  type ShoreLookup,
  type ShorePoint,
} from './coastShore.ts';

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
  wideWaterN?: boolean;
  wideWaterS?: boolean;
  wideWaterE?: boolean;
  wideWaterW?: boolean;
  openSea?: boolean;
};

export type TileDrawOptions = {
  location?: LocationDef | null;
  hasUncollectedBook?: boolean;
  neighbors?: TileNeighbors;
  isIndoor?: boolean;
  biomeOverride?: 'grass' | 'snow' | 'desert';
  alwaysDrawProp?: boolean;
  layer?: 'all' | 'ground' | 'props';
};

function isLandTile(tile: TileId | undefined): boolean {
  return tile !== undefined && tile !== TILES.WATER && tile !== TILES.DEEP_WATER;
}

function isShoreLandTile(tile: TileId | undefined): boolean {
  return (
    tile !== undefined &&
    tile !== TILES.WATER &&
    tile !== TILES.DEEP_WATER &&
    tile !== TILES.BRIDGE &&
    tile !== TILES.DOCK
  );
}

function drawStoneFloorEdgeTrim(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  neighbors?: TileNeighbors
): void {
  if (!neighbors) return;
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  const shouldTrim = (nb: TileId | undefined): boolean =>
    nb === TILES.WOOD_FLOOR ||
    nb === TILES.GRASS ||
    nb === TILES.FLOWER ||
    nb === TILES.SNOW ||
    nb === TILES.DESERT;
  const edges: [TileId | undefined, number, number, number, number, number, number][] = [
    [neighbors.n, sx, sy - hh + 0.5, sx + hw - 0.5, sy, -0.5, 0.5],
    [neighbors.w, sx, sy - hh + 0.5, sx - hw + 0.5, sy, 0.5, 0.5],
    [neighbors.e, sx + hw - 0.5, sy, sx, sy + hh - 0.5, -0.5, -0.5],
    [neighbors.s, sx - hw + 0.5, sy, sx, sy + hh - 0.5, 0.5, -0.5],
  ];
  for (const [nb, x1, y1, x2, y2, ox, oy] of edges) {
    if (!shouldTrim(nb)) continue;
    // Soft outer contact shadow grounding stone terrace onto wood or earth
    ctx.strokeStyle = 'rgba(24, 18, 12, 0.34)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x1 - ox, y1 - oy);
    ctx.lineTo(x2 - ox, y2 - oy);
    ctx.stroke();
    // Subtle carved stone bevel highlight inside the edge
    ctx.strokeStyle = 'rgba(220, 212, 196, 0.32)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x1 + ox, y1 + oy);
    ctx.lineTo(x2 + ox, y2 + oy);
    ctx.stroke();
  }
}

function isIndoorFloorTile(tile: TileId | undefined): boolean {
  return (
    tile === TILES.WOOD_FLOOR ||
    tile === TILES.STONE_FLOOR ||
    tile === TILES.ROAD ||
    tile === TILES.PILLAR ||
    tile === TILES.BED ||
    tile === TILES.ALTAR
  );
}

function inferIndoorFloor(neighbors?: TileNeighbors): 'wood_floor' | 'stone_floor' {
  if (!neighbors) return 'stone_floor';
  const list = [
    neighbors.n,
    neighbors.s,
    neighbors.e,
    neighbors.w,
    neighbors.ne,
    neighbors.nw,
    neighbors.se,
    neighbors.sw,
  ];
  let wood = 0;
  let stone = 0;
  for (const t of list) {
    if (t === TILES.WOOD_FLOOR || t === TILES.BED) wood++;
    else if (t === TILES.STONE_FLOOR) stone++;
  }
  return wood > stone ? 'wood_floor' : 'stone_floor';
}

function drawIndoorWallAO(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  neighbors?: TileNeighbors
): void {
  if (!neighbors) return;
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  const shadowEdges: [boolean, number, number, number, number][] = [
    [neighbors.n === TILES.WALL, sx, sy - hh, sx + hw, sy],
    [neighbors.w === TILES.WALL, sx, sy - hh, sx - hw, sy],
    [neighbors.e === TILES.WALL, sx + hw, sy, sx, sy + hh],
    [neighbors.s === TILES.WALL, sx - hw, sy, sx, sy + hh],
  ];
  for (let i = 0; i < shadowEdges.length; i++) {
    const [hasWall, x1, y1, x2, y2] = shadowEdges[i];
    if (!hasWall) continue;
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5;
    // Back walls (N & W) cast a deeper architectural shadow onto the floor
    const depth = i < 2 ? 0.85 : 0.45;
    const peak = i < 2 ? 0.36 : 0.18;
    const grad = ctx.createLinearGradient(mx, my, mx + (sx - mx) * depth, my + (sy - my) * depth);
    grad.addColorStop(0, `rgba(14, 9, 5, ${peak})`);
    grad.addColorStop(1, 'rgba(14, 9, 5, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(sx, sy);
    ctx.closePath();
    ctx.fill();
  }
}

function drawIndoorWelcomeRug(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  neighbors?: TileNeighbors
): void {
  const floorKey = inferIndoorFloor(neighbors);
  fillGroundDiamond(ctx, sx, sy, floorKey, floorKey === 'wood_floor' ? '#875e39' : '#807a70');
  drawIndoorWallAO(ctx, sx, sy, neighbors);

  // Woven crimson & gold Chinese brocade welcome runner
  ctx.fillStyle = '#8e2820';
  drawDiamond(ctx, sx, sy, TILE_W - 14, TILE_H - 7);
  ctx.fill();
  ctx.strokeStyle = '#d9ae58';
  ctx.lineWidth = 1.4;
  drawDiamond(ctx, sx, sy, TILE_W - 18, TILE_H - 9);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(244, 210, 122, 0.45)';
  ctx.lineWidth = 0.8;
  drawDiamond(ctx, sx, sy, TILE_W - 28, TILE_H - 14);
  ctx.stroke();
}

function drawWallLatticeAndLantern(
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
  const facingSW = isIndoorFloorTile(neighbors.s);
  const facingSE = isIndoorFloorTile(neighbors.e);

  // Carved wooden lattice window with warm glowing oiled-paper panes
  if ((tx + ty) % 3 === 1) {
    if (facingSW && !facingSE) {
      // Left-facing interior wall face: (-hw, sy) to (0, sy + hh)
      ctx.fillStyle = 'rgba(255, 224, 152, 0.34)';
      ctx.beginPath();
      ctx.moveTo(sx - hw * 0.72, sy - 23 + hh * 0.28);
      ctx.lineTo(sx - hw * 0.22, sy - 23 + hh * 0.78);
      ctx.lineTo(sx - hw * 0.22, sy - 11 + hh * 0.78);
      ctx.lineTo(sx - hw * 0.72, sy - 11 + hh * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#4a1b14';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      // Lattice crossbar
      ctx.beginPath();
      ctx.moveTo(sx - hw * 0.47, sy - 23 + hh * 0.53);
      ctx.lineTo(sx - hw * 0.47, sy - 11 + hh * 0.53);
      ctx.moveTo(sx - hw * 0.72, sy - 17 + hh * 0.28);
      ctx.lineTo(sx - hw * 0.22, sy - 17 + hh * 0.78);
      ctx.stroke();
    } else if (facingSE && !facingSW) {
      // Right-facing interior wall face: (0, sy + hh) to (+hw, sy)
      ctx.fillStyle = 'rgba(255, 224, 152, 0.42)';
      ctx.beginPath();
      ctx.moveTo(sx + hw * 0.22, sy - 23 + hh * 0.78);
      ctx.lineTo(sx + hw * 0.72, sy - 23 + hh * 0.28);
      ctx.lineTo(sx + hw * 0.72, sy - 11 + hh * 0.28);
      ctx.lineTo(sx + hw * 0.22, sy - 11 + hh * 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#521e16';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sx + hw * 0.47, sy - 23 + hh * 0.53);
      ctx.lineTo(sx + hw * 0.47, sy - 11 + hh * 0.53);
      ctx.moveTo(sx + hw * 0.22, sy - 17 + hh * 0.78);
      ctx.lineTo(sx + hw * 0.72, sy - 17 + hh * 0.28);
      ctx.stroke();
    }
  }

  // Hanging red palace lantern with warm flickering halo along interior walls
  if ((tx + ty) % 5 === 2 && (facingSW || facingSE)) {
    const lx = facingSE && !facingSW ? sx + hw * 0.46 : sx - hw * 0.46;
    const ly = sy - 16 + hh * 0.54;
    const flicker = 0.78 + Math.sin(time * 0.0065 + tx * 2.1 + ty * 1.7) * 0.2;

    // Warm radial lantern light pool
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly + 4, 28);
    glow.addColorStop(0, `rgba(255, 206, 112, ${0.46 * flicker})`);
    glow.addColorStop(0.5, `rgba(242, 134, 48, ${0.18 * flicker})`);
    glow.addColorStop(1, 'rgba(242, 134, 48, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly + 4, 28, 0, Math.PI * 2);
    ctx.fill();

    // Hanging bracket & red silk globe
    ctx.strokeStyle = '#3a2416';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 8);
    ctx.lineTo(lx, ly - 4);
    ctx.stroke();
    ctx.fillStyle = '#c82e24';
    ctx.beginPath();
    ctx.ellipse(lx, ly, 4.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 232, 156, ${0.75 * flicker})`;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 2, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Gold caps & hanging tassel
    ctx.fillStyle = '#e3b55a';
    ctx.fillRect(lx - 2.4, ly - 5.5, 4.8, 1.3);
    ctx.fillRect(lx - 2.4, ly + 4.2, 4.8, 1.3);
    ctx.strokeStyle = '#d49a3a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(lx, ly + 5.5);
    ctx.lineTo(lx, ly + 9.2);
    ctx.stroke();
  }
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
  const driftX = (time * (deep ? 0.005 : 0.009)) % 192;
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

function coastEdgePoints(
  side: CoastSide,
  sx: number,
  sy: number
): [number, number, number, number] {
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  if (side === 'n') return [sx, sy - hh, sx + hw, sy];
  if (side === 'e') return [sx + hw, sy, sx, sy + hh];
  if (side === 's') return [sx - hw, sy, sx, sy + hh];
  return [sx, sy - hh, sx - hw, sy];
}

function coastCornerPoint(corner: CoastCorner, sx: number, sy: number): [number, number] {
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  if (corner === 'top') return [sx, sy - hh];
  if (corner === 'right') return [sx + hw, sy];
  if (corner === 'bottom') return [sx, sy + hh];
  return [sx - hw, sy];
}

const BEACH_SAND = 'rgba(212, 188, 132, 0.97)';

/** Inland sand point shared by every tile that meets this diamond corner. */
function shoreInnerPoint(
  corner: CoastCorner,
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  neighbors?: TileNeighbors
): [number, number] {
  const [cx, cy] = coastCornerPoint(corner, sx, sy);
  const land = cornerLandOffsets(neighbors, corner);
  let lx = 0;
  let ly = 0;
  for (const [dx, dy] of land) {
    lx += sx + (dx - dy) * (TILE_W / 2);
    ly += sy + (dx + dy) * (TILE_H / 2);
  }
  const count = land.length || 1;
  const txc = lx / count;
  const tyc = ly / count;
  const vx = txc - cx;
  const vy = tyc - cy;
  const len = Math.hypot(vx, vy) || 1;
  // Keep the shared width even when the land centroid sits close to the corner.
  const width = shoreWidthAtCorner(tx, ty, corner);
  return [cx + (vx / len) * width, cy + (vy / len) * width];
}

const CORNER_WALK: CoastCorner[] = ['top', 'right', 'bottom', 'left'];

function coastSideMidpoint(side: CoastSide, sx: number, sy: number): [number, number] {
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  if (side === 'n') return [sx + hw * 0.5, sy - hh * 0.5];
  if (side === 'e') return [sx + hw * 0.5, sy + hh * 0.5];
  if (side === 's') return [sx - hw * 0.5, sy + hh * 0.5];
  return [sx - hw * 0.5, sy - hh * 0.5];
}

function coastTipVertex(corner: CoastCorner, sx: number, sy: number): [number, number] {
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  if (corner === 'top') return [sx, sy - hh - 0.3];
  if (corner === 'right') return [sx + hw + 0.4, sy];
  if (corner === 'bottom') return [sx, sy + hh + 0.3];
  return [sx - hw - 0.4, sy];
}

function traceShore(ctx: CanvasRenderingContext2D, points: ShorePoint[], closed: boolean): void {
  if (points.length === 0) return;
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  if (closed) ctx.closePath();
}

function clipTileDiamonds(ctx: CanvasRenderingContext2D, tiles: { tx: number; ty: number }[]): void {
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  ctx.beginPath();
  for (const tile of tiles) {
    const sx = (tile.tx - tile.ty) * hw;
    const sy = (tile.tx + tile.ty) * hh;
    ctx.moveTo(sx, sy - hh);
    ctx.lineTo(sx + hw, sy);
    ctx.lineTo(sx, sy + hh);
    ctx.lineTo(sx - hw, sy);
    ctx.closePath();
  }
  ctx.clip();
}

function fillShoreStrip(
  ctx: CanvasRenderingContext2D,
  edge: ShorePoint[],
  other: ShorePoint[],
  closed: boolean
): void {
  ctx.beginPath();
  traceShore(ctx, edge, closed);
  if (closed) {
    traceShore(ctx, other, true);
  } else {
    for (let i = other.length - 1; i >= 0; i--) ctx.lineTo(other[i].x, other[i].y);
    ctx.closePath();
  }
  ctx.fill(closed ? 'evenodd' : 'nonzero');
}

/**
 * Paint grass and flower shores as one curve.
 * Diamond tips that stick past the curve become water, and coves fill with sand.
 */
export function paintGrassSeaShores(
  ctx: CanvasRenderingContext2D,
  lookup: ShoreLookup,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): void {
  const chains = collectGrassShoreChains(lookup, x0, y0, x1, y1);
  if (chains.length === 0) return;
  const waterPat = getTileTexturePattern(ctx, 'water');

  for (const chain of chains) {
    if (chain.points.length < 2) continue;
    const pins = grassShoreEndPins(lookup, chain);
    const sampled = resampleShoreChain(chain.points, chain.closed, 6);
    const relaxed = smoothShoreChain(sampled, chain.closed, 11, pins);
    const smoothed = easeShoreEnds(sampled, relaxed, chain.closed, 3, pins);
    const inland = inlandShorePoints(chain, smoothed, lookup);
    const dust = driftedShorePoints(chain, smoothed, inland, 7);
    const haze = driftedShorePoints(chain, smoothed, inland, 15);
    const wet = offsetShorePoints(chain, smoothed, 7);
    const shallow = offsetShorePoints(chain, smoothed, -9);
    const seaward = offsetShorePoints(chain, smoothed, -22);
    const sandTiles = shoreSandTiles(lookup, chain);
    const grassTiles = sandTiles.filter((tile) => isGrassBeachTile(lookup.tileAt(tile.tx, tile.ty)));

    ctx.save();
    clipTileDiamonds(ctx, chain.tiles);
    ctx.fillStyle = waterPat ?? '#30779e';
    fillShoreStrip(ctx, smoothed, seaward, chain.closed);
    ctx.fillStyle = 'rgba(86, 142, 168, 0.22)';
    fillShoreStrip(ctx, smoothed, shallow, chain.closed);
    ctx.restore();

    ctx.save();
    clipTileDiamonds(ctx, sandTiles);
    ctx.beginPath();
    traceShore(ctx, smoothed, chain.closed);
    for (let i = inland.length - 1; i >= 0; i--) ctx.lineTo(inland[i].x, inland[i].y);
    ctx.closePath();
    ctx.fillStyle = BEACH_SAND;
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.beginPath();
    traceShore(ctx, wet, chain.closed);
    for (let i = smoothed.length - 1; i >= 0; i--) ctx.lineTo(smoothed[i].x, smoothed[i].y);
    if (!chain.closed) ctx.closePath();
    ctx.fillStyle = 'rgba(156, 128, 82, 0.32)';
    ctx.fill(chain.closed ? 'evenodd' : 'nonzero');
    ctx.restore();
    ctx.restore();

    ctx.save();
    clipTileDiamonds(ctx, grassTiles);
    ctx.fillStyle = 'rgba(212, 188, 132, 0.38)';
    fillShoreStrip(ctx, inland, dust, chain.closed);
    ctx.fillStyle = 'rgba(196, 176, 112, 0.18)';
    fillShoreStrip(ctx, dust, haze, chain.closed);
    ctx.restore();

    ctx.save();
    clipTileDiamonds(ctx, sandTiles);
    paintBeachGrain(ctx, smoothed, inland, chain.closed);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    traceShore(ctx, smoothed, chain.closed);
    ctx.strokeStyle = 'rgba(214, 228, 232, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}

/** Sparse sand flecks so the beach reads as ground rather than a flat fill. */
function paintBeachGrain(
  ctx: CanvasRenderingContext2D,
  shore: ShorePoint[],
  inland: ShorePoint[],
  closed: boolean
): void {
  if (shore.length < 2 || inland.length !== shore.length) return;
  const count = closed ? shore.length : shore.length - 1;
  for (let i = 0; i < count; i += 2) {
    const a = shore[i];
    const b = inland[i];
    const n = hash2D(Math.round(a.x), Math.round(a.y), 2411);
    if (n < 0.38) continue;
    const t = 0.28 + n * 0.5;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    ctx.fillStyle = n > 0.72 ? 'rgba(168, 140, 88, 0.28)' : 'rgba(232, 214, 164, 0.26)';
    ctx.beginPath();
    ctx.ellipse(x, y, 1.3 + n, 0.7 + n * 0.4, n * 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

const SIDE_FROM: Record<CoastCorner, CoastSide> = {
  top: 'n',
  right: 'e',
  bottom: 's',
  left: 'w',
};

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
  neighbors?: TileNeighbors,
  useOverworldFallback = true,
  openSea = false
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
    if (!isShoreLandTile(t1) || !isShoreLandTile(t2)) continue;

    let biome: 'grass' | 'snow' | 'desert' = 'grass';
    if (t1 === TILES.SNOW || t2 === TILES.SNOW) biome = 'snow';
    else if (t1 === TILES.DESERT || t2 === TILES.DESERT) biome = 'desert';
    else biome = inferSurroundingBiome(tx, ty, neighbors, useOverworldFallback);

    const ctrlX = sx + (vx - sx) * 0.48;
    const ctrlY = sy + (vy - sy) * 0.48;
    const sandCove = openSea && isGrassBeachTile(t1) && isGrassBeachTile(t2);
    if (sandCove) continue;
    const pat = getTileTexturePattern(ctx, biome);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(m1x, m1y);
    ctx.lineTo(vx, vy);
    ctx.lineTo(m2x, m2y);
    ctx.quadraticCurveTo(ctrlX, ctrlY, m1x, m1y);
    ctx.closePath();
    if (sandCove) {
      ctx.fillStyle = BEACH_SAND;
      ctx.fill();
    } else {
      ctx.fillStyle = pat || (biome === 'snow' ? '#d6e3ed' : biome === 'desert' ? '#c89e5d' : '#557b40');
      ctx.fill();
    }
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

export function isNarrowRiverChannel(neighbors?: TileNeighbors): boolean {
  if (!neighbors) return false;
  if (
    neighbors.n === undefined ||
    neighbors.s === undefined ||
    neighbors.e === undefined ||
    neighbors.w === undefined
  ) {
    return false;
  }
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
  neighbors?: TileNeighbors,
  useOverworldFallback = true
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
      const b = getTileGroundBiome(tile, ntx, nty, useOverworldFallback);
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
  if (useOverworldFallback) {
    if (ty < 22) return 'snow';
    if (tx < 21 && ty <= 48) return 'desert';
  }
  return 'grass';
}

function drawOrganicRiverWater(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  time: number,
  neighbors?: TileNeighbors,
  useOverworldFallback = true
): void {
  const wave = Math.sin(time * 0.0024 + tx * 0.72 + ty * 0.54) * 0.5 + 0.5;

  // Infer surrounding land biome by weighted 8-neighbor vote so riverbanks match neighbors seamlessly
  const baseBiome = inferSurroundingBiome(tx, ty, neighbors, useOverworldFallback);

  fillGroundDiamond(
    ctx,
    sx,
    sy,
    baseBiome,
    baseBiome === 'snow' ? '#d6e3ed' : baseBiome === 'desert' ? '#c89e5d' : '#557b40'
  );
  drawBiomeTransitions(ctx, baseBiome, sx, sy, tx, ty, neighbors, useOverworldFallback);

  const dirs: [number, number][] = [];
  if (isWaterConnected(neighbors?.n)) dirs.push([16, -16]);
  if (isWaterConnected(neighbors?.s)) dirs.push([-16, 16]);
  if (isWaterConnected(neighbors?.e)) dirs.push([16, 16]);
  if (isWaterConnected(neighbors?.w)) dirs.push([-16, -16]);

  // Trigger estuary flaring strictly where this narrow river meets a verified wide lake/sea tile
  type FlaredMouth = {
    c1: [number, number];
    c2: [number, number];
    nx: number;
    ny: number;
  };
  const flaredMouths: FlaredMouth[] = [];
  if (neighbors?.wideWaterN) {
    flaredMouths.push({ c1: [0, -32], c2: [32, 0], nx: 0.7071, ny: -0.7071 });
  }
  if (neighbors?.wideWaterE) {
    flaredMouths.push({ c1: [32, 0], c2: [0, 32], nx: 0.7071, ny: 0.7071 });
  }
  if (neighbors?.wideWaterS) {
    flaredMouths.push({ c1: [0, 32], c2: [-32, 0], nx: -0.7071, ny: 0.7071 });
  }
  if (neighbors?.wideWaterW) {
    flaredMouths.push({ c1: [-32, 0], c2: [0, -32], nx: -0.7071, ny: -0.7071 });
  }

  const fillFlaredMouths = (expand: number, ox = 0, oy = 0): void => {
    if (flaredMouths.length === 0) return;
    const innerHalf = 13.25 + expand;
    for (const m of flaredMouths) {
      const [c1x, c1y] = m.c1;
      const [c2x, c2y] = m.c2;
      const txDir = (c2x - c1x) / 45.2548;
      const tyDir = (c2y - c1y) / 45.2548;
      const a1x = ox - txDir * innerHalf;
      const a1y = oy - tyDir * innerHalf;
      const a2x = ox + txDir * innerHalf;
      const a2y = oy + tyDir * innerHalf;
      const p1x = c1x - txDir * expand + m.nx * 2 + ox;
      const p1y = c1y - tyDir * expand + m.ny * 2 + oy;
      const p2x = c2x + txDir * expand + m.nx * 2 + ox;
      const p2y = c2y + tyDir * expand + m.ny * 2 + oy;
      const ctrl1x = ox + m.nx * 10 - txDir * (innerHalf + (22.6274 - innerHalf) * 0.4);
      const ctrl1y = oy + m.ny * 10 - tyDir * (innerHalf + (22.6274 - innerHalf) * 0.4);
      const ctrl2x = ox + m.nx * 10 + txDir * (innerHalf + (22.6274 - innerHalf) * 0.4);
      const ctrl2y = oy + m.ny * 10 + tyDir * (innerHalf + (22.6274 - innerHalf) * 0.4);
      ctx.beginPath();
      ctx.moveTo(a1x, a1y);
      ctx.quadraticCurveTo(ctrl1x, ctrl1y, p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.quadraticCurveTo(ctrl2x, ctrl2y, a2x, a2y);
      ctx.closePath();
      ctx.fill();
    }
  };

  const strokeChannel = (ox = 0, oy = 0): void => {
    ctx.beginPath();
    if (dirs.length === 0) {
      ctx.arc(ox, oy, 4, 0, Math.PI * 2);
    } else if (dirs.length === 2) {
      const [p1, p2] = dirs;
      const ext = 1.15;
      const isStraight = p1[0] === -p2[0] && p1[1] === -p2[1];
      ctx.moveTo(p1[0] * ext + ox, p1[1] * ext + oy);
      if (isStraight) {
        ctx.lineTo(p2[0] * ext + ox, p2[1] * ext + oy);
      } else {
        ctx.quadraticCurveTo(ox, oy, p2[0] * ext + ox, p2[1] * ext + oy);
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
  const vergeColor = baseBiome === 'snow' ? 'rgba(176, 198, 212, 0.62)' : 'rgba(166, 156, 118, 0.62)';
  ctx.strokeStyle = vergeColor;
  ctx.fillStyle = vergeColor;
  ctx.lineWidth = 35;
  strokeChannel();
  fillFlaredMouths(4.5);

  // Animated gentle shoreline foam
  const foamColor = `rgba(226, 246, 255, ${0.34 + wave * 0.22})`;
  ctx.strokeStyle = foamColor;
  ctx.fillStyle = foamColor;
  ctx.lineWidth = 30;
  strokeChannel();
  fillFlaredMouths(2.0);

  // Main flowing water body with scrolling water texture
  const waterPat = getTileTexturePattern(ctx, 'water');
  if (waterPat) {
    const driftX = (time * 0.009) % 192;
    const driftY = Math.sin(time * 0.0009) * 3;
    ctx.save();
    ctx.translate(driftX, driftY * 2);
    ctx.strokeStyle = waterPat;
    ctx.fillStyle = waterPat;
    ctx.lineWidth = 26.5;
    strokeChannel(-driftX, -driftY * 2);
    fillFlaredMouths(0, -driftX, -driftY * 2);
    ctx.restore();
  } else {
    ctx.strokeStyle = '#30779e';
    ctx.fillStyle = '#30779e';
    ctx.lineWidth = 26.5;
    strokeChannel();
    fillFlaredMouths(0);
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

function getTileGroundBiome(
  tile: TileId | undefined,
  tx: number,
  ty: number,
  useOverworldFallback = true
): GroundBiome {
  if (tile === undefined) return 'none';
  switch (tile) {
    case TILES.GRASS:
    case TILES.FLOWER:
    case TILES.BAMBOO:
    case TILES.PEACH_TREE:
      return 'grass';
    case TILES.SNOW:
      return 'snow';
    case TILES.DESERT:
      return 'desert';
    case TILES.FOREST:
      return useOverworldFallback ? (ty < 22 ? 'snow' : 'grass') : 'none';
    case TILES.MOUNTAIN:
      if (!useOverworldFallback) return 'none';
      if (ty < 23) return 'snow';
      if (tx < 23 && ty <= 50) return 'desert';
      return 'grass';
    default:
      return 'none';
  }
}

function isRoadSurface(tile: TileId | undefined): boolean {
  return tile === TILES.ROAD || tile === TILES.BRIDGE || tile === TILES.DOCK;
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
  neighbors?: TileNeighbors,
  useOverworldFallback = true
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
    const nbBiome = getTileGroundBiome(nbTile, ntx, nty, useOverworldFallback);
    if (nbBiome === 'none' || nbBiome === selfBiome) continue;

    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5;
    const reach = nbBiome === 'snow' ? 0.82 : nbBiome === 'desert' ? 0.78 : 0.58;
    const gx = mx + (sx - mx) * reach;
    const gy = my + (sy - my) * reach;

    const rgb = BIOME_BLEND_RGB[nbBiome];
    const peakAlpha = nbBiome === 'snow' ? 0.74 : nbBiome === 'desert' ? 0.68 : 0.44;
    const grad = ctx.createLinearGradient(mx, my, gx, gy);
    grad.addColorStop(0, `rgba(${rgb}, ${peakAlpha})`);
    grad.addColorStop(0.35, `rgba(${rgb}, ${peakAlpha * 0.64})`);
    grad.addColorStop(0.72, `rgba(${rgb}, ${peakAlpha * 0.22})`);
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
    const dBiome = getTileGroundBiome(dTile, dtx, dty, useOverworldFallback);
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

  const hasN = isRoadSurface(neighbors?.n);
  const hasS = isRoadSurface(neighbors?.s);
  const hasE = isRoadSurface(neighbors?.e);
  const hasW = isRoadSurface(neighbors?.w);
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
    fillGroundDiamond(ctx, sx, sy, 'water', '#2a6b90', (time * 0.009) % 192, Math.sin(time * 0.0009) * 3);
  }

  // Determine bridge span axis: N-S (SW↔NE) vs E-W (NW↔SE), prioritizing road approaches then bridge continuity
  const approachWeight = (nb: TileId | undefined): number =>
    nb === TILES.ROAD || nb === TILES.LANDMARK || nb === TILES.DOCK
      ? 3
      : nb === TILES.BRIDGE
        ? 2
        : isLandTile(nb)
          ? 1
          : 0;
  const nsScore = approachWeight(neighbors?.n) + approachWeight(neighbors?.s);
  const ewScore = approachWeight(neighbors?.e) + approachWeight(neighbors?.w);
  const isNS = nsScore >= ewScore;

  // Detect longitudinal and lateral connections so multi-tile bridges join seamlessly
  const connA = isNS ? neighbors?.s === TILES.BRIDGE : neighbors?.w === TILES.BRIDGE;
  const connB = isNS ? neighbors?.n === TILES.BRIDGE : neighbors?.e === TILES.BRIDGE;
  const sideBackBridge = isNS ? neighbors?.w === TILES.BRIDGE : neighbors?.n === TILES.BRIDGE;
  const sideFrontBridge = isNS ? neighbors?.e === TILES.BRIDGE : neighbors?.s === TILES.BRIDGE;
  const isLongBridge = connA || connB || sideBackBridge || sideFrontBridge;

  // Span endpoints along the bridge axis, plus half-width vector perpendicular in iso space
  const extA = isLongBridge ? 16.6 : 18;
  const extB = isLongBridge ? 16.6 : 18;
  const ax = sx - extA;
  const ay = isNS ? sy + extA * 0.5 : sy - extA * 0.5;
  const bx = sx + extB;
  const by = isNS ? sy - extB * 0.5 : sy + extB * 0.5;
  const ux = isNS ? 10 : -10;
  const uy = 5;
  const sideBack = sideBackBridge ? -1.66 : -1;
  const sideFront = sideFrontBridge ? 1.66 : 1;

  // Long/multi-tile bridges stay flat over water with smooth ground-flush end ramps; single-tile bridges keep a classic arch
  const deckH = 4;
  const archH = (t: number): number => {
    if (!isLongBridge) return 3.5 + Math.sin(t * Math.PI) * 6.5;
    let h = deckH;
    if (!connA && t < 0.35) {
      const u = t / 0.35;
      h = 0.4 + (deckH - 0.4) * (u * (2 - u));
    } else if (!connB && t > 0.65) {
      const u = (1 - t) / 0.35;
      h = 0.4 + (deckH - 0.4) * (u * (2 - u));
    }
    return h;
  };
  const pt = (t: number, side: number, lift = 0): [number, number] => [
    ax + (bx - ax) * t + ux * side,
    ay + (by - ay) * t + uy * side - archH(t) - lift,
  ];

  // Subtle dark shadow on the water beneath the bridge
  ctx.fillStyle = 'rgba(10, 22, 34, 0.34)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 4, isLongBridge ? 22 : 21, isLongBridge ? 11 : 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gentle water foam at outdoor land-connected abutments (drawn inside over water, skipped on indoor floors)
  const endTileA = isNS ? neighbors?.s : neighbors?.w;
  const endTileB = isNS ? neighbors?.n : neighbors?.e;
  const drawFoamA = !connA && endTileA !== TILES.WOOD_FLOOR && endTileA !== TILES.STONE_FLOOR;
  const drawFoamB = !connB && endTileB !== TILES.WOOD_FLOOR && endTileB !== TILES.STONE_FLOOR;
  if (drawFoamA || drawFoamB) {
    ctx.strokeStyle = `rgba(224, 246, 255, ${0.28 + wave * 0.2})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (drawFoamA) {
      const fxA = ax + (bx - ax) * (isLongBridge ? 0.14 : 0) + ux * 0.2;
      const fyA = ay + (by - ay) * (isLongBridge ? 0.14 : 0) + uy * 0.2 + 2;
      ctx.ellipse(fxA, fyA, 7, 3, 0, 0, Math.PI * 2);
    }
    if (drawFoamB) {
      const fxB = ax + (bx - ax) * (isLongBridge ? 0.86 : 1) + ux * 0.2;
      const fyB = ay + (by - ay) * (isLongBridge ? 0.86 : 1) + uy * 0.2 + 2;
      ctx.moveTo(fxB + 7, fyB);
      ctx.ellipse(fxB, fyB, 7, 3, 0, 0, Math.PI * 2);
    }
    ctx.stroke();
  }

  // Railing helper (omits boundary posts where connected to avoid doubled posts)
  const drawRailing = (side: number, railColor: string, postColor: string): void => {
    const postTs = [0.08, 0.36, 0.64, 0.92].filter(
      (t) => !(connA && t === 0.08) && !(connB && t === 0.92)
    );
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

  if (!sideBackBridge) {
    drawRailing(-0.92, '#7d2f24', '#5c2018');
  }

  // Front side wall (only on exposed front edge)
  if (!sideFrontBridge) {
    const [f0x, f0y] = pt(0, 1);
    const [f1x, f1y] = pt(1, 1);
    if (isLongBridge) {
      // Wooden pilings / stone piers standing in the water only (never poking through land/floor ramps)
      const pilingTs = [...(connA ? [0.25] : []), 0.5, ...(connB ? [0.75] : [])];
      ctx.fillStyle = '#5c5348';
      for (const t of pilingTs) {
        const [px, py] = pt(t, 1);
        ctx.fillRect(px - 2.2, py + 3.5, 4.4, 6);
      }
      // Side beam following the flat span and tapering flush into ground ramps
      ctx.fillStyle = '#7c7468';
      ctx.beginPath();
      for (let i = 0; i <= 8; i++) {
        const [fx, fy] = pt(i / 8, 1);
        if (i === 0) ctx.moveTo(fx, fy);
        else ctx.lineTo(fx, fy);
      }
      for (let i = 8; i >= 0; i--) {
        const t = i / 8;
        const [fx, fy] = pt(t, 1);
        ctx.lineTo(fx, fy + Math.max(1, archH(t) + 0.8));
      }
      ctx.closePath();
      ctx.fill();
    } else {
      // Classic curved stone arch side wall for single-tile bridges
      ctx.fillStyle = '#7c7468';
      ctx.beginPath();
      ctx.moveTo(f0x, f0y);
      for (let i = 1; i <= 8; i++) {
        const [fx, fy] = pt(i / 8, 1);
        ctx.lineTo(fx, fy);
      }
      ctx.lineTo(f1x, f1y + 6);
      // Arch cutout underside
      const [archMidX, archMidY] = pt(0.5, 1);
      ctx.quadraticCurveTo(archMidX, archMidY + 3.5, f0x, f0y + 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(42, 36, 28, 0.45)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }

  // Cedar/stone deck surface (sampled across segments to follow both arches and end ramps smoothly)
  ctx.fillStyle = '#b98d5c';
  ctx.beginPath();
  for (let i = 0; i <= 8; i++) {
    const [dx, dy] = pt(i / 8, sideBack);
    if (i === 0) ctx.moveTo(dx, dy);
    else ctx.lineTo(dx, dy);
  }
  for (let i = 8; i >= 0; i--) {
    const [dx, dy] = pt(i / 8, sideFront);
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

  // Cross-plank seams following the bridge deck
  const seamBack = sideBackBridge ? sideBack : sideBack * 0.95;
  const seamFront = sideFrontBridge ? sideFront : sideFront * 0.95;
  ctx.strokeStyle = 'rgba(64, 42, 22, 0.36)';
  ctx.lineWidth = 0.85;
  for (let i = 1; i <= 7; i++) {
    const t = i / 8;
    const [p1x, p1y] = pt(t, seamBack);
    const [p2x, p2y] = pt(t, seamFront);
    ctx.beginPath();
    ctx.moveTo(p1x, p1y);
    ctx.lineTo(p2x, p2y);
    ctx.stroke();
  }

  // Front vermilion lacquer railing (only on exposed front edge)
  if (!sideFrontBridge) {
    drawRailing(0.92, '#a83a2c', '#7a251c');
  }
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
  const layer = options.layer || 'all';
  if (
    layer === 'props' &&
    tile !== TILES.FOREST &&
    tile !== TILES.BAMBOO &&
    tile !== TILES.PEACH_TREE &&
    tile !== TILES.MOUNTAIN &&
    tile !== TILES.DOCK &&
    tile !== TILES.LANDMARK
  ) {
    return;
  }

  const n = hash2D(tx, ty, 777);
  const n2 = hash2D(tx, ty, 1319);
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;

  switch (tile) {
    case TILES.WATER:
    case TILES.DEEP_WATER: {
      const deep = tile === TILES.DEEP_WATER;
      const isIndoor = Boolean(options.isIndoor);
      const wave = isIndoor ? 0 : Math.sin(time * 0.0024 + tx * 0.72 + ty * 0.54) * 0.5 + 0.5;
      const wave2 = isIndoor ? 0 : Math.cos(time * 0.0018 + tx * 0.45 - ty * 0.65) * 0.5 + 0.5;

      if (!deep && isNarrowRiverChannel(options.neighbors)) {
        drawOrganicRiverWater(ctx, sx, sy, tx, ty, isIndoor ? 0 : time, options.neighbors, !isIndoor);
      } else {
        const driftX = isIndoor ? 0 : (time * (deep ? 0.005 : 0.009)) % 192;
        const driftY = isIndoor ? 0 : Math.sin(time * 0.0009) * 3;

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
              (isPureWater(nb.w) && isPureWater(nb.nw)) || isShoreLandTile(nb.w),
              (isPureWater(nb.e) && isPureWater(nb.ne)) || isShoreLandTile(nb.e),
            ],
            [
              nb.w,
              sx,
              sy - hh + 1,
              sx - hw + 1,
              sy - 0.5,
              (isPureWater(nb.n) && isPureWater(nb.nw)) || isShoreLandTile(nb.n),
              (isPureWater(nb.s) && isPureWater(nb.sw)) || isShoreLandTile(nb.s),
            ],
            [
              nb.e,
              sx + hw - 1,
              sy + 0.5,
              sx,
              sy + hh - 1,
              (isPureWater(nb.n) && isPureWater(nb.ne)) || isShoreLandTile(nb.n),
              (isPureWater(nb.s) && isPureWater(nb.se)) || isShoreLandTile(nb.s),
            ],
            [
              nb.s,
              sx - hw + 1,
              sy + 0.5,
              sx,
              sy + hh - 1,
              (isPureWater(nb.w) && isPureWater(nb.sw)) || isShoreLandTile(nb.w),
              (isPureWater(nb.e) && isPureWater(nb.se)) || isShoreLandTile(nb.e),
            ],
          ];
          for (const [nbTile, x1, y1, x2, y2, trimStart, trimEnd] of edges) {
            if (isShoreLandTile(nbTile)) {
              const isIndoorCurb =
                Boolean(options.isIndoor) &&
                (nbTile === TILES.WOOD_FLOOR || nbTile === TILES.STONE_FLOOR);
              if (isIndoorCurb) {
                // Clean architectural pond coping instead of beach surf indoors
                ctx.strokeStyle = 'rgba(18, 24, 30, 0.45)';
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.stroke();
                ctx.strokeStyle = 'rgba(138, 128, 112, 0.72)';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.stroke();
                continue;
              }
              const sx1 = trimStart ? (x1 + x2) * 0.5 : x1;
              const sy1 = trimStart ? (y1 + y2) * 0.5 : y1;
              const sx2 = trimEnd ? (x1 + x2) * 0.5 : x2;
              const sy2 = trimEnd ? (y1 + y2) * 0.5 : y2;
              const grassSeaShore = Boolean(options.neighbors?.openSea) && isGrassBeachTile(nbTile);
              if (!grassSeaShore && (sx1 !== sx2 || sy1 !== sy2)) {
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
          drawWaterCoveRounding(ctx, sx, sy, tx, ty, wave, nb, !options.isIndoor, Boolean(nb?.openSea));
        }
      }

      // Skip animated ripples and sunlight glint indoors so pond/canal water stays serene (e.g. Yanziwu)
      if (!isIndoor) {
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
      }
      break;
    }

    case TILES.GRASS: {
      fillGroundDiamond(ctx, sx, sy, 'grass', n > 0.5 ? '#587e42' : '#50753c');
      drawBiomeTransitions(ctx, 'grass', sx, sy, tx, ty, options.neighbors, !options.isIndoor);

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
      drawBiomeTransitions(ctx, 'grass', sx, sy, tx, ty, options.neighbors, !options.isIndoor);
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
      if (options.isIndoor) {
        drawIndoorWelcomeRug(ctx, sx, sy, options.neighbors);
      } else {
        drawConnectedRoad(ctx, sx, sy, tx, ty, time, n, n2, options.neighbors);
      }
      break;
    }

    case TILES.FOREST: {
      const nb = options.neighbors;
      const isNorthern = inferSurroundingBiome(tx, ty, nb, !options.isIndoor) === 'snow';
      if (layer !== 'props') {
        fillGroundDiamond(ctx, sx, sy, isNorthern ? 'snow' : 'grass', isNorthern ? '#cedbe5' : '#4a6d37');
        drawBiomeTransitions(ctx, isNorthern ? 'snow' : 'grass', sx, sy, tx, ty, nb, !options.isIndoor);
        drawLandCoastRounding(ctx, sx, sy, tx, ty, time, nb);
      }
      if (layer === 'ground') break;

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
      if (layer !== 'props') {
        fillGroundDiamond(ctx, sx, sy, 'grass', n > 0.5 ? '#4a7041' : '#44683c');
        drawBiomeTransitions(ctx, 'grass', sx, sy, tx, ty, options.neighbors, !options.isIndoor);
        drawLandCoastRounding(ctx, sx, sy, tx, ty, time, options.neighbors);
      }
      if (layer === 'ground') break;

      // Leave ~28% of tiles as sunlit mossy glades so bamboo groves breathe naturally
      if (!options.alwaysDrawProp && n < 0.28) {
        ctx.fillStyle = 'rgba(28, 52, 24, 0.16)';
        ctx.beginPath();
        ctx.ellipse(sx + (n2 - 0.5) * 10, sy + (n - 0.14) * 8, 12, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      const bKey: TerrainSpriteKey = options.alwaysDrawProp || n >= 0.76 ? 'bamboo' : 'bamboo_sparse';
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

    case TILES.PEACH_TREE: {
      if (layer !== 'props') {
        fillGroundDiamond(ctx, sx, sy, 'grass', n > 0.5 ? '#587c42' : '#50723b');
        drawBiomeTransitions(ctx, 'grass', sx, sy, tx, ty, options.neighbors, !options.isIndoor);
        drawLandCoastRounding(ctx, sx, sy, tx, ty, time, options.neighbors);
      }
      if (layer === 'ground') break;
      const jitterX = (n2 - 0.5) * 6;
      const jitterY = (n - 0.5) * 3;
      const scale = 0.94 + n2 * 0.14;
      const flip = n2 > 0.5;
      if (!drawTerrainProp(ctx, 'tree_peach', sx + jitterX, sy + jitterY, scale, flip, 14, 6)) {
        ctx.fillStyle = '#e59fb0';
        ctx.beginPath();
        ctx.arc(sx, sy - 22, 13, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case TILES.SNOW: {
      fillGroundDiamond(ctx, sx, sy, 'snow', n > 0.5 ? '#e2ecf4' : '#d6e3ed');
      drawBiomeTransitions(ctx, 'snow', sx, sy, tx, ty, options.neighbors, !options.isIndoor);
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
      drawBiomeTransitions(ctx, 'desert', sx, sy, tx, ty, options.neighbors, !options.isIndoor);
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
      const mountainBiome = options.biomeOverride ?? inferMountainBiome(tx, ty, nb, !options.isIndoor);
      const isSnow = mountainBiome === 'snow';
      const isDesert = mountainBiome === 'desert';
      if (layer !== 'props') {
        fillGroundDiamond(
          ctx,
          sx,
          sy,
          mountainBiome,
          isSnow ? '#cddae4' : isDesert ? '#c99f5e' : '#557542'
        );
        drawBiomeTransitions(ctx, mountainBiome, sx, sy, tx, ty, nb, !options.isIndoor);
        drawLandCoastRounding(ctx, sx, sy, tx, ty, time, nb);
      }
      if (layer === 'ground') break;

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
      }
      break;
    }

    case TILES.BRIDGE: {
      drawOrientedBridge(ctx, sx, sy, tx, ty, time, options.neighbors);
      break;
    }

    case TILES.DOCK: {
      if (layer !== 'props') {
        fillGroundDiamond(ctx, sx, sy, 'water', '#29688d', ((time * 0.009) % 192), 0);
      }
      if (layer === 'ground') break;
      const nb = options.neighbors;
      const isDockWater = (t?: number) =>
        t === TILES.WATER || t === TILES.DEEP_WATER || t === TILES.PORTAL;
      const waterN = isDockWater(nb?.n);
      const waterS = isDockWater(nb?.s);
      const waterE = isDockWater(nb?.e);
      const waterW = isDockWater(nb?.w);
      const flipDock = (waterN || waterS) && !waterE && !waterW;
      if (!drawTerrainProp(ctx, 'dock', sx, sy, 1, flipDock, 22, 10)) {
        drawPrism(ctx, sx, sy, 6, '#a3774a', '#654526', '#7f5833', TILE_W - 2, TILE_H - 2);
      }
      break;
    }

    case TILES.WOOD_FLOOR: {
      fillGroundDiamond(ctx, sx, sy, 'wood_floor', n > 0.5 ? '#916640' : '#875e39');
      // Subtle warm polish variation & wall contact shadow
      if (n > 0.68) {
        ctx.fillStyle = 'rgba(255, 226, 172, 0.025)';
        drawDiamond(ctx, sx, sy);
        ctx.fill();
      }
      drawIndoorWallAO(ctx, sx, sy, options.neighbors);
      break;
    }

    case TILES.STONE_FLOOR: {
      fillGroundDiamond(ctx, sx, sy, 'stone_floor', n > 0.5 ? '#8c867c' : '#807a70');
      drawLandCoastRounding(ctx, sx, sy, tx, ty, time, options.neighbors);
      drawStoneFloorEdgeTrim(ctx, sx, sy, options.neighbors);
      // Subtle weathered highlight & wall contact shadow
      if (n < 0.32) {
        ctx.fillStyle = 'rgba(20, 18, 16, 0.025)';
        drawDiamond(ctx, sx, sy);
        ctx.fill();
      }
      drawIndoorWallAO(ctx, sx, sy, options.neighbors);
      break;
    }

    case TILES.WALL: {
      // Carved stone plinth base
      drawPrism(ctx, sx, sy, 6, '#847c72', '#4c4740', '#635d54');
      // Main vermilion/lacquer wall body with timber baseboard trim
      drawPrism(ctx, sx, sy - 6, 22, '#7d2f24', '#552018', '#752c22');
      // Subtle warm gold-ochre waist molding along wall faces
      ctx.strokeStyle = 'rgba(224, 182, 102, 0.32)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx - hw, sy - 7);
      ctx.lineTo(sx, sy + hh - 7);
      ctx.lineTo(sx + hw, sy - 7);
      ctx.stroke();
      // Traditional ribbed grey-tile roof coping on top
      drawPrism(ctx, sx, sy - 28, 4.5, '#5b626b', '#363b42', '#474e57', TILE_W + 3, TILE_H + 1.5);
      // Clay roof-tile rib lines on top face
      ctx.strokeStyle = 'rgba(28, 32, 38, 0.32)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(sx - hw * 0.5, sy - 32.5 - hh * 0.5);
      ctx.lineTo(sx + hw * 0.5, sy - 32.5 + hh * 0.5);
      ctx.moveTo(sx - hw * 0.5, sy - 32.5 + hh * 0.5);
      ctx.lineTo(sx + hw * 0.5, sy - 32.5 - hh * 0.5);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(244, 210, 122, 0.28)';
      ctx.lineWidth = 0.85;
      drawDiamond(ctx, sx, sy - 32.5, TILE_W + 3, TILE_H + 1.5);
      ctx.stroke();
      // Interior lattice windows & hanging red lanterns
      drawWallLatticeAndLantern(ctx, sx, sy, tx, ty, time, options.neighbors);
      break;
    }

    case TILES.PILLAR: {
      const floorKey = inferIndoorFloor(options.neighbors);
      fillGroundDiamond(ctx, sx, sy, floorKey, floorKey === 'wood_floor' ? '#875e39' : '#807a70');
      drawIndoorWallAO(ctx, sx, sy, options.neighbors);
      // Soft directional floor shadow
      ctx.fillStyle = 'rgba(10, 6, 4, 0.32)';
      ctx.beginPath();
      ctx.ellipse(sx + 4, sy + 2.5, 15, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Carved white-marble lotus plinth
      drawPrism(ctx, sx, sy, 4.5, '#aba498', '#686259', '#827b71', 28, 14);
      // Cylindrical vermilion lacquered column with round shading gradient
      const colGrad = ctx.createLinearGradient(sx - 9, sy, sx + 9, sy);
      colGrad.addColorStop(0, '#5e1711');
      colGrad.addColorStop(0.32, '#b83226');
      colGrad.addColorStop(0.55, '#d64c3a');
      colGrad.addColorStop(0.85, '#8c2219');
      colGrad.addColorStop(1, '#581510');
      ctx.fillStyle = colGrad;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 4, 9, 4.5, 0, 0, Math.PI);
      ctx.lineTo(sx - 9, sy - 32);
      ctx.ellipse(sx, sy - 32, 9, 4.5, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      // Carved wooden capital & gilded collar bands
      drawPrism(ctx, sx, sy - 31, 3.5, '#e3b55a', '#7c3f1c', '#a85a2a', 24, 12);
      ctx.strokeStyle = '#f4d27a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 25, 9.2, 4.4, 0, 0.15, Math.PI - 0.15);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(244, 210, 122, 0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 7, 9.2, 4.4, 0, 0.15, Math.PI - 0.15);
      ctx.stroke();
      break;
    }

    case TILES.BED: {
      fillGroundDiamond(ctx, sx, sy, 'wood_floor', '#875e39');
      drawIndoorWallAO(ctx, sx, sy, options.neighbors);
      // Soft under-bed shadow
      ctx.fillStyle = 'rgba(10, 6, 4, 0.34)';
      drawDiamond(ctx, sx + 2, sy + 2.5, 50, 25);
      ctx.fill();
      // Carved rosewood bed frame
      drawPrism(ctx, sx, sy, 6.5, '#6e4526', '#462a14', '#5c381c', 48, 24);
      // Carved wooden headboard backrest on NW side
      drawPrism(ctx, sx - 10, sy - 6, 11, '#7a4d2b', '#4a2c16', '#5e391e', 24, 12);
      // Plush crimson brocade silk quilt
      drawPrism(ctx, sx + 1, sy - 5.5, 5, '#be3f35', '#76211b', '#9a2f27', 42, 21);
      // Folded cream-silk quilt lapel & gold cloud trim
      ctx.strokeStyle = 'rgba(248, 224, 160, 0.65)';
      ctx.lineWidth = 1.1;
      drawDiamond(ctx, sx + 1, sy - 10.5, 36, 18);
      ctx.stroke();
      // Embroidered silk bolster pillow
      drawPrism(ctx, sx - 7, sy - 10.5, 4, '#f6ead0', '#cbb997', '#e4d4b4', 17, 8.5);
      break;
    }

    case TILES.ALTAR: {
      const floorKey = inferIndoorFloor(options.neighbors);
      fillGroundDiamond(ctx, sx, sy, floorKey, floorKey === 'wood_floor' ? '#875e39' : '#807a70');
      drawIndoorWallAO(ctx, sx, sy, options.neighbors);
      // Soft floor shadow
      ctx.fillStyle = 'rgba(10, 6, 4, 0.34)';
      drawDiamond(ctx, sx + 2, sy + 2.5, 44, 22);
      ctx.fill();
      // Carved vermilion offering table
      drawPrism(ctx, sx, sy, 14, '#e3b659', '#75231b', '#9e3127', 42, 21);
      // Gold-embroidered front altar cloth runner
      ctx.strokeStyle = 'rgba(246, 212, 124, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sx - 14, sy - 2);
      ctx.lineTo(sx, sy + 5);
      ctx.lineTo(sx + 14, sy - 2);
      ctx.stroke();
      // Twin brass candlesticks flanking the censer
      const flicker = Math.sin(time * 0.008 + tx) * 1.1;
      for (const cxOff of [-12, 12]) {
        ctx.fillStyle = '#c99334';
        ctx.fillRect(sx + cxOff - 1.4, sy - 19, 2.8, 5);
        ctx.fillStyle = '#d63e30';
        ctx.fillRect(sx + cxOff - 1, sy - 23, 2, 4);
        ctx.fillStyle = '#fff0b0';
        ctx.beginPath();
        ctx.arc(sx + cxOff, sy - 24.5 + flicker * 0.3, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      // Bronze tripod incense censer
      drawPrism(ctx, sx, sy - 14, 5, '#c99334', '#7a5418', '#9c6d22', 14, 7);
      // Warm flickering flame + generous lantern aura
      const glow = ctx.createRadialGradient(sx, sy - 23, 2, sx, sy - 23, 30);
      glow.addColorStop(0, 'rgba(255, 232, 145, 0.85)');
      glow.addColorStop(0.5, 'rgba(240, 150, 55, 0.28)');
      glow.addColorStop(1, 'rgba(240, 150, 55, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy - 23, 30, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff1b8';
      ctx.beginPath();
      ctx.arc(sx, sy - 22 + flicker * 0.4, 3.4 + flicker * 0.25, 0, Math.PI * 2);
      ctx.fill();

      // Subtle rising incense wisp
      const smokeY = (time * 0.014) % 16;
      ctx.strokeStyle = `rgba(240, 234, 220, ${0.46 * (1 - smokeY / 16)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 25);
      ctx.quadraticCurveTo(sx + Math.sin(time * 0.004) * 4, sy - 31 - smokeY * 0.5, sx, sy - 38 - smokeY);
      ctx.stroke();
      break;
    }

    case TILES.PORTAL: {
      fillGroundDiamond(ctx, sx, sy, 'stone_floor', '#5f686e');
      // Carved dark-timber doorway threshold sill
      drawPrism(ctx, sx, sy, 2.5, '#7a5230', '#4a2f18', '#5e3d20', TILE_W - 8, TILE_H - 4);
      const pulse = 0.6 + Math.sin(time * 0.0045) * 0.28;
      // Warm welcoming daylight/courtyard light spilling inward
      const glow = ctx.createRadialGradient(sx, sy, 3, sx, sy, 30);
      glow.addColorStop(0, `rgba(255, 234, 162, ${pulse * 0.52})`);
      glow.addColorStop(0.55, `rgba(244, 206, 118, ${pulse * 0.22})`);
      glow.addColorStop(1, 'rgba(244, 210, 122, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 30, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(244, 210, 122, ${pulse})`;
      ctx.lineWidth = 2;
      drawDiamond(ctx, sx, sy - 2, TILE_W - 16, TILE_H - 8);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 240, 185, ${pulse * 0.8})`;
      ctx.lineWidth = 1;
      drawDiamond(ctx, sx, sy - 2, TILE_W - 28, TILE_H - 14);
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
        options.neighbors,
        layer,
        Boolean(options.isIndoor)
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

  if (flip) {
    ctx.save();
    ctx.translate(sx, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, -drawW / 2, sy + spec.baseOffsetY - drawH, drawW, drawH);
    ctx.restore();
  } else {
    ctx.drawImage(img, sx - drawW / 2, sy + spec.baseOffsetY - drawH, drawW, drawH);
  }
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
  neighbors?: TileNeighbors,
  layer: 'all' | 'ground' | 'props' = 'all',
  isIndoor = false
): void {
  const roof = loc?.roofColor || '#9e3226';

  if (layer !== 'props') {
    // Match the snow, desert, or meadow the landmark actually stands on.
    const groundKey = inferLandmarkGround(loc, tx, ty, neighbors, !isIndoor);
    const ground =
      groundKey === 'snow'
        ? '#cfdce6'
        : groundKey === 'desert'
          ? '#cca262'
          : groundKey === 'road'
            ? '#a9895e'
            : '#557b40';
    fillGroundDiamond(ctx, sx, sy, groundKey, ground);
    if (groundKey === 'grass' || groundKey === 'snow' || groundKey === 'desert') {
      drawBiomeTransitions(ctx, groundKey, sx, sy, tx, ty, neighbors, !isIndoor);
    }
  }
  if (layer === 'ground') return;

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
    ctx.drawImage(img, dx, dy, drawW, drawH);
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

/**
 * Draws an ink-and-gold isometric reticle for overworld/scene hover or walk destination.
 * Uses a soft 2:1 elliptical glow instead of a boxy tile diamond.
 */
export function drawWorldTargetMarker(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  time: number,
  kind: 'hover' | 'destination' = 'hover'
): void {
  ctx.save();
  if (kind === 'destination') {
    const glowRx = 22;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(1, 0.5);
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, glowRx);
    grad.addColorStop(0, 'rgba(246, 217, 131, 0.34)');
    grad.addColorStop(1, 'rgba(246, 217, 131, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, glowRx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Expanding fading ripple
    const phase = (time * 0.0014) % 1;
    const rippleRx = 10 + phase * 14;
    ctx.strokeStyle = `rgba(246, 217, 131, ${(1 - phase) * 0.72})`;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(sx, sy, rippleRx, rippleRx * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp inner isometric ring & center dot
    ctx.strokeStyle = '#f6d983';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 13, 6.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#fff0b8';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 2.5, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle floating golden diamond crest
    const bobY = sy - 10 + Math.sin(time * 0.006) * 2.5;
    ctx.fillStyle = 'rgba(246, 217, 131, 0.88)';
    ctx.strokeStyle = 'rgba(66, 42, 16, 0.7)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(sx, bobY - 4.5);
    ctx.lineTo(sx + 3.5, bobY);
    ctx.lineTo(sx, bobY + 4.5);
    ctx.lineTo(sx - 3.5, bobY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    const glowRx = 18;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(1, 0.5);
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, glowRx);
    grad.addColorStop(0, 'rgba(244, 210, 122, 0.18)');
    grad.addColorStop(1, 'rgba(244, 210, 122, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, glowRx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const alpha = 0.42 + Math.sin(time * 0.005) * 0.16;
    ctx.strokeStyle = `rgba(244, 210, 122, ${alpha})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 15, 7.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Delicate N/S/E/W compass ticks
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 9.5);
    ctx.lineTo(sx, sy - 6.2);
    ctx.moveTo(sx, sy + 6.2);
    ctx.lineTo(sx, sy + 9.5);
    ctx.moveTo(sx - 18.2, sy);
    ctx.lineTo(sx - 13, sy);
    ctx.moveTo(sx + 13, sy);
    ctx.lineTo(sx + 18.2, sy);
    ctx.stroke();
  }
  ctx.restore();
}
