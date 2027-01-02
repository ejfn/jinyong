import type { TileId } from '../types.ts';
import { TILE_H, TILE_W, TILES } from '../core/constants.ts';
import { hash2D } from '../core/rng.ts';

export type CoastSide = 'n' | 'e' | 's' | 'w';
export type CoastCorner = 'top' | 'right' | 'bottom' | 'left';

export type CoastNeighbors = {
  n?: TileId;
  e?: TileId;
  s?: TileId;
  w?: TileId;
  ne?: TileId;
  nw?: TileId;
  se?: TileId;
  sw?: TileId;
  seaN?: boolean;
  seaE?: boolean;
  seaS?: boolean;
  seaW?: boolean;
};

const SEA_SIDES: { side: CoastSide; tile: keyof CoastNeighbors; sea: keyof CoastNeighbors }[] = [
  { side: 'n', tile: 'n', sea: 'seaN' },
  { side: 'e', tile: 'e', sea: 'seaE' },
  { side: 's', tile: 's', sea: 'seaS' },
  { side: 'w', tile: 'w', sea: 'seaW' },
];

export const EDGE_CORNERS: Record<CoastSide, [CoastCorner, CoastCorner]> = {
  n: ['top', 'right'],
  e: ['right', 'bottom'],
  s: ['left', 'bottom'],
  w: ['top', 'left'],
};

export function isOpenSeaSide(tile: TileId | undefined, sea: boolean | undefined): boolean {
  return Boolean(sea) && (tile === TILES.WATER || tile === TILES.DEEP_WATER);
}

/** Open-sea edges for a flat grass shore. River banks and dock faces stay bare. */
export function grassBeachSides(neighbors: CoastNeighbors | undefined): CoastSide[] {
  if (!neighbors) return [];
  const sides: CoastSide[] = [];
  for (const entry of SEA_SIDES) {
    const tile = neighbors[entry.tile];
    const sea = neighbors[entry.sea];
    if (isOpenSeaSide(typeof tile === 'number' ? tile : undefined, sea === true)) sides.push(entry.side);
  }
  return sides;
}

/** Shared diamond-corner id so neighboring shore tiles agree on the seam. */
export function coastCornerCoord(tx: number, ty: number, corner: CoastCorner): [number, number] {
  if (corner === 'top') return [tx - ty, tx + ty - 1];
  if (corner === 'right') return [tx - ty + 1, tx + ty];
  if (corner === 'bottom') return [tx - ty, tx + ty + 1];
  return [tx - ty - 1, tx + ty];
}

export function shoreWidthAtCorner(tx: number, ty: number, corner: CoastCorner): number {
  const [cx, cy] = coastCornerCoord(tx, ty, corner);
  return 8.6 + hash2D(cx, cy, 1901) * 1.8;
}

/** The four tiles that meet at a diamond corner, including the tile being drawn. */
export function cornerTileOffsets(corner: CoastCorner): readonly (readonly [number, number])[] {
  if (corner === 'top') return [[0, 0], [-1, 0], [0, -1], [-1, -1]];
  if (corner === 'right') return [[0, 0], [0, -1], [1, 0], [1, -1]];
  if (corner === 'bottom') return [[0, 0], [1, 0], [0, 1], [1, 1]];
  return [[0, 0], [-1, 0], [0, 1], [-1, 1]];
}

export function coastNeighborAt(
  neighbors: CoastNeighbors | undefined,
  dx: number,
  dy: number
): TileId | undefined {
  if (!neighbors) return undefined;
  if (dx === 0 && dy === -1) return neighbors.n;
  if (dx === 0 && dy === 1) return neighbors.s;
  if (dx === 1 && dy === 0) return neighbors.e;
  if (dx === -1 && dy === 0) return neighbors.w;
  if (dx === 1 && dy === -1) return neighbors.ne;
  if (dx === -1 && dy === -1) return neighbors.nw;
  if (dx === 1 && dy === 1) return neighbors.se;
  if (dx === -1 && dy === 1) return neighbors.sw;
  return undefined;
}

function isCoastLand(tile: TileId | undefined): boolean {
  return tile !== undefined && tile !== TILES.WATER && tile !== TILES.DEEP_WATER;
}

