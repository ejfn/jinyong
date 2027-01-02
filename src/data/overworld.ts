import type { Grid, LocationDef, TileId } from '../types.ts';
import { OVERWORLD_SIZE, TILES, WALKABLE_LAND } from '../core/constants.ts';
import { smoothNoise } from '../core/rng.ts';

const LOCATION_DATA = [
  // Central Plains & Starting Hub (decongested for 120x120)
  { id: 'xiaoxiami_home', name: 'loc.xiaoxiami_home.name', region: 'region.central_plains', x: 60, y: 63, sceneId: 'xiaoxiami_home', roofColor: '#8c3b2c', icon: 'home', fastTravelHub: true },
  { id: 'nanxian_house', name: 'loc.nanxian_house.name', region: 'region.central_plains', x: 52, y: 59, sceneId: 'nanxian_house', roofColor: '#5c4b3b', icon: 'sage', fastTravelHub: true },
  { id: 'heluo_inn', name: 'loc.heluo_inn.name', region: 'region.central_plains', x: 67, y: 63, sceneId: 'heluo_inn', roofColor: '#a6622b', icon: 'inn', fastTravelHub: true },
  { id: 'fuwei_agency', name: 'loc.fuwei_agency.name', region: 'region.jiangnan', x: 69, y: 97, sceneId: 'fuwei_agency', roofColor: '#3f5a75', icon: 'hall', fastTravelHub: true },
  { id: 'shaolin_temple', name: 'char.monk_guide.title', region: 'region.central_plains', x: 54, y: 50, sceneId: 'shaolin_temple', roofColor: '#b8762c', icon: 'temple', fastTravelHub: true },
  { id: 'wudang_mountain', name: 'loc.wudang_mountain.name', region: 'region.central_plains', x: 47, y: 65, sceneId: 'wudang_mountain', roofColor: '#48607a', icon: 'temple', fastTravelHub: true },
  { id: 'huashan_sect', name: 'char.huashan_disciple.title', region: 'region.guanzhong', x: 39, y: 50, sceneId: 'huashan_sect', roofColor: '#4f6d7a', icon: 'mountain', fastTravelHub: true },
  { id: 'siguo_cliff', name: 'loc.siguo_cliff.name', region: 'region.guanzhong', x: 34, y: 45, sceneId: 'siguo_cliff', roofColor: '#69727a', icon: 'cave' },
  { id: 'motian_cliff', name: 'loc.motian_cliff.name', region: 'region.guanzhong', x: 27, y: 50, sceneId: 'motian_cliff', roofColor: '#665a4e', icon: 'mountain' },
  { id: 'yuelai_inn', name: 'loc.yuelai_inn.name', region: 'region.central_plains', x: 67, y: 50, sceneId: 'yuelai_inn', roofColor: '#9e5d33', icon: 'inn', fastTravelHub: true },
  { id: 'yanziwu', name: 'loc.yanziwu.name', region: 'region.jiangnan', x: 73, y: 74, sceneId: 'yanziwu', roofColor: '#4c6e8a', icon: 'palace', requiresBoat: true, bookId: 'book_04' },
  { id: 'leigu_mountain', name: 'loc.leigu_mountain.name', region: 'region.central_plains', x: 45, y: 53, sceneId: 'leigu_mountain', roofColor: '#5e6b54', icon: 'mountain' },
  { id: 'yaowang_valley', name: 'loc.yaowang_valley.name', region: 'region.jiangnan', x: 62, y: 79, sceneId: 'yaowang_valley', roofColor: '#3d7a5e', icon: 'garden' },

  // Northern Snowfields & Northlands
  { id: 'miaorenfeng_home', name: 'loc.miaorenfeng_home.name', region: 'region.northlands', x: 60, y: 29, sceneId: 'miaorenfeng_home', roofColor: '#8c693e', icon: 'home', fastTravelHub: true, bookId: 'book_01' },
  { id: 'beichou_house', name: 'loc.beichou_house.name', region: 'region.northlands', x: 68, y: 21, sceneId: 'beichou_house', roofColor: '#4e5d6c', icon: 'sage', fastTravelHub: true },
  { id: 'chuangwang_cave', name: 'loc.chuangwang_cave.name', region: 'region.snow_mountains', x: 52, y: 16, sceneId: 'chuangwang_cave', roofColor: '#5f738a', icon: 'cave', bookId: 'book_02' },
  { id: 'tangshi_cave', name: 'loc.tangshi_cave.name', region: 'region.snow_mountains', x: 40, y: 23, sceneId: 'tangshi_cave', roofColor: '#753c34', icon: 'cave', bookId: 'book_03' },
  { id: 'xueshan_sect', name: 'loc.xueshan_sect.name', region: 'region.snow_mountains', x: 18, y: 12, sceneId: 'xueshan_sect', roofColor: '#8c3b2c', icon: 'temple', fastTravelHub: true },
  { id: 'heimu_cliff', name: 'loc.heimu_cliff.name', region: 'region.northlands', x: 73, y: 36, sceneId: 'heimu_cliff', roofColor: '#7d1f22', icon: 'palace', bookId: 'book_08' },

  // Western Desert & Mountains
  { id: 'gaochang_maze', name: 'loc.gaochang_maze.name', region: 'region.western_regions', x: 18, y: 40, sceneId: 'gaochang_maze', roofColor: '#9e7a3d', icon: 'cave', bookId: 'book_06', hidden: true, revealFlag: 'gaochang_discovered' },
  { id: 'hui_tribe', name: 'loc.hui_tribe.name', region: 'region.western_regions', x: 18, y: 56, sceneId: 'hui_tribe', roofColor: '#b58d4c', icon: 'tent', fastTravelHub: true, bookId: 'book_09' },
  { id: 'bright_peak', name: 'loc.bright_peak.name', region: 'region.western_regions', x: 18, y: 67, sceneId: 'bright_peak', roofColor: '#a8442a', icon: 'temple', bookId: 'book_12' },

  // Southwest & Valley
  { id: 'jueqing_valley', name: 'loc.jueqing_valley.name', region: 'region.southwest', x: 37, y: 81, sceneId: 'jueqing_valley', roofColor: '#4e7562', icon: 'garden', fastTravelHub: true, bookId: 'book_10' },
  { id: 'shendiao_cave', name: 'loc.shendiao_cave.name', region: 'region.southwest', x: 16, y: 86, sceneId: 'shendiao_cave', roofColor: '#545e66', icon: 'cave' },
  { id: 'jinshe_cave', name: 'loc.jinshe_cave.name', region: 'region.southwest', x: 57, y: 94, sceneId: 'jinshe_cave', roofColor: '#8c7238', icon: 'cave', bookId: 'book_13' },
  { id: 'wuliang_cave', name: 'loc.wuliang_cave.name', region: 'region.southwest', x: 32, y: 108, sceneId: 'wuliang_cave', roofColor: '#4a6b5d', icon: 'cave' },
  { id: 'pili_hall', name: 'loc.pili_hall.name', region: 'region.jiangnan', x: 73, y: 86, sceneId: 'pili_hall', roofColor: '#7a3b2a', icon: 'hall', fastTravelHub: true },

  // East Sea Islands (accessible by boat!)
  { id: 'taohua_island', name: 'loc.taohua_island.name', region: 'region.east_sea', x: 100, y: 64, sceneId: 'taohua_island', roofColor: '#c46a7d', icon: 'island', requiresBoat: true, bookId: 'book_05' },
  { id: 'shenlong_island', name: 'loc.shenlong_island.name', region: 'region.east_sea', x: 102, y: 40, sceneId: 'shenlong_island', roofColor: '#356654', icon: 'island', requiresBoat: true, bookId: 'book_07' },
  { id: 'lingshe_island', name: 'loc.lingshe_island.name', region: 'region.east_sea', x: 106, y: 52, sceneId: 'lingshe_island', roofColor: '#4e6e58', icon: 'island', requiresBoat: true },
  { id: 'xiake_island', name: 'loc.xiake_island.name', region: 'region.east_sea', x: 106, y: 94, sceneId: 'xiake_island', roofColor: '#47688a', icon: 'island', requiresBoat: true, bookId: 'book_11' },
  { id: 'binghuo_island', name: 'loc.binghuo_island.name', region: 'region.east_sea', x: 104, y: 20, sceneId: 'binghuo_island', roofColor: '#8c442d', icon: 'island', requiresBoat: true },
  { id: 'yuanyang_island', name: 'loc.yuanyang_island.name', region: 'region.east_sea', x: 96, y: 82, sceneId: 'yuanyang_island', roofColor: '#a64d56', icon: 'island', requiresBoat: true, bookId: 'book_14' },

  // Endgame Summit
  { id: 'huashan_summit', name: 'loc.huashan_summit.name', region: 'region.the_summit', x: 37, y: 37, sceneId: 'huashan_summit', roofColor: '#d4a644', icon: 'summit' },
] as const satisfies readonly LocationDef[];

