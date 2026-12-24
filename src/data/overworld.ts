import type { Grid, LocationDef, TileId } from '../types.ts';
import { OVERWORLD_SIZE, TILES, WALKABLE_LAND } from '../core/constants.ts';
import { smoothNoise } from '../core/rng.ts';

export const LOCATIONS: LocationDef[] = [
  // Central Plains & Starting Hub
  { id: 'xiaoxiami_home', name: '小虾米居', region: '中原', x: 40, y: 42, sceneId: 'xiaoxiami_home', roofColor: '#8c3b2c', icon: 'home', fastTravelHub: true },
  { id: 'nanxian_house', name: '南贤居', region: '中原', x: 37, y: 40, sceneId: 'nanxian_house', roofColor: '#5c4b3b', icon: 'sage', fastTravelHub: true },
  { id: 'heluo_inn', name: '河洛客栈', region: '中原', x: 43, y: 40, sceneId: 'heluo_inn', roofColor: '#a6622b', icon: 'inn', fastTravelHub: true },
  { id: 'fuwei_agency', name: '福威镖局', region: '江南', x: 47, y: 45, sceneId: 'fuwei_agency', roofColor: '#3f5a75', icon: 'hall', fastTravelHub: true },
  { id: 'shaolin_temple', name: '少林寺', region: '中原', x: 36, y: 34, sceneId: 'shaolin_temple', roofColor: '#b8762c', icon: 'temple', fastTravelHub: true },
  { id: 'wudang_mountain', name: '武当山', region: '中原', x: 34, y: 41, sceneId: 'wudang_mountain', roofColor: '#48607a', icon: 'temple', fastTravelHub: true },
  { id: 'huashan_sect', name: '华山派', region: '关中', x: 28, y: 34, sceneId: 'huashan_sect', roofColor: '#4f6d7a', icon: 'mountain', fastTravelHub: true },
  { id: 'siguo_cliff', name: '思过崖', region: '关中', x: 25, y: 31, sceneId: 'siguo_cliff', roofColor: '#69727a', icon: 'cave' },
  { id: 'yuelai_inn', name: '悦来客栈', region: '中原', x: 45, y: 34, sceneId: 'yuelai_inn', roofColor: '#9e5d33', icon: 'inn', fastTravelHub: true },
  { id: 'yanziwu', name: '燕子坞', region: '江南', x: 52, y: 48, sceneId: 'yanziwu', roofColor: '#4c6e8a', icon: 'palace', fastTravelHub: true, bookId: 'book_04' },
  { id: 'leigu_mountain', name: '擂鼓山', region: '中原', x: 32, y: 36, sceneId: 'leigu_mountain', roofColor: '#5e6b54', icon: 'mountain', fastTravelHub: true },
  { id: 'yaowang_valley', name: '药王庄', region: '江南', x: 44, y: 50, sceneId: 'yaowang_valley', roofColor: '#3d7a5e', icon: 'garden', fastTravelHub: true },

  // Northern Snowfields
  { id: 'miaorenfeng_home', name: '苗人凤居', region: '北地', x: 41, y: 20, sceneId: 'miaorenfeng_home', roofColor: '#8c693e', icon: 'home', fastTravelHub: true, bookId: 'book_01' },
  { id: 'chuangwang_cave', name: '闯王宝藏', region: '雪山', x: 36, y: 12, sceneId: 'chuangwang_cave', roofColor: '#5f738a', icon: 'cave', bookId: 'book_02' },
  { id: 'tangshi_cave', name: '唐诗山洞', region: '雪山', x: 29, y: 16, sceneId: 'tangshi_cave', roofColor: '#753c34', icon: 'cave', bookId: 'book_03' },
  { id: 'heimu_cliff', name: '黑木崖', region: '北地', x: 49, y: 24, sceneId: 'heimu_cliff', roofColor: '#7d1f22', icon: 'palace', fastTravelHub: true, bookId: 'book_08' },

  // Western Desert & Mountains
  { id: 'gaochang_maze', name: '高昌迷宫', region: '西域', x: 14, y: 28, sceneId: 'gaochang_maze', roofColor: '#9e7a3d', icon: 'cave', bookId: 'book_06' },
  { id: 'hui_tribe', name: '回族部落', region: '西域', x: 12, y: 38, sceneId: 'hui_tribe', roofColor: '#b58d4c', icon: 'tent', fastTravelHub: true, bookId: 'book_09' },
  { id: 'bright_peak', name: '光明顶', region: '西域', x: 18, y: 45, sceneId: 'bright_peak', roofColor: '#a8442a', icon: 'temple', fastTravelHub: true, bookId: 'book_12' },

  // Southwest & Valley
  { id: 'jueqing_valley', name: '绝情谷', region: '西南', x: 26, y: 54, sceneId: 'jueqing_valley', roofColor: '#4e7562', icon: 'garden', fastTravelHub: true, bookId: 'book_10' },
  { id: 'jinshe_cave', name: '金蛇山洞', region: '西南', x: 33, y: 58, sceneId: 'jinshe_cave', roofColor: '#8c7238', icon: 'cave', bookId: 'book_13' },
  { id: 'pili_hall', name: '霹雳堂', region: '江南', x: 49, y: 55, sceneId: 'pili_hall', roofColor: '#7a3b2a', icon: 'hall', fastTravelHub: true },

  // East Sea Islands (accessible by boat!)
  { id: 'taohua_island', name: '桃花岛', region: '东海', x: 66, y: 44, sceneId: 'taohua_island', roofColor: '#c46a7d', icon: 'island', requiresBoat: true, bookId: 'book_05' },
  { id: 'shenlong_island', name: '神龙岛', region: '东海', x: 68, y: 28, sceneId: 'shenlong_island', roofColor: '#356654', icon: 'island', requiresBoat: true, bookId: 'book_07' },
  { id: 'xiake_island', name: '侠客岛', region: '东海', x: 70, y: 60, sceneId: 'xiake_island', roofColor: '#47688a', icon: 'island', requiresBoat: true, bookId: 'book_11' },
  { id: 'binghuo_island', name: '冰火岛', region: '东海', x: 69, y: 14, sceneId: 'binghuo_island', roofColor: '#8c442d', icon: 'island', requiresBoat: true },
  { id: 'yuanyang_island', name: '鸳鸯岛', region: '东海', x: 62, y: 56, sceneId: 'yuanyang_island', roofColor: '#a64d56', icon: 'island', requiresBoat: true, bookId: 'book_14' },

  // Endgame Summit
  { id: 'huashan_summit', name: '华山圣堂', region: '绝顶', x: 26, y: 26, sceneId: 'huashan_summit', roofColor: '#d4a644', icon: 'summit' },
];