/** Land offsets around a corner. The drawn tile is always land. */
export function cornerLandOffsets(
  neighbors: CoastNeighbors | undefined,
  corner: CoastCorner
): [number, number][] {
  const land: [number, number][] = [];
  for (const [dx, dy] of cornerTileOffsets(corner)) {
    if (dx === 0 && dy === 0) {
      land.push([0, 0]);
      continue;
    }
    if (isCoastLand(coastNeighborAt(neighbors, dx, dy))) land.push([dx, dy]);
  }
  return land;
}

export function isGrassBeachTile(tile: TileId | undefined): boolean {
  return tile === TILES.GRASS || tile === TILES.FLOWER;
}

const CORNER_SIDES: Record<CoastCorner, readonly [CoastSide, CoastSide]> = {
  top: ['w', 'n'],
  right: ['n', 'e'],
  bottom: ['e', 's'],
  left: ['s', 'w'],
};

/** A shore corner where both touching edges face open sea. */
export function grassBeachTips(neighbors: CoastNeighbors | undefined): CoastCorner[] {
  const sides = new Set(grassBeachSides(neighbors));
  const tips: CoastCorner[] = [];
  for (const corner of ['top', 'right', 'bottom', 'left'] as const) {
    const [a, b] = CORNER_SIDES[corner];
    if (sides.has(a) && sides.has(b)) tips.push(corner);
  }
  return tips;
}

export type ShoreLookup = {
  tileAt(tx: number, ty: number): TileId | undefined;
  openSeaAt(tx: number, ty: number): boolean;
};

export type ShorePoint = { x: number; y: number };

export type GrassShoreChain = {
  points: ShorePoint[];
  closed: boolean;
  land: ShorePoint[];
  tiles: { tx: number; ty: number }[];
  sea: boolean[];
};

/** Diamond-corner key. Every tile that meets this corner reports the same key. */
export function shoreCornerKey(tx: number, ty: number, corner: CoastCorner): string {
  const [u, v] = coastCornerCoord(tx, ty, corner);
  return `${u},${v}`;
}

export function shoreCornerScreen(u: number, v: number): ShorePoint {
  return { x: u * (TILE_W / 2), y: v * (TILE_H / 2) };
}

function parseCornerKey(key: string): [number, number] {
  const comma = key.indexOf(',');
  return [Number(key.slice(0, comma)), Number(key.slice(comma + 1))];
}

function neighborsOf(lookup: ShoreLookup, tx: number, ty: number): CoastNeighbors {
  return {
    n: lookup.tileAt(tx, ty - 1),
    e: lookup.tileAt(tx + 1, ty),
    s: lookup.tileAt(tx, ty + 1),
    w: lookup.tileAt(tx - 1, ty),
    ne: lookup.tileAt(tx + 1, ty - 1),
    nw: lookup.tileAt(tx - 1, ty - 1),
    se: lookup.tileAt(tx + 1, ty + 1),
    sw: lookup.tileAt(tx - 1, ty + 1),
    seaN: lookup.openSeaAt(tx, ty - 1),
    seaE: lookup.openSeaAt(tx + 1, ty),
    seaS: lookup.openSeaAt(tx, ty + 1),
    seaW: lookup.openSeaAt(tx - 1, ty),
  };
}

type ShoreEdge = {
  a: string;
  b: string;
  landX: number;
  landY: number;
  tx: number;
  ty: number;
  sea: boolean;
};

