import type { AoePattern, Coord, ReachableNode } from '../types.ts';
import { TILE_W, TILE_H, DIRS } from './constants.ts';

export function tileKey(x: number, y: number): string {
  return `${x},${y}`;
}

export function tileToScreen(tx: number, ty: number): { sx: number; sy: number } {
  return {
    sx: (tx - ty) * (TILE_W / 2),
    sy: (tx + ty) * (TILE_H / 2),
  };
}

export function screenToTile(sx: number, sy: number): Coord {
  const halfW = TILE_W / 2;
  const halfH = TILE_H / 2;
  const tx = (sx / halfW + sy / halfH) / 2;
  const ty = (sy / halfH - sx / halfW) / 2;
  return {
    x: Math.round(tx),
    y: Math.round(ty),
  };
}

export function manhattan(a: Coord, b: Coord): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

type PathNode = {
  x: number;
  y: number;
  k: string;
  g: number;
  steps: number;
  f: number;
};

export function findPath(
  width: number,
  height: number,
  start: Coord,
  goal: Coord,
  isWalkable: (x: number, y: number) => boolean,
  maxSteps = 120,
  canStep?: (fromX: number, fromY: number, toX: number, toY: number) => boolean,
  stepCost?: (x: number, y: number) => number
): Coord[] {
  if (!start || !goal) return [];
  if (goal.x < 0 || goal.y < 0 || goal.x >= width || goal.y >= height) return [];
  if (start.x === goal.x && start.y === goal.y) return [];

  if (!isWalkable(goal.x, goal.y)) return [];

  const startKey = tileKey(start.x, start.y);
  const goalKey = tileKey(goal.x, goal.y);

  const startNode: PathNode = { x: start.x, y: start.y, k: startKey, g: 0, steps: 0, f: manhattan(start, goal) };
  const open: PathNode[] = [startNode];
  const openMap = new Map<string, PathNode>([[startKey, startNode]]);
  const cameFrom = new Map<string, Coord>();
  const gScore = new Map<string, number>([[startKey, 0]]);
  const closed = new Set<string>();

  let iterations = 0;
  const maxIter = Math.min(20000, width * height * 2);

  while (open.length > 0 && iterations++ < maxIter) {
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const current = open.splice(bestIdx, 1)[0];
    openMap.delete(current.k);

    if (current.k === goalKey) {
      const path: Coord[] = [];
      let curKey = goalKey;
      let curNode: Coord = { x: goal.x, y: goal.y };
      while (curKey !== startKey) {
        path.push(curNode);
        const prev = cameFrom.get(curKey);
        if (!prev) break;
        curNode = prev;
        curKey = tileKey(prev.x, prev.y);
      }
      path.reverse();
      return path.slice(0, maxSteps);
    }

    closed.add(current.k);

    for (const d of DIRS) {
      const nx = current.x + d.dx;
      const ny = current.y + d.dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const nk = tileKey(nx, ny);
      if (closed.has(nk)) continue;
      if (nk !== goalKey && !isWalkable(nx, ny)) continue;
      if (canStep && !canStep(current.x, current.y, nx, ny)) continue;

      const nextSteps = current.steps + 1;
      if (nextSteps > maxSteps) continue;

      const moveCost = stepCost ? Math.max(1, stepCost(nx, ny)) : 1;
      const tentativeG = current.g + moveCost;

      const prevG = gScore.get(nk);
      if (prevG === undefined || tentativeG < prevG) {
        cameFrom.set(nk, { x: current.x, y: current.y });
        gScore.set(nk, tentativeG);
        const f = tentativeG + manhattan({ x: nx, y: ny }, goal);
        const existing = openMap.get(nk);
        if (existing) {
          existing.g = tentativeG;
          existing.steps = nextSteps;
          existing.f = f;
        } else {
          const nextNode: PathNode = { x: nx, y: ny, k: nk, g: tentativeG, steps: nextSteps, f };
          open.push(nextNode);
          openMap.set(nk, nextNode);
        }
      }
    }
  }

  return [];
}

export function getReachableTiles(
  width: number,
  height: number,
  start: Coord,
  moveRange: number,
  isWalkable: (x: number, y: number) => boolean
): Map<string, ReachableNode> {
  const result = new Map<string, ReachableNode>();
  const startKey = tileKey(start.x, start.y);
  const queue: { x: number; y: number; cost: number }[] = [{ x: start.x, y: start.y, cost: 0 }];
  result.set(startKey, { x: start.x, y: start.y, cost: 0, prev: null });

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.cost >= moveRange) continue;

    for (const d of DIRS) {
      const nx = cur.x + d.dx;
      const ny = cur.y + d.dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const nk = tileKey(nx, ny);
      if (result.has(nk)) continue;
      if (!isWalkable(nx, ny)) continue;

      const nextCost = cur.cost + 1;
      result.set(nk, { x: nx, y: ny, cost: nextCost, prev: { x: cur.x, y: cur.y } });
      queue.push({ x: nx, y: ny, cost: nextCost });
    }
  }

  return result;
}

export function reconstructReachablePath(reachableMap: Map<string, ReachableNode>, target: Coord): Coord[] {
  const path: Coord[] = [];
  let cur = reachableMap.get(tileKey(target.x, target.y));
  if (!cur) return path;
  while (cur && cur.prev) {
    path.push({ x: cur.x, y: cur.y });
    cur = reachableMap.get(tileKey(cur.prev.x, cur.prev.y));
  }
  path.reverse();
  return path;
}

export function getAffectedTiles(
  origin: Coord,
  target: Coord,
  pattern: AoePattern = 'single',
  range = 1,
  radius = 0,
  width = 16,
  height = 16
): Coord[] {
  const inBounds = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < width && y < height;
  const tiles: Coord[] = [];
  const seen = new Set<string>();
  const push = (x: number, y: number): void => {
    if (!inBounds(x, y)) return;
    const k = tileKey(x, y);
    if (seen.has(k)) return;
    seen.add(k);
    tiles.push({ x, y });
  };

  if (pattern === 'self_aoe') {
    const r = Math.max(0, radius || range);
    for (let dx = -r; dx <= r; dx++) {
      for (let dy = -r; dy <= r; dy++) {
        if (Math.abs(dx) + Math.abs(dy) <= r) {
          push(origin.x + dx, origin.y + dy);
        }
      }
    }
    return tiles;
  }

  if (pattern === 'line') {
    const dx = target.x - origin.x;
    const dy = target.y - origin.y;
    const stepX = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0;
    const stepY = Math.abs(dy) > Math.abs(dx) ? Math.sign(dy) : 0;
    if (stepX === 0 && stepY === 0) {
      push(origin.x, origin.y);
      return tiles;
    }
    const len = Math.max(1, radius || range);
    for (let i = 1; i <= len; i++) {
      push(origin.x + stepX * i, origin.y + stepY * i);
    }
    return tiles;
  }

  if (pattern === 'cross') {
    const r = Math.max(1, radius || 1);
    push(target.x, target.y);
    for (let i = 1; i <= r; i++) {
      push(target.x + i, target.y);
      push(target.x - i, target.y);
      push(target.x, target.y + i);
      push(target.x, target.y - i);
    }
    return tiles;
  }

  if (pattern === 'diamond') {
    const r = Math.max(1, radius || 1);
    for (let dx = -r; dx <= r; dx++) {
      for (let dy = -r; dy <= r; dy++) {
        if (Math.abs(dx) + Math.abs(dy) <= r) {
          push(target.x + dx, target.y + dy);
        }
      }
    }
    return tiles;
  }

  push(target.x, target.y);
  return tiles;
}