export type LocationId = (typeof LOCATION_DATA)[number]['id'];
export const LOCATIONS: LocationDef[] = [...LOCATION_DATA];

export const MAINLAND_HARBORS: [number, number][] = [
  [Math.round(OVERWORLD_SIZE * 0.68), Math.round(OVERWORLD_SIZE * 0.33)],
  [Math.round(OVERWORLD_SIZE * 0.68), Math.round(OVERWORLD_SIZE * 0.53)],
  [Math.round(OVERWORLD_SIZE * 0.68), Math.round(OVERWORLD_SIZE * 0.70)],
];

export const LOCATION_MAP: Record<string, LocationDef> = Object.fromEntries(LOCATIONS.map((l) => [l.id, l]));

function createIsland(
  grid: Grid,
  seaMask: Uint8Array,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  dockX: number,
  dockY: number,
  biome: TileId = TILES.GRASS
): void {
  for (let y = cy - ry - 1; y <= cy + ry + 1; y++) {
    for (let x = cx - rx - 1; x <= cx + rx + 1; x++) {
      if (x < 0 || y < 0 || x >= OVERWORLD_SIZE || y >= OVERWORLD_SIZE) continue;
      const dist = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (dist <= 1.0) {
        grid[y][x] = biome;
        seaMask[y * OVERWORLD_SIZE + x] = 0;
      } else if (dist <= 1.55) {
        grid[y][x] = TILES.WATER;
        seaMask[y * OVERWORLD_SIZE + x] = 1;
      }
    }
  }
  if (dockY >= 0 && dockY < OVERWORLD_SIZE && dockX >= 0 && dockX < OVERWORLD_SIZE) {
    // Open shore dock flush against island land (no roads or bridges on East Sea islands)
    grid[dockY][dockX] = TILES.DOCK;
    seaMask[dockY * OVERWORLD_SIZE + dockX] = 0;
    if (dockX - 1 >= 0 && grid[dockY][dockX - 1] !== TILES.DOCK && grid[dockY][dockX - 1] !== TILES.LANDMARK) {
      grid[dockY][dockX - 1] = TILES.WATER;
      seaMask[dockY * OVERWORLD_SIZE + (dockX - 1)] = 1;
    }
  }
}