function edgeId(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

/**
 * Trace open-sea grass shores into chains of shared diamond corners.
 * Bounds are inclusive and should include a halo so a smoothed curve matches across chunks.
 */
export function collectGrassShoreChains(
  lookup: ShoreLookup,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): GrassShoreChain[] {
  const edges: ShoreEdge[] = [];
  const adjacency = new Map<string, number[]>();

  const addEdge = (edge: ShoreEdge) => {
    const index = edges.length;
    edges.push(edge);
    const listA = adjacency.get(edge.a);
    if (listA) listA.push(index);
    else adjacency.set(edge.a, [index]);
    const listB = adjacency.get(edge.b);
    if (listB) listB.push(index);
    else adjacency.set(edge.b, [index]);
  };

  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (!isGrassBeachTile(lookup.tileAt(tx, ty))) continue;
      const neighbors = neighborsOf(lookup, tx, ty);
      const landX = (tx - ty) * (TILE_W / 2);
      const landY = (tx + ty) * (TILE_H / 2);
      for (const side of grassBeachSides(neighbors)) {
        const [c0, c1] = EDGE_CORNERS[side];
        addEdge({
          a: shoreCornerKey(tx, ty, c0),
          b: shoreCornerKey(tx, ty, c1),
          landX,
          landY,
          tx,
          ty,
          sea: true,
        });
      }
    }
  }

  const used = new Set<number>();
  const chains: GrassShoreChain[] = [];

  const otherEnd = (edge: ShoreEdge, key: string): string => (edge.a === key ? edge.b : edge.a);

  const walk = (startKey: string, firstEdge: number): void => {
    const keys = [startKey];
    const land: ShorePoint[] = [];
    const tiles: { tx: number; ty: number }[] = [];
    const sea: boolean[] = [];
    let key = startKey;
    let edgeIndex = firstEdge;
    let closed = false;
    while (edgeIndex !== undefined && !used.has(edgeIndex)) {
      used.add(edgeIndex);
      const edge = edges[edgeIndex];
      land.push({ x: edge.landX, y: edge.landY });
      tiles.push({ tx: edge.tx, ty: edge.ty });
      sea.push(edge.sea);
      const next = otherEnd(edge, key);
      keys.push(next);
      if (next === startKey) {
        closed = true;
        break;
      }
      key = next;
      const options = (adjacency.get(key) ?? []).filter((index) => !used.has(index));
      edgeIndex = options[0];
    }
    if (keys.length < 2) return;
    const points = keys.map((corner) => {
      const [u, v] = parseCornerKey(corner);
      return shoreCornerScreen(u, v);
    });
    if (closed) points.pop();
    chains.push({ points, closed, land, tiles, sea });
  };

  for (const [key, list] of adjacency) {
    if (list.length === 1 && !used.has(list[0])) walk(key, list[0]);
  }
  for (let index = 0; index < edges.length; index++) {
    if (!used.has(index)) walk(edges[index].a, index);
  }
  return chains;
}

function lerpPoint(a: ShorePoint, b: ShorePoint, t: number): ShorePoint {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/** Split long diamond edges so smoothing can curve between the tile corners. */
export function resampleShoreChain(points: ShorePoint[], closed: boolean, spacing = 7): ShorePoint[] {
  if (points.length < 2) return points;
  const src = closed ? points.concat([points[0]]) : points;
  const out: ShorePoint[] = [{ x: src[0].x, y: src[0].y }];
  let carry = 0;
  for (let i = 0; i < src.length - 1; i++) {
    const a = src[i];
    const b = src[i + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len < 0.001) continue;
    let dist = spacing - carry;
    while (dist < len - 0.001) {
      out.push(lerpPoint(a, b, dist / len));
      dist += spacing;
    }
    carry = len - (dist - spacing);
    if (carry >= spacing) carry = 0;
  }
  if (!closed) {
    const last = src[src.length - 1];
    const prev = out[out.length - 1];
    if (Math.hypot(prev.x - last.x, prev.y - last.y) > 0.4) out.push({ x: last.x, y: last.y });
    else out[out.length - 1] = { x: last.x, y: last.y };
  }
  return out;
}

function shoreIndex(index: number, length: number, closed: boolean): number | null {
  if (closed) return (index + length) % length;
  if (index < 0 || index >= length) return null;
  return index;
}

export type ShoreEndPins = { start?: boolean; end?: boolean };

/**
 * Low-pass a shore so tile-length stairs flatten and only longer bends remain.
 * Pinned ends stay put so docks still meet the sand.
 */
export function smoothShoreChain(
  points: ShorePoint[],
  closed: boolean,
  radius = 6,
  pins: ShoreEndPins = { start: true, end: true }
): ShorePoint[] {
  if (points.length < 3 || radius < 1) return points;
  const sigma = Math.max(1, radius * 0.55);
  const pinStart = pins.start !== false;
  const pinEnd = pins.end !== false;
  return points.map((point, index) => {
    if (!closed && pinStart && index === 0) return point;
    if (!closed && pinEnd && index === points.length - 1) return point;
    let weight = 0;
    let x = 0;
    let y = 0;
    for (let offset = -radius; offset <= radius; offset++) {
      const sample = shoreIndex(index + offset, points.length, closed);
      if (sample === null) continue;
      const w = Math.exp(-(offset * offset) / (2 * sigma * sigma));
      weight += w;
      x += points[sample].x * w;
      y += points[sample].y * w;
    }
    return weight > 0 ? { x: x / weight, y: y / weight } : point;
  });
}

/** Keep docks and biome breaks on the original corner, and ease the curve in over a few edges. */
export function easeShoreEnds(
  original: ShorePoint[],
  smoothed: ShorePoint[],
  closed: boolean,
  reach = 3,
  pins: ShoreEndPins = { start: true, end: true }
): ShorePoint[] {
  if (closed || original.length !== smoothed.length) return smoothed;
  const pinStart = pins.start !== false;
  const pinEnd = pins.end !== false;
  return smoothed.map((point, index) => {
    const fromStart = index;
    const fromEnd = smoothed.length - 1 - index;
    let dist = Infinity;
    if (pinStart) dist = Math.min(dist, fromStart);
    if (pinEnd) dist = Math.min(dist, fromEnd);
    if (dist >= reach) return point;
    const t = dist / reach;
    return lerpPoint(original[index], point, t * t * (3 - 2 * t));
  });
}

function shoreNeighborTile(lookup: ShoreLookup, tx: number, ty: number): TileId | undefined {
  return lookup.tileAt(tx, ty);
}

function isHardShoreBreak(tile: TileId | undefined): boolean {
  return (
    tile === TILES.DOCK ||
    tile === TILES.FOREST ||
    tile === TILES.BAMBOO ||
    tile === TILES.PEACH_TREE ||
    tile === TILES.MOUNTAIN ||
    tile === TILES.SNOW ||
    tile === TILES.DESERT ||
    tile === TILES.LANDMARK
  );
}

/**
 * Pin a shore end when it meets a dock or another coast biome.
 * River mouths and plain grass corners stay free so the tip can round off.
 */
export function grassShoreEndPins(lookup: ShoreLookup, chain: GrassShoreChain): ShoreEndPins {
  if (chain.closed || chain.tiles.length === 0) return { start: true, end: true };
  const pinned = (tile: { tx: number; ty: number }): boolean => {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (isHardShoreBreak(shoreNeighborTile(lookup, tile.tx + dx, tile.ty + dy))) return true;
      }
    }
    return false;
  };
  return {
    start: pinned(chain.tiles[0]),
    end: pinned(chain.tiles[chain.tiles.length - 1]),
  };
}

