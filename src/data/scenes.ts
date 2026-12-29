import type { Grid, SceneDef, TileId } from '../types.ts';
import { TILES } from '../core/constants.ts';

function createRoom(
  width: number,
  height: number,
  floorTile: TileId = TILES.WOOD_FLOOR,
  wallTile: TileId = TILES.WALL,
  yardFloor: TileId | null = null
): Grid {
  const grid = Array.from({ length: height }, () => new Uint8Array(width));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        grid[y][x] = wallTile;
      } else {
        grid[y][x] = floorTile;
      }
    }
  }
  if (yardFloor !== null) {
    for (let y = 1; y < Math.floor(height * 0.48); y++) {
      for (let x = 1; x < width - 1; x++) {
        grid[y][x] = yardFloor;
      }
    }
  }
  // Standard exit portal at south center
  const ex = Math.floor(width / 2);
  grid[height - 1][ex] = TILES.PORTAL;
  grid[height - 2][ex] = TILES.ROAD;
  return grid;
}

function addPillars(grid: Grid, coords: [number, number][]): void {
  for (const [x, y] of coords) {
    if (grid[y] && grid[y][x] !== undefined) grid[y][x] = TILES.PILLAR;
  }
}

function addProps(grid: Grid, tile: TileId, coords: [number, number][]): void {
  for (const [x, y] of coords) {
    if (grid[y] && grid[y][x] !== undefined) grid[y][x] = tile;
  }
}