function isWater(tile: TileId | undefined): boolean {
  return tile === TILES.WATER || tile === TILES.DEEP_WATER;
}

function placeMainlandDock(
  grid: Grid,
  seaMask: Uint8Array,
  startX: number,
  y: number,
  connectToX: number,
  connectToY: number
): [number, number] {
  let dockX = startX;
  for (let x = startX; x < OVERWORLD_SIZE - 1; x++) {
    if (!isWater(grid[y][x]) && isWater(grid[y][x + 1])) {
      dockX = x;
      break;
    }
    if (isWater(grid[y][x])) {
      dockX = Math.max(2, x - 1);
      break;
    }
  }
  if (!isWater(grid[y][dockX + 1])) {
    grid[y][dockX + 1] = TILES.WATER;
  }
  seaMask[y * OVERWORLD_SIZE + (dockX + 1)] = 1;
  carveRoad(grid, dockX, y, connectToX, connectToY);
  grid[y][dockX] = TILES.DOCK;
  seaMask[y * OVERWORLD_SIZE + dockX] = 0;
  return [dockX, y];
}

function getBiomeFallbackTile(loc: LocationDef): TileId {
  if (loc.region === 'region.northlands' || loc.region === 'region.snow_mountains' || loc.id === 'binghuo_island') return TILES.SNOW;
  if (loc.region === 'region.western_regions') return TILES.DESERT;
  if (loc.id === 'taohua_island') return TILES.FLOWER;
  return TILES.GRASS;
}

function carveRoad(grid: Grid, x1: number, y1: number, x2: number, y2: number): void {
  let x = x1;
  let y = y1;
  while (x !== x2) {
    if (grid[y][x] === TILES.WATER || grid[y][x] === TILES.DEEP_WATER) {
      grid[y][x] = TILES.BRIDGE;
    } else if (grid[y][x] !== TILES.LANDMARK && grid[y][x] !== TILES.DOCK && grid[y][x] !== TILES.BRIDGE) {
      grid[y][x] = TILES.ROAD;
    }
    x += Math.sign(x2 - x);
  }
  while (y !== y2) {
    if (grid[y][x] === TILES.WATER || grid[y][x] === TILES.DEEP_WATER) {
      grid[y][x] = TILES.BRIDGE;
    } else if (grid[y][x] !== TILES.LANDMARK && grid[y][x] !== TILES.DOCK && grid[y][x] !== TILES.BRIDGE) {
      grid[y][x] = TILES.ROAD;
    }
    y += Math.sign(y2 - y);
  }
}