export const LOCATION_MAP: Record<string, LocationDef> = Object.fromEntries(LOCATIONS.map((l) => [l.id, l]));

function createIsland(
  grid: Grid,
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
      } else if (dist <= 1.55) {
        grid[y][x] = TILES.WATER;
      }
    }
  }
  if (dockY >= 0 && dockY < OVERWORLD_SIZE && dockX >= 0 && dockX < OVERWORLD_SIZE) {
    carveRoad(grid, dockX, dockY, cx, cy);
    grid[dockY][dockX] = TILES.DOCK;
    if (dockX - 1 >= 0 && grid[dockY][dockX - 1] !== TILES.DOCK && grid[dockY][dockX - 1] !== TILES.LANDMARK) {
      grid[dockY][dockX - 1] = TILES.WATER;
    }
  }
}

function isWater(tile: TileId | undefined): boolean {
  return tile === TILES.WATER || tile === TILES.DEEP_WATER;
}

function placeMainlandDock(
  grid: Grid,
  startX: number,
  y: number,
  connectToX: number,
  connectToY: number
): void {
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
  carveRoad(grid, dockX, y, connectToX, connectToY);
  grid[y][dockX] = TILES.DOCK;
}

function getBiomeFallbackTile(loc: LocationDef): TileId {
  if (loc.region === '北地' || loc.region === '雪山' || loc.id === 'binghuo_island') return TILES.SNOW;
  if (loc.region === '西域') return TILES.DESERT;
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

export function buildOverworldGrid(): Grid {
  const grid = Array.from({ length: OVERWORLD_SIZE }, () => new Uint8Array(OVERWORLD_SIZE));

  for (let y = 0; y < OVERWORLD_SIZE; y++) {
    for (let x = 0; x < OVERWORLD_SIZE; x++) {
      const n = smoothNoise(x, y, 9, 1996);
      const detail = smoothNoise(x, y, 3.5, 4242);

      // East Sea coastline with organic bays and shallow shoals
      const coastX = 56 + Math.sin(y / 9) * 3.2 + (n - 0.5) * 4;
      if (x > coastX) {
        grid[y][x] = x > coastX + 4 ? TILES.DEEP_WATER : TILES.WATER;
        continue;
      }

      // Outer border mountains
      if (x <= 1 || y <= 1 || y >= OVERWORLD_SIZE - 2) {
        grid[y][x] = TILES.MOUNTAIN;
        continue;
      }

      // Northern Snowfields with softer feathered transition band
      const snowLine = 22.5 + (n - 0.5) * 6 + (detail - 0.5) * 2.5;
      if (y < snowLine) {
        const edgeBand = snowLine - y;
        if (edgeBand < 2.2 && detail < 0.42) {
          grid[y][x] = n > 0.55 ? TILES.FOREST : TILES.GRASS;
        } else {
          grid[y][x] = detail > 0.78 ? TILES.MOUNTAIN : edgeBand < 1.2 && detail > 0.62 ? TILES.FOREST : TILES.SNOW;
        }
        continue;
      }

      // Western Desert with softer feathered transition band
      const desertEdge = 21.5 + (n - 0.5) * 6 + (detail - 0.5) * 2.4;
      if (x < desertEdge && y >= 21 && y <= 51) {
        const edgeBand = desertEdge - x;
        if (y > 48 && detail < 0.55) {
          grid[y][x] = TILES.GRASS;
        } else if (edgeBand < 2.0 && detail < 0.45) {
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
        grid[y][x] = y > 44 ? TILES.BAMBOO : TILES.FOREST;
      } else {
        grid[y][x] = TILES.GRASS;
      }
    }
  }

  // Yellow River & Yangtze-inspired scenic rivers (4-way orthogonally connected so bends never break)
  let prevRy: number | null = null;
  let prevYz: number | null = null;
  for (let x = 22; x < 60; x++) {
    const ry = Math.round(30 + Math.sin(x / 6) * 2);
    if (prevRy !== null && prevRy !== ry && grid[prevRy][x] !== TILES.DEEP_WATER) {
      grid[prevRy][x] = TILES.WATER;
    }
    if (grid[ry][x] !== TILES.DEEP_WATER) grid[ry][x] = TILES.WATER;
    prevRy = ry;

    const yz = Math.round(46 + Math.cos(x / 7) * 2);
    if (prevYz !== null && prevYz !== yz && grid[prevYz][x] !== TILES.DEEP_WATER) {
      grid[prevYz][x] = TILES.WATER;
    }
    if (grid[yz][x] !== TILES.DEEP_WATER) grid[yz][x] = TILES.WATER;
    prevYz = yz;
  }

  // Taihu Lake (太湖) surrounding Gusu Yanziwu (燕子坞) as a scenic Jiangnan lake-island
  for (let ly = 46; ly <= 49; ly++) {
    for (let lx = 49; lx <= 53; lx++) {
      if (lx === 49 && (ly === 46 || ly === 49)) continue;
      if (grid[ly][lx] !== TILES.DEEP_WATER) grid[ly][lx] = TILES.WATER;
    }
  }
  // Lush garden isle at the heart of Taihu Lake for Yanziwu (2x2 footprint: 51..52, 47..48)
  grid[47][51] = TILES.FLOWER;
  grid[47][52] = TILES.GRASS;
  grid[48][51] = TILES.FLOWER;
  grid[48][52] = TILES.GRASS;

  // East Sea Islands (each with shoals, open dock, and carved approach path)
  createIsland(grid, 66, 44, 3, 3, 63, 44, TILES.FLOWER); // 桃花岛
  createIsland(grid, 68, 28, 3, 3, 65, 28, TILES.BAMBOO); // 神龙岛
  createIsland(grid, 70, 60, 3, 3, 67, 60, TILES.GRASS); // 侠客岛
  createIsland(grid, 69, 14, 3, 3, 66, 14, TILES.SNOW); // 冰火岛
  createIsland(grid, 62, 56, 3, 3, 59, 56, TILES.GRASS); // 鸳鸯岛

  // Major roads connecting landmarks & bridges over rivers
  const roadPairs = [
    ['xiaoxiami_home', 'nanxian_house'],
    ['xiaoxiami_home', 'heluo_inn'],
    ['nanxian_house', 'wudang_mountain'],
    ['nanxian_house', 'shaolin_temple'],
    ['heluo_inn', 'yuelai_inn'],
    ['heluo_inn', 'fuwei_agency'],
    ['fuwei_agency', 'yanziwu'],
    ['pili_hall', 'yanziwu'],
    ['fuwei_agency', 'yaowang_valley'],
    ['yaowang_valley', 'jinshe_cave'],
    ['jinshe_cave', 'jueqing_valley'],
    ['wudang_mountain', 'huashan_sect'],
    ['huashan_sect', 'siguo_cliff'],
    ['huashan_sect', 'huashan_summit'],
    ['shaolin_temple', 'leigu_mountain'],
    ['yuelai_inn', 'miaorenfeng_home'],
    ['miaorenfeng_home', 'chuangwang_cave'],
    ['miaorenfeng_home', 'heimu_cliff'],
    ['miaorenfeng_home', 'tangshi_cave'],
    ['huashan_sect', 'gaochang_maze'],
    ['gaochang_maze', 'hui_tribe'],
    ['hui_tribe', 'bright_peak'],
    ['bright_peak', 'jueqing_valley'],
  ];

  for (const [aId, bId] of roadPairs) {
    const a = LOCATION_MAP[aId];
    const b = LOCATION_MAP[bId];
    if (a && b) carveRoad(grid, a.x, a.y, b.x, b.y);
  }

  // Three mainland harbors placed directly on the East Sea coastline & wired to road network
  placeMainlandDock(grid, 53, 28, 49, 24);
  placeMainlandDock(grid, 53, 44, 52, 48);
  placeMainlandDock(grid, 52, 56, 49, 55);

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

    // Ensure all 4 tiles in the 2x2 footprint are walkable land
    for (const dx of [0, -1]) {
      for (const dy of [0, -1]) {
        const nx = loc.x + dx;
        const ny = loc.y + dy;
        if (nx < 0 || ny < 0 || nx >= OVERWORLD_SIZE || ny >= OVERWORLD_SIZE) continue;
        if (!WALKABLE_LAND.has(grid[ny][nx])) {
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

  // Stamp all landmark center tiles last
  for (const loc of LOCATIONS) {
    grid[loc.y][loc.x] = TILES.LANDMARK;
  }

  return grid;
}

export const OVERWORLD_GRID: Grid = buildOverworldGrid();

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

export function getRegionAt(x: number, y: number): string {
  if (x >= 58) return '东海群岛';
  if (y < 23) return '北地雪域';
  if (x < 22 && y >= 22 && y <= 50) return '西域大漠';
  if (y > 46) return '江南西南';
  return '中原武林';
}