function nearestLand(point: ShorePoint, chain: GrassShoreChain): ShorePoint {
  let best = chain.land[0] ?? point;
  let bestDist = Infinity;
  const count = chain.closed ? chain.points.length : chain.points.length - 1;
  for (let i = 0; i < count; i++) {
    const a = chain.points[i];
    const b = chain.points[(i + 1) % chain.points.length];
    const mx = (a.x + b.x) * 0.5;
    const my = (a.y + b.y) * 0.5;
    const dist = (point.x - mx) * (point.x - mx) + (point.y - my) * (point.y - my);
    if (dist < bestDist) {
      bestDist = dist;
      best = chain.land[i] ?? best;
    }
  }
  return best;
}

function shoreNormal(chain: GrassShoreChain, points: ShorePoint[], index: number): ShorePoint {
  const point = points[index];
  const prev = points[(index - 1 + points.length) % points.length];
  const next = points[(index + 1) % points.length];
  const tx = chain.closed || (index > 0 && index < points.length - 1) ? next.x - prev.x : next.x - point.x;
  const ty = chain.closed || (index > 0 && index < points.length - 1) ? next.y - prev.y : next.y - point.y;
  let nx = -ty;
  let ny = tx;
  const len = Math.hypot(nx, ny) || 1;
  nx /= len;
  ny /= len;
  const land = nearestLand(point, chain);
  if ((land.x - point.x) * nx + (land.y - point.y) * ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  return { x: nx, y: ny };
}

/** Inland normals that stay on one side of the shore, so an offset strip cannot fold into triangles. */
function shoreNormals(chain: GrassShoreChain, points: ShorePoint[]): ShorePoint[] {
  const normals = points.map((_, index) => shoreNormal(chain, points, index));
  for (let i = 1; i < normals.length; i++) {
    const prev = normals[i - 1];
    const current = normals[i];
    if (prev.x * current.x + prev.y * current.y < 0) normals[i] = { x: -current.x, y: -current.y };
  }
  if (chain.closed && normals.length > 1) {
    const first = normals[0];
    const last = normals[normals.length - 1];
    if (first.x * last.x + first.y * last.y < 0) normals[0] = { x: -first.x, y: -first.y };
  }
  const radius = 4;
  const sigma = 2.2;
  return normals.map((normal, index) => {
    let weight = 0;
    let x = 0;
    let y = 0;
    for (let offset = -radius; offset <= radius; offset++) {
      const sample = shoreIndex(index + offset, normals.length, chain.closed);
      if (sample === null) continue;
      const w = Math.exp(-(offset * offset) / (2 * sigma * sigma));
      weight += w;
      x += normals[sample].x * w;
      y += normals[sample].y * w;
    }
    const len = Math.hypot(x, y) || 1;
    return weight > 0 ? { x: x / len, y: y / len } : normal;
  });
}

/** Offset a smoothed shore. Positive distance walks inland. */
export function offsetShorePoints(chain: GrassShoreChain, smoothed: ShorePoint[], distance: number): ShorePoint[] {
  const normals = shoreNormals(chain, smoothed);
  return smoothed.map((point, index) => ({
    x: point.x + normals[index].x * distance,
    y: point.y + normals[index].y * distance,
  }));
}

function shoreNoise(x: number, y: number): number {
  const gx = x / 118;
  const gy = y / 118;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const tx = gx - x0;
  const ty = gy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const n00 = hash2D(x0, y0, 1901);
  const n10 = hash2D(x0 + 1, y0, 1901);
  const n01 = hash2D(x0, y0 + 1, 1901);
  const n11 = hash2D(x0 + 1, y0 + 1, 1901);
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function nearestShoreTile(point: ShorePoint, chain: GrassShoreChain): { tx: number; ty: number } | undefined {
  let best = chain.tiles[0];
  let bestDist = Infinity;
  const count = chain.closed ? chain.points.length : chain.points.length - 1;
  for (let i = 0; i < count; i++) {
    const a = chain.points[i];
    const b = chain.points[(i + 1) % chain.points.length];
    const mx = (a.x + b.x) * 0.5;
    const my = (a.y + b.y) * 0.5;
    const dist = (point.x - mx) * (point.x - mx) + (point.y - my) * (point.y - my);
    if (dist < bestDist) {
      bestDist = dist;
      best = chain.tiles[i] ?? best;
    }
  }
  return best;
}

/** Beach stays wide on open sea. River banks stay narrow so a channel does not become a beach. */
export function shoreBankWidth(lookup: ShoreLookup, chain: GrassShoreChain, point: ShorePoint): number {
  const tile = nearestShoreTile(point, chain);
  const sea = tile ? grassBeachSides(neighborsOf(lookup, tile.tx, tile.ty)).length > 0 : true;
  if (sea) return 16.5 + shoreNoise(point.x, point.y) * 4.2;
  return 5.4 + shoreNoise(point.x, point.y) * 1.2;
}

/** Inland edge of a smoothed shore. Width drifts slowly so the beach is not a stamped ribbon. */
export function inlandShorePoints(chain: GrassShoreChain, smoothed: ShorePoint[], lookup?: ShoreLookup): ShorePoint[] {
  const normals = shoreNormals(chain, smoothed);
  return smoothed.map((point, index) => {
    const width = lookup ? shoreBankWidth(lookup, chain, point) : 16.5 + shoreNoise(point.x, point.y) * 4.2;
    return { x: point.x + normals[index].x * width, y: point.y + normals[index].y * width };
  });
}

/** A shore offset that follows the same slow width drift as the sand edge. */
export function driftedShorePoints(
  chain: GrassShoreChain,
  smoothed: ShorePoint[],
  inland: ShorePoint[],
  extra: number
): ShorePoint[] {
  if (inland.length !== smoothed.length) return inland;
  const normals = shoreNormals(chain, smoothed);
  return inland.map((point, index) => ({
    x: point.x + normals[index].x * extra,
    y: point.y + normals[index].y * extra,
  }));
}

/** Tiles the sand band may cover: shore grass, the grass just inland, and touching open sea. */
export function shoreSandTiles(lookup: ShoreLookup, chain: GrassShoreChain): { tx: number; ty: number }[] {
  const seen = new Set<string>();
  const tiles: { tx: number; ty: number }[] = [];
  const add = (tx: number, ty: number) => {
    const key = `${tx},${ty}`;
    if (seen.has(key)) return;
    seen.add(key);
    tiles.push({ tx, ty });
  };
  for (const tile of chain.tiles) {
    add(tile.tx, tile.ty);
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (dx === 0 && dy === 0) continue;
        const tx = tile.tx + dx;
        const ty = tile.ty + dy;
        if (lookup.openSeaAt(tx, ty) || isGrassBeachTile(lookup.tileAt(tx, ty))) add(tx, ty);
      }
    }
  }
  return tiles;
}