function buildOverworldInternal(): { grid: Grid; seaMask: Uint8Array; mainlandMask: Uint8Array } {
  const S = OVERWORLD_SIZE;
  const grid = Array.from({ length: S }, () => new Uint8Array(S));
  const seaMask = new Uint8Array(S * S);

  const snowYMin = Math.round(S * 0.26);
  const desertYMax = Math.round(S * 0.64);
  const desertSoftY = Math.round(S * 0.60);
  const forestSplitY = Math.round(S * 0.55);
  const riverStartX = Math.round(S * 0.275);
  const riverEndX = Math.round(S * 0.75);
  const deepWaterOffset = Math.round(S * 0.05);

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const n = smoothNoise(x, y, 12, 1996);
      const detail = smoothNoise(x, y, 4.5, 4242);

      // East Sea coastline with organic bays and shallow shoals
      const coastX = S * 0.70 + Math.sin(y / (S * 0.1125)) * (S * 0.04) + (n - 0.5) * (S * 0.05);
      if (x > coastX) {
        grid[y][x] = x > coastX + deepWaterOffset ? TILES.DEEP_WATER : TILES.WATER;
        seaMask[y * S + x] = 1;
        continue;
      }

      // Outer border mountains
      if (x <= 1 || y <= 1 || y >= S - 2) {
        grid[y][x] = TILES.MOUNTAIN;
        continue;
      }

      // Northern Snowfields with softer feathered transition band
      const snowLine = S * 0.28 + (n - 0.5) * (S * 0.075) + (detail - 0.5) * (S * 0.031);
      if (y < snowLine) {
        const edgeBand = snowLine - y;
        if (edgeBand < 2.8 && detail < 0.42) {
          grid[y][x] = n > 0.55 ? TILES.FOREST : TILES.GRASS;
        } else {
          grid[y][x] = detail > 0.78 ? TILES.MOUNTAIN : edgeBand < 1.5 && detail > 0.62 ? TILES.FOREST : TILES.SNOW;
        }
        continue;
      }

      // Western Desert with softer feathered transition band
      const desertEdge = S * 0.27 + (n - 0.5) * (S * 0.075) + (detail - 0.5) * (S * 0.03);
      if (x < desertEdge && y >= snowYMin && y <= desertYMax) {
        const edgeBand = desertEdge - x;
        if (y > desertSoftY && detail < 0.55) {
          grid[y][x] = TILES.GRASS;
        } else if (edgeBand < 2.5 && detail < 0.45) {
          grid[y][x] = TILES.GRASS;
        } else {
          grid[y][x] = detail > 0.84 ? TILES.MOUNTAIN : TILES.DESERT;
        }
        continue;
      }

      // Central / Jiangnan / Southwest Plains
      if (detail > 0.82 && n > 0.58) {
        grid[y][x] = TILES.MOUNTAIN;
      } else if (detail > 0.58) {
        grid[y][x] = y > forestSplitY ? TILES.BAMBOO : TILES.FOREST;
      } else {
        grid[y][x] = TILES.GRASS;
      }
    }
  }

  // Yellow River & Yangtze-inspired scenic rivers (4-way orthogonally connected so bends never break)
  let prevRy: number | null = null;
  let prevYz: number | null = null;
  for (let x = riverStartX; x < riverEndX; x++) {
    const ry = Math.round(S * 0.375 + Math.sin(x / (S * 0.075)) * (S * 0.025));
    if (prevRy !== null && prevRy !== ry && grid[prevRy][x] !== TILES.DEEP_WATER) {
      grid[prevRy][x] = TILES.WATER;
    }
    if (grid[ry][x] !== TILES.DEEP_WATER) grid[ry][x] = TILES.WATER;
    prevRy = ry;

    const yz = Math.round(S * 0.575 + Math.cos(x / (S * 0.0875)) * (S * 0.025));
    if (prevYz !== null && prevYz !== yz && grid[prevYz][x] !== TILES.DEEP_WATER) {
      grid[prevYz][x] = TILES.WATER;
    }
    if (grid[yz][x] !== TILES.DEEP_WATER) {
      grid[yz][x] = TILES.WATER;
    }
    prevYz = yz;
  }

  // Enlarged organic Taihu Lake (太湖) surrounding Gusu Yanziwu (燕子坞), navigable via Yangtze estuary
  for (let ly = 68; ly <= 78; ly++) {
    for (let lx = 68; lx <= 78; lx++) {
      const dist = ((lx - 73) / 4.3) ** 2 + ((ly - 73) / 4.2) ** 2;
      if (dist <= 1.0 && grid[ly][lx] !== TILES.DEEP_WATER) {
        grid[ly][lx] = TILES.WATER;
        seaMask[ly * S + lx] = 1;
      }
    }
  }
  // Lush garden isle at the heart of Taihu Lake for Yanziwu (2x2 footprint: 72..73, 73..74)
  grid[73][72] = TILES.FLOWER;
  seaMask[73 * S + 72] = 0;
  grid[73][73] = TILES.GRASS;
  seaMask[73 * S + 73] = 0;
  grid[74][72] = TILES.FLOWER;
  seaMask[74 * S + 72] = 0;
  grid[74][73] = TILES.GRASS;
  seaMask[74 * S + 73] = 0;
  // Natural flower shoreline landing on Yanziwu south shore (no bulky dock sprite)
  grid[75][73] = TILES.FLOWER;
  seaMask[75 * S + 73] = 0;

  // East Sea Islands (dock flush on west shoreline, zero roads or bridges)
  createIsland(grid, seaMask, 100, 64, 4, 4, 96, 65, TILES.FLOWER); // 桃花岛
  createIsland(grid, seaMask, 102, 40, 4, 4, 98, 41, TILES.BAMBOO); // 神龙岛
  // Thin Shenlong Island bamboo slightly for breathing room around dock, approach, and edges
  for (const [bx, by] of [
    [99, 41], [100, 41], [101, 41], [102, 41], [103, 41],
    [100, 40], [101, 40], [102, 42], [103, 42],
    [101, 38], [104, 38], [104, 43], [100, 43], [105, 40],
  ]) {
    grid[by][bx] = TILES.GRASS;
  }
  createIsland(grid, seaMask, 106, 52, 4, 4, 102, 53, TILES.GRASS); // 灵蛇岛
  // Mossy rocks framing Lingshe Island. The tile directly behind the cave
  // stays grass: that hill is hidden by the landmark and only peeks out.
  for (const [rx, ry] of [[105, 49], [108, 55]]) {
    grid[ry][rx] = TILES.MOUNTAIN;
  }
  createIsland(grid, seaMask, 106, 94, 4, 4, 102, 95, TILES.GRASS); // 侠客岛
  // Minimal framing props on Xiake Island outer meadows (clear of dock, stele, and red gate)
  grid[92][108] = TILES.MOUNTAIN; // hill_rock (right)
  grid[97][105] = TILES.MOUNTAIN; // hill_green (bottom-left)
  grid[92][107] = TILES.FOREST;   // forest_a (back-right)
  createIsland(grid, seaMask, 104, 20, 4, 4, 100, 21, TILES.SNOW); // 冰火岛
  // Decorative snow pines (all n < 0.72 under seed 777 -> tree_snow, no mountain behind volcano)
  for (const [sx, sy] of [[103, 17], [105, 17], [106, 19], [102, 22]]) {
    grid[sy][sx] = TILES.FOREST;
  }
  createIsland(grid, seaMask, 96, 82, 4, 4, 92, 83, TILES.GRASS); // 鸳鸯岛
  // Minimal framing props on Yuanyang Island (1 hill_rock + 2 pines)
  grid[79][95] = TILES.MOUNTAIN;
  grid[80][93] = TILES.FOREST;
  grid[84][96] = TILES.FOREST;

  // Mountain backdrops behind Gaochang Maze & Chuangwang Treasure so cave entrances nestle into cliffs
  for (const [mx, my] of [
    // 高昌迷宫 (18, 40)
    [16, 37], [17, 37], [18, 37],
    [15, 38], [16, 38], [17, 38], [18, 38], [19, 38],
    [15, 39], [16, 39], [19, 39],
    // 闯王宝藏 (52, 16)
    [51, 13], [52, 13],
    [50, 14], [51, 14], [52, 14], [53, 14],
    [50, 15], [53, 15],
  ]) {
    grid[my][mx] = TILES.MOUNTAIN;
  }
  // Natural wooded hillside backdrops framing Heartless Valley (37,81) and Golden Snake Cave (57,94)
  for (const [fx, fy] of [
    // 绝情谷北/西山坡 (keep south driveway at 37,82 open)
    [35, 79], [36, 79], [37, 79], [38, 79],
    [34, 80], [35, 80], [38, 80],
    // 金蛇山洞北/西/东坡 (keep south approach at 57,95 open)
    [55, 92], [56, 92], [57, 92], [58, 92],
    [55, 93], [58, 93],
  ]) {
    grid[fy][fx] = TILES.FOREST;
  }
  for (const [bx, by] of [
    [36, 78], [37, 78],
    [56, 91], [57, 91],
  ]) {
    grid[by][bx] = TILES.MOUNTAIN;
  }

  // Major roads offset 1 tile outside landmark 2x2 footprints so crossroads sit flush at the SE corner:
  // - South-facing landmarks open directly onto y = loc.y + 1 at (loc.x, loc.y + 1)
  // - East-facing inns (heluo_inn, yuelai_inn) open directly onto x = loc.x + 1 at (loc.x + 1, loc.y)
  const setRoadTile = (tx: number, ty: number): void => {
    if (tx < 0 || ty < 0 || tx >= S || ty >= S) return;
    const tile = grid[ty][tx];
    if (tile === TILES.WATER || tile === TILES.DEEP_WATER) {
      grid[ty][tx] = TILES.BRIDGE;
    } else if (tile !== TILES.LANDMARK && tile !== TILES.DOCK && tile !== TILES.BRIDGE) {
      grid[ty][tx] = TILES.ROAD;
    }
  };

  // Central Plains, Western Regions & Jiangnan highways:
  // - N-S arterials stay 3 tiles clear of South-facing building side walls (no horseshoe loops)
  // - Single clean perpendicular driveways lead straight into each building's front gate
  // - East-facing inns (heluo_inn, yuelai_inn) open directly onto the straight x=68 highway
  carveRoad(grid, 50, 64, 68, 64); // straight E-W from x=50 across xiaoxiami_home south gate (60,64) to Harbor 1 junction
  carveRoad(grid, 50, 60, 52, 60); // single straight driveway east from x=50 into nanxian_house south gate (52,60)

  carveRoad(grid, 21, 51, 54, 51); // huashan_sect (39,51) straight E-W through (50,51) to shaolin_temple south gate (54,51)
  carveRoad(grid, 50, 51, 50, 82); // straight N-S along x=50 (past wudang_mountain 47,65 & 1-tile Yangtze bridge 50,69 to y=82)
  carveRoad(grid, 50, 66, 47, 66); // single straight driveway west into wudang_mountain south gate (47,66)
  carveRoad(grid, 50, 82, 37, 82); // single straight driveway west into jueqing_valley south gate (37,82)

  carveRoad(grid, 21, 13, 21, 68); // straight N-S along x=21 (3 tiles clear of xueshan_sect, gaochang_maze, hui_tribe & bright_peak)
  carveRoad(grid, 21, 13, 18, 13); // single straight driveway west into xueshan_sect south gate (18,13)
  carveRoad(grid, 21, 57, 18, 57); // single straight driveway west into hui_tribe south gate (18,57)
  carveRoad(grid, 21, 68, 18, 68); // single straight driveway west into bright_peak south gate (18,68)

  carveRoad(grid, 68, 64, 68, 22); // straight N-S past heluo_inn (68,63), yuelai_inn (68,50) & Harbor 0 (68,40) straight to beichou_house south gate (68,22)
  carveRoad(grid, 68, 30, 60, 30); // single straight driveway west from x=68 into miaorenfeng_home south gate (60,30)

  carveRoad(grid, 65, 64, 65, 80); // straight N-S along x=65 (3 tiles clear of yaowang_valley 62,79)
  carveRoad(grid, 62, 80, 76, 80); // straight E-W south of Taihu Lake from yaowang_valley gate (62,80)
  carveRoad(grid, 73, 80, 73, 78); // straight perpendicular link to Taihu Lake south ferry dock (73,78)
  carveRoad(grid, 76, 80, 76, 98); // straight N-S along x=76 (3 tiles clear of pili_hall 73,86)
  carveRoad(grid, 76, 87, 73, 87); // single straight driveway west into pili_hall south gate (73,87)
  carveRoad(grid, 76, 98, 69, 98); // single straight driveway west into fuwei_agency south gate (69,98)

  // Stamp exact junction corners & front-gate road tiles so carveRoad endpoints leave no 1-tile gaps
  for (const [jx, jy] of [
    [68, 64],
    [50, 51],
    [50, 66],
    [50, 82],
    [21, 13],
    [21, 68],
    [76, 80],
    [76, 98],
    [73, 79],
  ] as const) {
    setRoadTile(jx, jy);
  }
  for (const id of [
    'xiaoxiami_home',
    'nanxian_house',
    'wudang_mountain',
    'huashan_sect',
    'hui_tribe',
    'yaowang_valley',
    'pili_hall',
    'shaolin_temple',
    'fuwei_agency',
    'beichou_house',
    'bright_peak',
    'xueshan_sect',
    'miaorenfeng_home',
    'jueqing_valley',
  ]) {
    const loc = LOCATION_MAP[id];
    if (loc) setRoadTile(loc.x, loc.y + 1);
  }
  for (const id of ['heluo_inn', 'yuelai_inn']) {
    const loc = LOCATION_MAP[id];
    if (loc) setRoadTile(loc.x + 1, loc.y);
  }

  // Three mainland harbors placed directly on the East Sea coastline & wired straight to N-S arterials
  const harborScanStart = Math.round(S * 0.65);
  MAINLAND_HARBORS[0] = placeMainlandDock(grid, seaMask, harborScanStart, 40, 68, 40);
  MAINLAND_HARBORS[1] = placeMainlandDock(grid, seaMask, harborScanStart, 64, 68, 64);
  MAINLAND_HARBORS[2] = placeMainlandDock(grid, seaMask, harborScanStart, 84, 76, 84);

  // Single mainland Taihu Lake ferry dock on the south shore (connected north from the y=80 Jiangnan avenue)
  grid[78][73] = TILES.DOCK;
  seaMask[78 * S + 73] = 0;

  // Enforce clean 2x2 footprints, front sightlines, and valid exit tiles for all landmarks
  const landmarkOwners = new Map<string, string>();
  for (const loc of LOCATIONS) {
    for (const dx of [0, -1]) {
      for (const dy of [0, -1]) {
        landmarkOwners.set(`${loc.x + dx},${loc.y + dy}`, loc.id);
      }
    }
  }

  for (const loc of LOCATIONS) {
    const fallback = getBiomeFallbackTile(loc);

    // Clear obstructive mountains in the front sightline so facades & plaques read clearly
    for (let dy = 0; dy <= 2; dy++) {
      for (let dx = -1; dx <= 2; dx++) {
        const nx = loc.x + dx;
        const ny = loc.y + dy;
        if (nx < 0 || ny < 0 || nx >= OVERWORLD_SIZE || ny >= OVERWORLD_SIZE) continue;
        if (grid[ny][nx] === TILES.MOUNTAIN) {
          grid[ny][nx] = fallback;
        }
      }
    }

    // Ensure all 4 tiles in the 2x2 footprint are walkable natural land (never roads cutting under roofs)
    for (const dx of [0, -1]) {
      for (const dy of [0, -1]) {
        const nx = loc.x + dx;
        const ny = loc.y + dy;
        if (nx < 0 || ny < 0 || nx >= OVERWORLD_SIZE || ny >= OVERWORLD_SIZE) continue;
        if (!WALKABLE_LAND.has(grid[ny][nx]) || grid[ny][nx] === TILES.ROAD) {
          grid[ny][nx] = fallback;
        }
      }
    }

    // Ensure preferred exit tile is walkable land and not owned by another landmark
    const southKey = `${loc.x},${loc.y + 1}`;
    const eastKey = `${loc.x + 1},${loc.y}`;
    if (loc.y + 1 < OVERWORLD_SIZE && (!landmarkOwners.has(southKey) || landmarkOwners.get(southKey) === loc.id)) {
      if (!WALKABLE_LAND.has(grid[loc.y + 1][loc.x])) {
        grid[loc.y + 1][loc.x] = fallback;
      }
    } else if (loc.x + 1 < OVERWORLD_SIZE && (!landmarkOwners.has(eastKey) || landmarkOwners.get(eastKey) === loc.id)) {
      if (!WALKABLE_LAND.has(grid[loc.y][loc.x + 1])) {
        grid[loc.y][loc.x + 1] = fallback;
      }
    }
  }

  // Miao Renfeng's house sits on the snowline. Keep the yard on snow so meadow
  // tiles do not show under the hut, and leave the south driveway as road.
  {
    const home = LOCATION_MAP.miaorenfeng_home;
    if (home) {
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          const nx = home.x + dx;
          const ny = home.y + dy;
          if (nx < 0 || ny < 0 || nx >= OVERWORLD_SIZE || ny >= OVERWORLD_SIZE) continue;
          const tile = grid[ny][nx];
          if (
            tile === TILES.GRASS ||
            tile === TILES.FOREST ||
            tile === TILES.FLOWER ||
            tile === TILES.BAMBOO ||
            tile === TILES.PEACH_TREE
          ) {
            grid[ny][nx] = TILES.SNOW;
          }
        }
      }
    }
  }

  // Stamp all landmark center tiles last
  for (const loc of LOCATIONS) {
    grid[loc.y][loc.x] = TILES.LANDMARK;
  }

  // Flood-fill mainland land connectivity from xiaoxiami_home (includes bridged Yanziwu, excludes East Sea & islands)
  const mainlandMask = new Uint8Array(S * S);
  const home = LOCATION_MAP.xiaoxiami_home;
  const queue: number[] = [home.y * S + home.x];
  mainlandMask[home.y * S + home.x] = 1;
  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    const cx = idx % S;
    const cy = (idx - cx) / S;
    for (const [dx, dy] of [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ]) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue;
      const nIdx = ny * S + nx;
      if (mainlandMask[nIdx]) continue;
      if (!WALKABLE_LAND.has(grid[ny][nx])) continue;
      mainlandMask[nIdx] = 1;
      queue.push(nIdx);
    }
  }

  return { grid, seaMask, mainlandMask };
}