export function buildScenes(): Record<string, SceneDef> {
  const scenes: Record<string, SceneDef> = {};

  // 1. 小虾米居 (Starter Home)
  {
    const g = createRoom(14, 14, TILES.WOOD_FLOOR, TILES.WALL);
    addProps(g, TILES.BED, [[2, 2], [3, 2]]);
    addProps(g, TILES.ALTAR, [[7, 2]]);
    scenes.xiaoxiami_home = {
      id: 'xiaoxiami_home',
      name: 'loc.xiaoxiami_home.name',
      width: 14, height: 14,
      spawn: { x: 7, y: 9 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_home_starter', x: 10, y: 3, silver: 150, items: [{ id: 'zhixue_cao', qty: 3 }, { id: 'xiaohuan_dan', qty: 2 }, { id: 'manual_huashan_sword', qty: 1 }], moralityDelta: 0, label: 'chest.chest_home_starter.label', owner: 'unowned', stealing: false },
      ],
      npcs: [
        { id: 'npc_home_altar', name: 'npc.npc_home_altar.name', profile: 'stone_statue', x: 7, y: 3, eventId: 'home_rest_event' },
      ],
    };
  }

  // 2. 南贤居
  {
    const g = createRoom(14, 14, TILES.WOOD_FLOOR, TILES.WALL, TILES.BAMBOO);
    addProps(g, TILES.STONE_FLOOR, [[5, 3], [6, 3], [7, 3], [8, 3], [6, 4], [7, 4]]);
    scenes.nanxian_house = {
      id: 'nanxian_house',
      name: 'loc.nanxian_house.name',
      width: 14, height: 14,
      spawn: { x: 7, y: 11 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_nanxian', x: 11, y: 9, silver: 100, items: [{ id: 'yuzhen_san', qty: 2 }], moralityDelta: -2, label: 'chest.chest_nanxian.label', owner: 'civilian', stealing: true, unlockFlag: 'nanxian_met' },
      ],
      npcs: [
        { id: 'npc_nanxian', name: 'char.nanxian.name', profile: 'nanxian', x: 7, y: 4, eventId: 'nanxian_talk' },
      ],
    };
  }

  // 3. 河洛客栈
  {
    const g = createRoom(16, 14, TILES.WOOD_FLOOR, TILES.WALL);
    addPillars(g, [[4, 4], [11, 4], [4, 9], [11, 9]]);
    scenes.heluo_inn = {
      id: 'heluo_inn',
      name: 'loc.heluo_inn.name',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_heluo', x: 13, y: 2, silver: 120, items: [{ id: 'feihuang_shi', qty: 8 }, { id: 'qingbu_robe', qty: 1 }], moralityDelta: -2, label: 'chest.chest_heluo.label', owner: 'civilian', stealing: true },
      ],
      npcs: [
        { id: 'npc_heluo_innkeeper', name: 'char.innkeeper.name', profile: 'innkeeper', x: 8, y: 3, eventId: 'inn_rest_heluo' },
        { id: 'npc_heluo_hufei', name: 'char.hu_fei.name', companionId: 'hu_fei', x: 4, y: 6, eventId: 'recruit_hu_fei' },
        { id: 'npc_heluo_sparrer', name: 'npc.npc_heluo_sparrer.name', enemyProfile: 'inn_sparrer', x: 12, y: 6, eventId: 'sparring_heluo' },
        { id: 'npc_hong_qigong', name: 'char.hong_qigong.name', enemyProfile: 'hong_qigong', x: 13, y: 9, eventId: 'hong_qigong_trial' },
      ],
    };
  }

  // 4. 福威镖局
  {
    const g = createRoom(16, 14, TILES.STONE_FLOOR, TILES.WALL);
    addPillars(g, [[3, 4], [12, 4]]);
    scenes.fuwei_agency = {
      id: 'fuwei_agency',
      name: 'loc.fuwei_agency.name',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_fuwei_bixie', x: 13, y: 3, silver: 180, items: [{ id: 'manual_bixie', qty: 1 }], moralityDelta: -4, label: 'chest.chest_fuwei_bixie.label', owner: 'civilian', stealing: true, unlockFlag: 'fuwei_done', lockedUntilUnlocked: true },
      ],
      npcs: [
        { id: 'npc_lin_pingzhi', name: 'char.lin_pingzhi.name', profile: 'lin_pingzhi', x: 8, y: 5, eventId: 'fuwei_event' },
      ],
    };
  }

  // 5. 少林寺
  {
    const g = createRoom(18, 16, TILES.STONE_FLOOR, TILES.WALL);
    addPillars(g, [[5, 4], [12, 4], [5, 10], [12, 10]]);
    addProps(g, TILES.ALTAR, [[9, 2]]);
    scenes.shaolin_temple = {
      id: 'shaolin_temple',
      name: 'char.monk_guide.title',
      width: 18, height: 16,
      spawn: { x: 9, y: 13 },
      exit: { x: 9, y: 15 },
      grid: g,
      chests: [
        { id: 'chest_shaolin', x: 2, y: 3, silver: 0, items: [{ id: 'jiuhua_pill', qty: 2 }, { id: 'xiaohuan_dan', qty: 4 }], moralityDelta: -3, label: 'chest.chest_shaolin.label', owner: 'sect', stealing: true, unlockFlag: 'shaolin_spar_won', unlockCompanionId: 'xu_zhu' },
      ],
      npcs: [
        { id: 'npc_shaolin_monk', name: 'char.monk_guide.name', profile: 'monk_guide', x: 9, y: 5, eventId: 'shaolin_event' },
        { id: 'npc_xuzhu', name: 'char.xu_zhu.name', companionId: 'xu_zhu', x: 5, y: 7, eventId: 'recruit_xuzhu' },
        { id: 'npc_saodi_monk', name: 'char.saodi_monk.name', enemyProfile: 'saodi_monk', x: 13, y: 7, eventId: 'saodi_spar_event' },
      ],
    };
  }

  // 6. 武当山
  {
    const g = createRoom(16, 16, TILES.STONE_FLOOR, TILES.WALL);
    addProps(g, TILES.ALTAR, [[8, 2]]);
    addPillars(g, [[4, 5], [12, 5]]);
    scenes.wudang_mountain = {
      id: 'wudang_mountain',
      name: 'loc.wudang_mountain.name',
      width: 16, height: 16,
      spawn: { x: 8, y: 13 },
      exit: { x: 8, y: 15 },
      grid: g,
      chests: [
        { id: 'chest_wudang', x: 13, y: 3, silver: 120, items: [{ id: 'manual_taiji_sword', qty: 1 }, { id: 'manual_wudang_sword', qty: 1 }], moralityDelta: -2, label: 'chest.chest_wudang.label', owner: 'sect', stealing: true, unlockFlag: 'wudang_spar_won', lockedUntilUnlocked: true },
      ],
      npcs: [
        { id: 'npc_zhang_sanfeng', name: 'char.zhang_sanfeng.name', enemyProfile: 'zhang_sanfeng', x: 8, y: 5, eventId: 'wudang_event' },
      ],
    };
  }

  // 7. 华山派
  {
    const g = createRoom(16, 14, TILES.STONE_FLOOR, TILES.WALL, TILES.GRASS);
    scenes.huashan_sect = {
      id: 'huashan_sect',
      name: 'char.huashan_disciple.title',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_huashan', x: 2, y: 2, silver: 160, items: [{ id: 'yuzhen_san', qty: 3 }, { id: 'suozi_armor', qty: 1 }], moralityDelta: -2, label: 'chest.chest_huashan.label', owner: 'sect', stealing: true, unlockFlag: 'recruited_linghu', unlockCompanionId: 'linghu_chong' },
      ],
      npcs: [
        { id: 'npc_huashan_guide', name: 'char.huashan_disciple.name', profile: 'huashan_disciple', x: 8, y: 5, eventId: 'huashan_sect_event' },
      ],
    };
  }

  // 8. 思过崖
  {
    const g = createRoom(14, 14, TILES.STONE_FLOOR, TILES.MOUNTAIN);
    scenes.siguo_cliff = {
      id: 'siguo_cliff',
      name: 'loc.siguo_cliff.name',
      width: 14, height: 14,
      spawn: { x: 7, y: 11 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [],
      npcs: [
        { id: 'npc_linghu', name: 'char.linghu_chong.name', companionId: 'linghu_chong', x: 5, y: 5, eventId: 'recruit_linghu' },
        { id: 'npc_feng_qingyang', name: 'char.feng_qingyang.name', enemyProfile: 'feng_qingyang', x: 9, y: 4, eventId: 'feng_qingyang_event' },
      ],
    };
  }

  // 9. 悦来客栈
  {
    const g = createRoom(16, 14, TILES.WOOD_FLOOR, TILES.WALL);
    scenes.yuelai_inn = {
      id: 'yuelai_inn',
      name: 'loc.yuelai_inn.name',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [],
      npcs: [
        { id: 'npc_yuelai_inn', name: 'char.innkeeper.name', profile: 'innkeeper', x: 8, y: 3, eventId: 'inn_rest_yuelai' },
        { id: 'npc_tian_boguang', name: 'char.tian_boguang.name', companionId: 'tian_boguang', x: 12, y: 6, eventId: 'recruit_tian_boguang' },
        { id: 'npc_duan_yu', name: 'char.duan_yu.name', companionId: 'duan_yu', x: 4, y: 6, eventId: 'recruit_duan_yu' },
      ],
    };
  }

  // 10. 燕子坞 (Book 04 天龙八部)
  {
    const g = createRoom(18, 16, TILES.WOOD_FLOOR, TILES.WALL, TILES.WATER);
    addProps(g, TILES.BRIDGE, [[8, 6], [9, 6], [8, 7], [9, 7], [8, 5], [9, 5], [8, 4], [9, 4]]);
    addProps(g, TILES.STONE_FLOOR, [[6, 2], [7, 2], [8, 2], [9, 2], [10, 2], [11, 2], [6, 3], [7, 3], [8, 3], [9, 3], [10, 3], [11, 3]]);
    scenes.yanziwu = {
      id: 'yanziwu',
      name: 'loc.yanziwu.name',
      width: 18, height: 16,
      spawn: { x: 9, y: 13 },
      exit: { x: 9, y: 15 },
      grid: g,
      chests: [
        { id: 'chest_yanziwu', x: 14, y: 11, silver: 240, items: [{ id: 'manual_beiming', qty: 1 }, { id: 'ezui_jian', qty: 1 }, { id: 'jinlv_armor', qty: 1 }], moralityDelta: 0, label: 'chest.chest_yanziwu.label', owner: 'villain', stealing: false, unlockFlag: 'book_04_done', lockedUntilUnlocked: true },
      ],
      npcs: [
        { id: 'npc_murong_fu', name: 'char.murong_fu.name', enemyProfile: 'murong_fu', x: 9, y: 3, eventId: 'book_04_event' },
        { id: 'npc_wang_yuyan', name: 'char.wang_yuyan.name', companionId: 'wang_yuyan', x: 4, y: 10, eventId: 'recruit_wang_yuyan' },
      ],
    };
  }

  // 11. 擂鼓山
  {
    const g = createRoom(14, 14, TILES.GRASS, TILES.MOUNTAIN);
    addProps(g, TILES.STONE_FLOOR, [[6, 6], [7, 6], [6, 7], [7, 7]]);
    scenes.leigu_mountain = {
      id: 'leigu_mountain',
      name: 'loc.leigu_mountain.name',
      width: 14, height: 14,
      spawn: { x: 7, y: 11 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_leigu', x: 3, y: 3, silver: 0, items: [{ id: 'manual_tianshan_liuyang', qty: 1 }], moralityDelta: -2, label: 'chest.chest_leigu.label', owner: 'sect', stealing: true, unlockFlag: 'leigu_done', lockedUntilUnlocked: true },
      ],
      npcs: [
        { id: 'npc_su_xinghe', name: 'char.su_xinghe.name', profile: 'su_xinghe', x: 7, y: 5, eventId: 'leigu_event' },
      ],
    };
  }

  // 12. 药王庄
  {
    const g = createRoom(14, 14, TILES.FLOWER, TILES.WALL);
    addProps(g, TILES.WOOD_FLOOR, [[5, 3], [6, 3], [7, 3], [8, 3], [5, 4], [6, 4], [7, 4], [8, 4]]);
    scenes.yaowang_valley = {
      id: 'yaowang_valley',
      name: 'loc.yaowang_valley.name',
      width: 14, height: 14,
      spawn: { x: 7, y: 11 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_yaowang', x: 11, y: 4, silver: 0, items: [{ id: 'manual_healing', qty: 1 }, { id: 'manual_detox_art', qty: 1 }, { id: 'jiedu_san', qty: 4 }], moralityDelta: -2, label: 'chest.chest_yaowang.label', owner: 'civilian', stealing: true, unlockFlag: 'recruited_cheng_lingsu', unlockCompanionId: 'cheng_lingsu' },
      ],
      npcs: [
        { id: 'npc_cheng_lingsu', name: 'char.cheng_lingsu.name', companionId: 'cheng_lingsu', x: 7, y: 4, eventId: 'recruit_cheng_lingsu' },
      ],
    };
  }

  // 13. 苗人凤居 (Book 01 飞狐外传)
  {
    const g = createRoom(16, 14, TILES.WOOD_FLOOR, TILES.WALL, TILES.SNOW);
    scenes.miaorenfeng_home = {
      id: 'miaorenfeng_home',
      name: 'loc.miaorenfeng_home.name',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_miao', x: 13, y: 8, silver: 150, items: [{ id: 'manual_hujia', qty: 1 }, { id: 'manual_miaojia_sword', qty: 1 }], moralityDelta: -2, label: 'chest.chest_miao.label', owner: 'civilian', stealing: true, unlockFlag: 'book_01_done' },
      ],
      npcs: [
        { id: 'npc_miao_renfeng', name: 'char.miao_renfeng.name', enemyProfile: 'miao_renfeng', x: 8, y: 5, eventId: 'book_01_event' },
      ],
    };
  }

  // 14. 闯王宝藏 (Book 02 雪山飞狐)
  {
    const g = createRoom(16, 14, TILES.SNOW, TILES.MOUNTAIN);
    addProps(g, TILES.STONE_FLOOR, [[6, 4], [7, 4], [8, 4], [9, 4], [6, 5], [7, 5], [8, 5], [9, 5]]);
    scenes.chuangwang_cave = {
      id: 'chuangwang_cave',
      name: 'loc.chuangwang_cave.name',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_chuangwang', x: 3, y: 3, silver: 600, items: [{ id: 'wucan_cloth', qty: 1 }, { id: 'shengsheng_pill', qty: 2 }], moralityDelta: 0, label: 'chest.chest_chuangwang.label', owner: 'cave', stealing: false },
      ],
      npcs: [
        { id: 'npc_tian_guinong', name: 'char.tian_guinong.name', enemyProfile: 'tian_guinong', x: 8, y: 4, eventId: 'book_02_event' },
      ],
    };
  }

  // 15. 唐诗山洞 (Book 03 连城诀)
  {
    const g = createRoom(16, 14, TILES.STONE_FLOOR, TILES.MOUNTAIN);
    scenes.tangshi_cave = {
      id: 'tangshi_cave',
      name: 'loc.tangshi_cave.name',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_tangshi', x: 13, y: 3, silver: 400, items: [{ id: 'xuedao', qty: 1 }, { id: 'heiyu_ointment', qty: 1 }, { id: 'manual_shenzhao', qty: 1 }], moralityDelta: 0, label: 'chest.chest_tangshi.label', owner: 'cave', stealing: false, unlockFlag: 'book_03_done', lockedUntilUnlocked: true },
      ],
      npcs: [
        { id: 'npc_xuedao', name: 'char.xuedao_laozu.name', enemyProfile: 'xuedao_laozu', x: 8, y: 4, eventId: 'book_03_event' },
        { id: 'npc_di_yun', name: 'char.di_yun.name', companionId: 'di_yun', x: 5, y: 6, eventId: 'recruit_di_yun' },
      ],
    };
  }

  // 16. 黑木崖 (Book 08 笑傲江湖)
  {
    const g = createRoom(18, 16, TILES.STONE_FLOOR, TILES.WALL);
    addProps(g, TILES.ALTAR, [[9, 2]]);
    addPillars(g, [[4, 4], [13, 4], [4, 9], [13, 9]]);
    scenes.heimu_cliff = {
      id: 'heimu_cliff',
      name: 'loc.heimu_cliff.name',
      width: 18, height: 16,
      spawn: { x: 9, y: 13 },
      exit: { x: 9, y: 15 },
      grid: g,
      chests: [
        { id: 'chest_heimu', x: 15, y: 3, silver: 350, items: [{ id: 'manual_sunflower', qty: 1 }], moralityDelta: 0, label: 'chest.chest_heimu.label', owner: 'villain', stealing: false, unlockFlag: 'book_08_done', lockedUntilUnlocked: true },
        { id: 'chest_heimu_secret', x: 2, y: 3, silver: 260, items: [{ id: 'manual_xixing', qty: 1 }], moralityDelta: 0, label: 'chest.chest_heimu_secret.label', owner: 'villain', stealing: false, unlockFlag: 'book_08_done', lockedUntilUnlocked: true },
      ],
      npcs: [
        { id: 'npc_dongfang', name: 'char.dongfang_bubai.name', enemyProfile: 'dongfang_bubai', x: 9, y: 4, eventId: 'book_08_event' },
      ],
    };
  }

  // 17. 高昌迷宫 (Book 06 白马啸西风)
  {
    const g = createRoom(16, 14, TILES.DESERT, TILES.MOUNTAIN);
    addProps(g, TILES.STONE_FLOOR, [[6, 3], [7, 3], [8, 3], [9, 3], [7, 4], [8, 4]]);
    scenes.gaochang_maze = {
      id: 'gaochang_maze',
      name: 'loc.gaochang_maze.name',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_gaochang', x: 2, y: 4, silver: 380, items: [{ id: 'goat_scroll', qty: 1 }, { id: 'jiuhua_pill', qty: 2 }, { id: 'epi_armor', qty: 1 }], moralityDelta: 0, label: 'chest.chest_gaochang.label', owner: 'cave', stealing: false },
      ],
      npcs: [
        { id: 'npc_gaochang_guard', name: 'char.gaochang_guardian.name', enemyProfile: 'gaochang_guardian', x: 8, y: 4, eventId: 'book_06_event' },
      ],
    };
  }

  // 18. 回族部落 (Book 09 书剑恩仇录)
  {
    const g = createRoom(16, 14, TILES.DESERT, TILES.WALL);
    addProps(g, TILES.GRASS, [[5, 3], [6, 3], [7, 3], [8, 3], [9, 3], [10, 3], [6, 4], [7, 4], [8, 4], [9, 4]]);
    scenes.hui_tribe = {
      id: 'hui_tribe',
      name: 'loc.hui_tribe.name',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_hui', x: 13, y: 3, silver: 220, items: [{ id: 'tianwang_pill', qty: 1 }], moralityDelta: -2, label: 'chest.chest_hui.label', owner: 'civilian', stealing: true, unlockFlag: 'book_09_done' },
      ],
      npcs: [
        { id: 'npc_kasli', name: 'char.kasli.name', profile: 'kasli', x: 8, y: 4, eventId: 'book_09_event' },
      ],
    };
  }

  // 19. 光明顶 (Book 12 倚天屠龙记)
  {
    const g = createRoom(18, 16, TILES.STONE_FLOOR, TILES.MOUNTAIN);
    addProps(g, TILES.ALTAR, [[9, 2]]);
    scenes.bright_peak = {
      id: 'bright_peak',
      name: 'loc.bright_peak.name',
      width: 18, height: 16,
      spawn: { x: 9, y: 13 },
      exit: { x: 9, y: 15 },
      grid: g,
      chests: [
        { id: 'chest_bright_peak', x: 2, y: 3, silver: 300, items: [{ id: 'manual_qiankun', qty: 1 }], moralityDelta: -3, label: 'chest.chest_bright_peak.label', owner: 'sect', stealing: true, unlockFlag: 'book_12_done', unlockCompanionId: 'zhang_wuji', lockedUntilUnlocked: true },
      ],
      npcs: [
        { id: 'npc_cheng_kun', name: 'char.cheng_kun.name', enemyProfile: 'cheng_kun', x: 9, y: 4, eventId: 'book_12_event' },
        { id: 'npc_zhang_wuji', name: 'char.zhang_wuji.name', companionId: 'zhang_wuji', x: 5, y: 8, eventId: 'recruit_zhang_wuji' },
      ],
    };
  }

  // 20. 绝情谷 (Book 10 神雕侠侣)
  {
    const g = createRoom(16, 14, TILES.FLOWER, TILES.MOUNTAIN);
    addProps(g, TILES.WOOD_FLOOR, [[6, 4], [7, 4], [8, 4], [9, 4]]);
    scenes.jueqing_valley = {
      id: 'jueqing_valley',
      name: 'loc.jueqing_valley.name',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_jueqing', x: 3, y: 3, silver: 0, items: [{ id: 'duanchang_herb', qty: 1 }, { id: 'jinsi_vest', qty: 1 }], moralityDelta: 0, label: 'chest.chest_jueqing.label', owner: 'unowned', stealing: false },
        { id: 'chest_jueqing_swords', x: 12, y: 3, silver: 0, items: [{ id: 'junzi_jian', qty: 1 }, { id: 'shunv_jian', qty: 1 }, { id: 'manual_anran_palm', qty: 1 }, { id: 'manual_yunv_sword', qty: 1 }, { id: 'manual_yunv_heart', qty: 1 }], moralityDelta: -3, label: 'chest.chest_jueqing_swords.label', owner: 'sect', stealing: true, unlockFlag: 'book_10_done', unlockCompanionId: 'xiao_longnv', lockedUntilUnlocked: true },
      ],
      npcs: [
        { id: 'npc_xiaolongnv', name: 'char.xiao_longnv.name', companionId: 'xiao_longnv', x: 8, y: 5, eventId: 'book_10_event' },
      ],
    };
  }

  // 21. 金蛇山洞 (Book 13 碧血剑)
  {
    const g = createRoom(14, 14, TILES.STONE_FLOOR, TILES.MOUNTAIN);
    scenes.jinshe_cave = {
      id: 'jinshe_cave',
      name: 'loc.jinshe_cave.name',
      width: 14, height: 14,
      spawn: { x: 7, y: 11 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_jinshe', x: 11, y: 3, silver: 280, items: [{ id: 'jinshe_jian', qty: 1 }, { id: 'manual_jinshe', qty: 1 }], moralityDelta: 0, label: 'chest.chest_jinshe.label', owner: 'cave', stealing: false },
      ],
      npcs: [
        { id: 'npc_yuan_chengzhi', name: 'char.yuan_chengzhi.name', companionId: 'yuan_chengzhi', enemyProfile: 'yuan_chengzhi', x: 7, y: 4, eventId: 'book_13_event' },
      ],
    };
  }

  // 22. 霹雳堂
  {
    const g = createRoom(14, 14, TILES.STONE_FLOOR, TILES.WALL);
    scenes.pili_hall = {
      id: 'pili_hall',
      name: 'loc.pili_hall.name',
      width: 14, height: 14,
      spawn: { x: 7, y: 11 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_pili', x: 11, y: 3, silver: 150, items: [{ id: 'pili_bomb', qty: 6 }, { id: 'hansha_sheying', qty: 4 }], moralityDelta: -2, label: 'chest.chest_pili.label', owner: 'sect', stealing: true, unlockFlag: 'pili_done' },
      ],
      npcs: [
        { id: 'npc_pili_master', name: 'char.pili_master.name', profile: 'pili_master', x: 7, y: 4, eventId: 'pili_event' },
      ],
    };
  }

  // 23. 桃花岛 (Book 05 射雕英雄传)
  {
    const g = createRoom(16, 14, TILES.FLOWER, TILES.WATER);
    addProps(g, TILES.DOCK, [[8, 13], [8, 12]]);
    addProps(g, TILES.PORTAL, [[8, 13]]);
    scenes.taohua_island = {
      id: 'taohua_island',
      name: 'loc.taohua_island.name',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_taohua', x: 3, y: 3, silver: 0, items: [{ id: 'manual_dragon_palm', qty: 1 }, { id: 'manual_dog_beating', qty: 1 }, { id: 'jiuhua_pill', qty: 3 }], moralityDelta: -3, label: 'chest.chest_taohua.label', owner: 'sect', stealing: true, unlockFlag: 'book_05_done', unlockCompanionId: 'huang_rong', lockedUntilUnlocked: true },
      ],
      npcs: [
        { id: 'npc_guo_jing', name: 'char.guo_jing.name', companionId: 'guo_jing', x: 5, y: 5, eventId: 'book_05_event' },
        { id: 'npc_huang_rong', name: 'char.huang_rong.name', companionId: 'huang_rong', x: 9, y: 5, eventId: 'recruit_huang_rong' },
        { id: 'npc_zhou_botong', name: 'char.zhou_botong.name', profile: 'zhou_botong', x: 4, y: 9, eventId: 'zuoyou_event' },
        { id: 'npc_huang_yaoshi', name: 'char.huang_yaoshi.name', enemyProfile: 'huang_yaoshi', x: 8, y: 3, eventId: 'huang_yaoshi_trial' },
      ],
    };
  }

  // 24. 神龙岛 (Book 07 鹿鼎记)
  {
    const g = createRoom(16, 14, TILES.BAMBOO, TILES.WATER);
    addProps(g, TILES.PORTAL, [[8, 13]]);
    scenes.shenlong_island = {
      id: 'shenlong_island',
      name: 'loc.shenlong_island.name',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_shenlong', x: 13, y: 3, silver: 360, items: [{ id: 'bingpo_needle', qty: 6 }, { id: 'manual_poison', qty: 1 }], moralityDelta: 0, label: 'chest.chest_shenlong.label', owner: 'villain', stealing: false },
      ],
      npcs: [
        { id: 'npc_hong_antong', name: 'char.hong_antong.name', enemyProfile: 'hong_antong', x: 8, y: 4, eventId: 'book_07_event' },
      ],
    };
  }

  // 25. 侠客岛 (Book 11 侠客行)
  {
    const g = createRoom(16, 14, TILES.STONE_FLOOR, TILES.WATER);
    addProps(g, TILES.PORTAL, [[8, 13]]);
    scenes.xiake_island = {
      id: 'xiake_island',
      name: 'loc.xiake_island.name',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_xiake', x: 3, y: 3, silver: 500, items: [{ id: 'manual_taixuan', qty: 1 }, { id: 'tianchan_robe', qty: 1 }], moralityDelta: -3, label: 'chest.chest_xiake.label', owner: 'sect', stealing: true, unlockFlag: 'book_11_done', lockedUntilUnlocked: true },
      ],
      npcs: [
        { id: 'npc_longmu', name: 'char.longmu_master.name', enemyProfile: 'longmu_master', x: 8, y: 4, eventId: 'book_11_event' },
      ],
    };
  }

  // 26. 冰火岛
  {
    const g = createRoom(14, 14, TILES.SNOW, TILES.WATER);
    addProps(g, TILES.PORTAL, [[7, 13]]);
    scenes.binghuo_island = {
      id: 'binghuo_island',
      name: 'loc.binghuo_island.name',
      width: 14, height: 14,
      spawn: { x: 7, y: 11 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_binghuo', x: 11, y: 3, silver: 250, items: [{ id: 'tulong_dao', qty: 1 }, { id: 'manual_jiuyang', qty: 1 }], moralityDelta: -2, label: 'chest.chest_binghuo.label', owner: 'civilian', stealing: true, unlockFlag: 'binghuo_reunion_done', lockedUntilUnlocked: true },
      ],
      npcs: [
        { id: 'npc_xie_xun', name: 'char.xie_xun.name', profile: 'xie_xun', x: 7, y: 4, eventId: 'binghuo_event' },
      ],
    };
  }

  // 27. 鸳鸯岛 (Book 14 鸳鸯刀)
  {
    const g = createRoom(14, 14, TILES.GRASS, TILES.WATER);
    addProps(g, TILES.PORTAL, [[7, 13]]);
    scenes.yuanyang_island = {
      id: 'yuanyang_island',
      name: 'loc.yuanyang_island.name',
      width: 14, height: 14,
      spawn: { x: 7, y: 11 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_yuanyang', x: 11, y: 3, silver: 220, items: [{ id: 'jiuhua_pill', qty: 2 }], moralityDelta: -2, label: 'chest.chest_yuanyang.label', owner: 'civilian', stealing: true, unlockFlag: 'book_14_done' },
      ],
      npcs: [
        { id: 'npc_yuanyang', name: 'char.yuanyang_guard.name', enemyProfile: 'yuanyang_guard', x: 7, y: 4, eventId: 'book_14_event' },
      ],
    };
  }

  // 28. 华山圣堂 (Endgame: 华山论剑 + 圣堂)
  {
    const g = createRoom(16, 16, TILES.STONE_FLOOR, TILES.MOUNTAIN);
    addProps(g, TILES.ALTAR, [[8, 3]]);
    addPillars(g, [[4, 5], [12, 5], [4, 10], [12, 10]]);
    scenes.huashan_summit = {
      id: 'huashan_summit',
      name: 'loc.huashan_summit.name',
      width: 16, height: 16,
      spawn: { x: 8, y: 13 },
      exit: { x: 8, y: 15 },
      grid: g,
      chests: [
        { id: 'chest_summit', x: 2, y: 3, silver: 0, items: [{ id: 'tianwang_pill', qty: 3 }], moralityDelta: 0, label: 'chest.chest_summit.label', owner: 'unowned', stealing: false },
      ],
      npcs: [
        { id: 'npc_sacred_door', name: 'char.stone_statue.name', profile: 'stone_statue', x: 8, y: 4, eventId: 'sacred_hall_event' },
      ],
    };
  }

  // 29. 北丑居
  {
    const g = createRoom(14, 14, TILES.WOOD_FLOOR, TILES.WALL, TILES.SNOW);
    addProps(g, TILES.STONE_FLOOR, [[5, 3], [6, 3], [7, 3], [8, 3], [6, 4], [7, 4]]);
    scenes.beichou_house = {
      id: 'beichou_house',
      name: 'loc.beichou_house.name',
      width: 14, height: 14,
      spawn: { x: 7, y: 11 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [],
      npcs: [
        { id: 'npc_beichou', name: 'char.beichou.name', profile: 'beichou', x: 7, y: 4, eventId: 'beichou_talk' },
      ],
    };
  }

  // 30. 大轮寺
  {
    const g = createRoom(16, 14, TILES.STONE_FLOOR, TILES.MOUNTAIN);
    addProps(g, TILES.ALTAR, [[8, 2]]);
    addPillars(g, [[4, 5], [12, 5]]);
    scenes.xueshan_sect = {
      id: 'xueshan_sect',
      name: 'loc.xueshan_sect.name',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_xueshan', x: 12, y: 3, silver: 260, items: [{ id: 'manual_blood_blade', qty: 1 }, { id: 'manual_flame_blade', qty: 1 }, { id: 'heiyu_ointment', qty: 1 }], moralityDelta: -3, label: 'chest.chest_xueshan.label', owner: 'sect', stealing: true, unlockFlag: 'xueshan_spar_won', lockedUntilUnlocked: true },
      ],
      npcs: [
        { id: 'npc_xueshan_guide', name: 'char.monk_guide.name', profile: 'monk_guide', x: 8, y: 5, eventId: 'xueshan_sect_event' },
      ],
    };
  }

  // 31. 摩天崖
  {
    const g = createRoom(14, 14, TILES.STONE_FLOOR, TILES.MOUNTAIN);
    scenes.motian_cliff = {
      id: 'motian_cliff',
      name: 'loc.motian_cliff.name',
      width: 14, height: 14,
      spawn: { x: 7, y: 11 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_motian', x: 11, y: 4, silver: 260, items: [{ id: 'manual_shenzhao', qty: 1 }, { id: 'manual_miaojia_sword', qty: 1 }], moralityDelta: 0, label: 'chest.chest_motian.label', owner: 'cave', stealing: false },
      ],
      npcs: [
        { id: 'npc_motian_stele', name: 'npc.npc_motian_stele.name', profile: 'stone_statue', x: 7, y: 4, eventId: 'motian_cliff_event' },
        { id: 'npc_shi_potian', name: 'char.shi_potian.name', companionId: 'shi_potian', x: 5, y: 6, eventId: 'recruit_shi_potian' },
      ],
    };
  }

  // 32. 神雕剑冢
  {
    const g = createRoom(16, 14, TILES.STONE_FLOOR, TILES.MOUNTAIN);
    addProps(g, TILES.ALTAR, [[8, 3]]);
    scenes.shendiao_cave = {
      id: 'shendiao_cave',
      name: 'loc.shendiao_cave.name',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_shendiao', x: 12, y: 4, silver: 300, items: [{ id: 'manual_xuantie_sword', qty: 1 }, { id: 'jiuhua_pill', qty: 1 }], moralityDelta: 0, label: 'chest.chest_shendiao.label', owner: 'cave', stealing: false, unlockFlag: 'book_10_done', lockedUntilUnlocked: true },
      ],
      npcs: [
        { id: 'npc_shendiao_stele', name: 'npc.npc_shendiao_stele.name', profile: 'stone_statue', x: 8, y: 4, eventId: 'shendiao_cave_event' },
        { id: 'npc_yang_guo', name: 'char.yang_guo.name', companionId: 'yang_guo', x: 6, y: 6, eventId: 'recruit_yang_guo' },
      ],
    };
  }

  // 33. 无量山洞
  {
    const g = createRoom(14, 14, TILES.STONE_FLOOR, TILES.MOUNTAIN, TILES.FLOWER);
    scenes.wuliang_cave = {
      id: 'wuliang_cave',
      name: 'loc.wuliang_cave.name',
      width: 14, height: 14,
      spawn: { x: 7, y: 11 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_wuliang', x: 11, y: 4, silver: 280, items: [{ id: 'manual_tianshan_zhemei', qty: 1 }, { id: 'manual_tianshan_liuyang', qty: 1 }, { id: 'ezui_jian', qty: 1 }], moralityDelta: 0, label: 'chest.chest_wuliang.label', owner: 'cave', stealing: false },
      ],
      npcs: [
        { id: 'npc_wuliang_stele', name: 'npc.npc_wuliang_stele.name', profile: 'stone_statue', x: 7, y: 4, eventId: 'wuliang_cave_event' },
      ],
    };
  }

  // 34. 灵蛇岛
  {
    const g = createRoom(16, 14, TILES.GRASS, TILES.WATER);
    addProps(g, TILES.PORTAL, [[8, 13]]);
    scenes.lingshe_island = {
      id: 'lingshe_island',
      name: 'loc.lingshe_island.name',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_lingshe', x: 12, y: 4, silver: 320, items: [{ id: 'tianwang_pill', qty: 1 }, { id: 'heiyu_ointment', qty: 2 }], moralityDelta: 0, label: 'chest.chest_lingshe.label', owner: 'cave', stealing: false },
      ],
      npcs: [
        { id: 'npc_lingshe_stele', name: 'npc.npc_lingshe_stele.name', profile: 'stone_statue', x: 8, y: 4, eventId: 'lingshe_island_event' },
        { id: 'npc_jinhua_popo', name: 'char.jinhua_popo.name', enemyProfile: 'jinhua_popo', x: 6, y: 6, eventId: 'lingshe_persian_event' },
      ],
    };
  }

  return scenes;
}

export const SCENES: Record<string, SceneDef> = buildScenes();