export function buildOverworldGrid(): Grid {
  return buildOverworldInternal().grid;
}

const BUILT_OVERWORLD = buildOverworldInternal();
export const OVERWORLD_GRID: Grid = BUILT_OVERWORLD.grid;
const SEA_WATER_MASK = BUILT_OVERWORLD.seaMask;
const MAINLAND_LAND_MASK = BUILT_OVERWORLD.mainlandMask;

/** True only for East Sea waters, island shoals, and harbor outlets (excludes inland rivers/Taihu Lake). */
export function isNavigableSeaWater(x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= OVERWORLD_SIZE || y >= OVERWORLD_SIZE) return false;
  return SEA_WATER_MASK[y * OVERWORLD_SIZE + x] === 1 && isWater(OVERWORLD_GRID[y][x]);
}

function isYanziwuIslandShore(x: number, y: number): boolean {
  return (x >= 72 && x <= 73 && y >= 73 && y <= 74) || (x === 73 && y === 75);
}

/** True when tile is walkable land connected to the mainland road/bridge network (excludes sea & islands). */
export function isOnMainlandLand(x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= OVERWORLD_SIZE || y >= OVERWORLD_SIZE) return false;
  return MAINLAND_LAND_MASK[y * OVERWORLD_SIZE + x] === 1;
}

/**
 * Overworld step collision with strict dock-only boarding on mainland coasts and seamless landing on Yanziwu:
 * - Sea/lake water is only traversable with a boat (inland rivers require bridges).
 * - Mainland <-> water requires a TILES.DOCK tile (only the south Taihu dock (73, 78) accesses Taihu Lake).
 * - Yanziwu's garden island allows boarding/landing directly from its shoreline without a bulky dock sprite.
 */
export function canOverworldStep(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  hasBoat: boolean
): boolean {
  if (toX < 0 || toY < 0 || toX >= OVERWORLD_SIZE || toY >= OVERWORLD_SIZE) return false;
  const toTile = OVERWORLD_GRID[toY][toX];
  const toIsLand = WALKABLE_LAND.has(toTile);
  const toIsSea = hasBoat && isNavigableSeaWater(toX, toY);
  if (!toIsLand && !toIsSea) return false;

  if (fromX < 0 || fromY < 0 || fromX >= OVERWORLD_SIZE || fromY >= OVERWORLD_SIZE) return false;
  const fromTile = OVERWORLD_GRID[fromY][fromX];
  const fromIsLand = WALKABLE_LAND.has(fromTile);
  const fromIsSea = hasBoat && isNavigableSeaWater(fromX, fromY);

  if (fromIsLand && toIsSea) return fromTile === TILES.DOCK || isYanziwuIslandShore(fromX, fromY);
  if (fromIsSea && toIsLand) return toTile === TILES.DOCK || isYanziwuIslandShore(toX, toY);
  return true;
}

export function getLocationAt(x: number, y: number): LocationDef | null {
  return LOCATIONS.find((l) => l.x === x && l.y === y) || null;
}

export function getLocationInFootprint(x: number, y: number): LocationDef | null {
  return (
    LOCATIONS.find(
      (l) => (x === l.x || x === l.x - 1) && (y === l.y || y === l.y - 1)
    ) || null
  );
}

export function isLocationRevealed(
  loc: LocationDef,
  state: { flags?: Record<string, boolean>; discoveredLocations?: readonly string[] }
): boolean {
  if (!loc.hidden) return true;
  if (loc.revealFlag && Boolean(state.flags?.[loc.revealFlag])) return true;
  if (state.discoveredLocations?.includes(loc.id)) return true;
  return false;
}

export function getRegionAt(x: number, y: number): string {
  const S = OVERWORLD_SIZE;
  if (x >= S * 0.72) return 'ui.east_sea_archipelago';
  if (y < S * 0.2875) return 'ui.northern_snowlands';
  if (x < S * 0.275 && y >= S * 0.275 && y <= S * 0.625) return 'ui.western_desert';
  if (y > S * 0.575) return 'ui.jiangnan_southwest';
  return 'ui.central_plains_wulin';
}
