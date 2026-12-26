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
      name: '小虾米居',
      width: 14, height: 14,
      spawn: { x: 7, y: 9 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_home_starter', x: 10, y: 3, silver: 150, items: [{ id: 'zhixue_cao', qty: 3 }, { id: 'xiaohuan_dan', qty: 2 }, { id: 'manual_huashan_sword', qty: 1 }], moralityDelta: 0, label: '旧木箱', owner: 'unowned', stealing: false },
      ],
      npcs: [
        { id: 'npc_home_altar', name: '家传木牌', profile: 'stone_statue', x: 7, y: 3, eventId: 'home_rest_event' },
      ],
    };
  }

  // 2. 南贤居
  {
    const g = createRoom(14, 14, TILES.WOOD_FLOOR, TILES.WALL, TILES.BAMBOO);
    addProps(g, TILES.STONE_FLOOR, [[5, 3], [6, 3], [7, 3], [8, 3], [6, 4], [7, 4]]);
    scenes.nanxian_house = {
      id: 'nanxian_house',
      name: '南贤居',
      width: 14, height: 14,
      spawn: { x: 7, y: 11 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_nanxian', x: 11, y: 9, silver: 100, items: [{ id: 'yuzhen_san', qty: 2 }], moralityDelta: -2, label: '竹筐', owner: 'civilian', stealing: true, unlockFlag: 'nanxian_met' },
      ],
      npcs: [
        { id: 'npc_nanxian', name: '南贤', profile: 'nanxian', x: 7, y: 4, eventId: 'nanxian_talk' },
      ],
    };
  }

  // 3. 河洛客栈
  {
    const g = createRoom(16, 14, TILES.WOOD_FLOOR, TILES.WALL);
    addPillars(g, [[4, 4], [11, 4], [4, 9], [11, 9]]);
    scenes.heluo_inn = {
      id: 'heluo_inn',
      name: '河洛客栈',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_heluo', x: 13, y: 2, silver: 120, items: [{ id: 'feihuang_shi', qty: 8 }], moralityDelta: -2, label: '柜台暗格', owner: 'civilian', stealing: true },
      ],
      npcs: [
        { id: 'npc_heluo_innkeeper', name: '店小二', profile: 'innkeeper', x: 8, y: 3, eventId: 'inn_rest_heluo' },
        { id: 'npc_heluo_hufei', name: '胡斐', companionId: 'hu_fei', x: 4, y: 6, eventId: 'recruit_hu_fei' },
        { id: 'npc_heluo_sparrer', name: '切磋豪客', enemyProfile: 'inn_sparrer', x: 12, y: 6, eventId: 'sparring_heluo' },
        { id: 'npc_hong_qigong', name: '洪七公', enemyProfile: 'hong_qigong', x: 13, y: 9, eventId: 'hong_qigong_trial' },
      ],
    };
  }

  // 4. 福威镖局
  {
    const g = createRoom(16, 14, TILES.STONE_FLOOR, TILES.WALL);
    addPillars(g, [[3, 4], [12, 4]]);
    scenes.fuwei_agency = {
      id: 'fuwei_agency',
      name: '福威镖局',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_fuwei_bixie', x: 13, y: 3, silver: 180, items: [{ id: 'manual_bixie', qty: 1 }], moralityDelta: -4, label: '祖屋暗匣', owner: 'civilian', stealing: true, unlockFlag: 'fuwei_done' },
      ],
      npcs: [
        { id: 'npc_lin_pingzhi', name: '林平之', profile: 'lin_pingzhi', x: 8, y: 5, eventId: 'fuwei_event' },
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
      name: '少林寺',
      width: 18, height: 16,
      spawn: { x: 9, y: 13 },
      exit: { x: 9, y: 15 },
      grid: g,
      chests: [
        { id: 'chest_shaolin', x: 2, y: 3, silver: 0, items: [{ id: 'jiuhua_pill', qty: 2 }, { id: 'xiaohuan_dan', qty: 4 }], moralityDelta: -3, label: '藏经阁箱', owner: 'sect', stealing: true, unlockFlag: 'shaolin_spar_won', unlockCompanionId: 'xu_zhu' },
      ],
      npcs: [
        { id: 'npc_shaolin_monk', name: '知客僧', profile: 'monk_guide', x: 9, y: 5, eventId: 'shaolin_event' },
        { id: 'npc_xuzhu', name: '虚竹', companionId: 'xu_zhu', x: 5, y: 7, eventId: 'recruit_xuzhu' },
        { id: 'npc_saodi_monk', name: '扫地僧', enemyProfile: 'saodi_monk', x: 13, y: 7, eventId: 'saodi_spar_event' },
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
      name: '武当山',
      width: 16, height: 16,
      spawn: { x: 8, y: 13 },
      exit: { x: 8, y: 15 },
      grid: g,
      chests: [
        { id: 'chest_wudang', x: 13, y: 3, silver: 120, items: [{ id: 'manual_taiji_sword', qty: 1 }, { id: 'manual_wudang_sword', qty: 1 }], moralityDelta: -2, label: '真武箱匣', owner: 'sect', stealing: true, unlockFlag: 'wudang_spar_won' },
      ],
      npcs: [
        { id: 'npc_zhang_sanfeng', name: '张三丰', enemyProfile: 'zhang_sanfeng', x: 8, y: 5, eventId: 'wudang_event' },
      ],
    };
  }

  // 7. 华山派
  {
    const g = createRoom(16, 14, TILES.STONE_FLOOR, TILES.WALL, TILES.GRASS);
    scenes.huashan_sect = {
      id: 'huashan_sect',
      name: '华山派',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_huashan', x: 2, y: 2, silver: 160, items: [{ id: 'yuzhen_san', qty: 3 }], moralityDelta: -2, label: '练剑箱', owner: 'sect', stealing: true, unlockFlag: 'recruited_linghu', unlockCompanionId: 'linghu_chong' },
      ],
      npcs: [
        { id: 'npc_huashan_guide', name: '华山弟子', profile: 'huashan_disciple', x: 8, y: 5, eventId: 'huashan_sect_event' },
      ],
    };
  }

  // 8. 思过崖
  {
    const g = createRoom(14, 14, TILES.STONE_FLOOR, TILES.MOUNTAIN);
    scenes.siguo_cliff = {
      id: 'siguo_cliff',
      name: '思过崖',
      width: 14, height: 14,
      spawn: { x: 7, y: 11 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [],
      npcs: [
        { id: 'npc_linghu', name: '令狐冲', companionId: 'linghu_chong', x: 5, y: 5, eventId: 'recruit_linghu' },
        { id: 'npc_feng_qingyang', name: '风清扬', enemyProfile: 'feng_qingyang', x: 9, y: 4, eventId: 'feng_qingyang_event' },
      ],
    };
  }

  // 9. 悦来客栈
  {
    const g = createRoom(16, 14, TILES.WOOD_FLOOR, TILES.WALL);
    scenes.yuelai_inn = {
      id: 'yuelai_inn',
      name: '悦来客栈',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [],
      npcs: [
        { id: 'npc_yuelai_inn', name: '店小二', profile: 'innkeeper', x: 8, y: 3, eventId: 'inn_rest_yuelai' },
        { id: 'npc_tian_boguang', name: '田伯光', companionId: 'tian_boguang', x: 12, y: 6, eventId: 'recruit_tian_boguang' },
        { id: 'npc_duan_yu', name: '段誉', companionId: 'duan_yu', x: 4, y: 6, eventId: 'recruit_duan_yu' },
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
      name: '燕子坞',
      width: 18, height: 16,
      spawn: { x: 9, y: 13 },
      exit: { x: 9, y: 15 },
      grid: g,
      chests: [
        { id: 'chest_yanziwu', x: 14, y: 11, silver: 240, items: [{ id: 'manual_beiming', qty: 1 }, { id: 'ezui_jian', qty: 1 }], moralityDelta: 0, label: '琅嬛玉匣', owner: 'villain', stealing: false },
      ],
      npcs: [
        { id: 'npc_murong_fu', name: '慕容复', enemyProfile: 'murong_fu', x: 9, y: 3, eventId: 'book_04_event' },
        { id: 'npc_wang_yuyan', name: '王语嫣', companionId: 'wang_yuyan', x: 4, y: 10, eventId: 'recruit_wang_yuyan' },
      ],
    };
  }

  // 11. 擂鼓山
  {
    const g = createRoom(14, 14, TILES.GRASS, TILES.MOUNTAIN);
    addProps(g, TILES.STONE_FLOOR, [[6, 6], [7, 6], [6, 7], [7, 7]]);
    scenes.leigu_mountain = {
      id: 'leigu_mountain',
      name: '擂鼓山',
      width: 14, height: 14,
      spawn: { x: 7, y: 11 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_leigu', x: 3, y: 3, silver: 0, items: [{ id: 'manual_lingbo', qty: 1 }, { id: 'manual_tianshan_liuyang', qty: 1 }, { id: 'manual_tianshan_zhemei', qty: 1 }], moralityDelta: -2, label: '珍珑棋匣', owner: 'sect', stealing: true, unlockFlag: 'leigu_done' },
      ],
      npcs: [
        { id: 'npc_su_xinghe', name: '苏星河', profile: 'su_xinghe', x: 7, y: 5, eventId: 'leigu_event' },
      ],
    };
  }

  // 12. 药王庄
  {
    const g = createRoom(14, 14, TILES.FLOWER, TILES.WALL);
    addProps(g, TILES.WOOD_FLOOR, [[5, 3], [6, 3], [7, 3], [8, 3], [5, 4], [6, 4], [7, 4], [8, 4]]);
    scenes.yaowang_valley = {
      id: 'yaowang_valley',
      name: '药王庄',
      width: 14, height: 14,
      spawn: { x: 7, y: 11 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_yaowang', x: 11, y: 4, silver: 0, items: [{ id: 'manual_healing', qty: 1 }, { id: 'manual_detox_art', qty: 1 }, { id: 'jiedu_san', qty: 4 }], moralityDelta: -2, label: '药橱', owner: 'civilian', stealing: true, unlockFlag: 'recruited_cheng_lingsu', unlockCompanionId: 'cheng_lingsu' },
      ],
      npcs: [
        { id: 'npc_cheng_lingsu', name: '程灵素', companionId: 'cheng_lingsu', x: 7, y: 4, eventId: 'recruit_cheng_lingsu' },
      ],
    };
  }

  // 13. 苗人凤居 (Book 01 飞狐外传)
  {
    const g = createRoom(16, 14, TILES.WOOD_FLOOR, TILES.WALL, TILES.SNOW);
    scenes.miaorenfeng_home = {
      id: 'miaorenfeng_home',
      name: '苗人凤居',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_miao', x: 13, y: 8, silver: 150, items: [{ id: 'manual_hujia', qty: 1 }, { id: 'manual_miaojia_sword', qty: 1 }], moralityDelta: -2, label: '雪狐箱', owner: 'civilian', stealing: true, unlockFlag: 'book_01_done' },
      ],
      npcs: [
        { id: 'npc_miao_renfeng', name: '苗人凤', enemyProfile: 'miao_renfeng', x: 8, y: 5, eventId: 'book_01_event' },
      ],
    };
  }

  // 14. 闯王宝藏 (Book 02 雪山飞狐)
  {
    const g = createRoom(16, 14, TILES.SNOW, TILES.MOUNTAIN);
    addProps(g, TILES.STONE_FLOOR, [[6, 4], [7, 4], [8, 4], [9, 4], [6, 5], [7, 5], [8, 5], [9, 5]]);
    scenes.chuangwang_cave = {
      id: 'chuangwang_cave',
      name: '闯王宝藏',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_chuangwang', x: 3, y: 3, silver: 600, items: [{ id: 'wucan_cloth', qty: 1 }, { id: 'shengsheng_pill', qty: 2 }], moralityDelta: 0, label: '黄金宝箱', owner: 'cave', stealing: false },
      ],
      npcs: [
        { id: 'npc_tian_guinong', name: '田归农', enemyProfile: 'tian_guinong', x: 8, y: 4, eventId: 'book_02_event' },
      ],
    };
  }

  // 15. 唐诗山洞 (Book 03 连城诀)
  {
    const g = createRoom(16, 14, TILES.STONE_FLOOR, TILES.MOUNTAIN);
    scenes.tangshi_cave = {
      id: 'tangshi_cave',
      name: '唐诗山洞',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_tangshi', x: 13, y: 3, silver: 400, items: [{ id: 'xuedao', qty: 1 }, { id: 'heiyu_ointment', qty: 1 }, { id: 'manual_shenzhao', qty: 1 }], moralityDelta: 0, label: '佛像暗格', owner: 'cave', stealing: false },
      ],
      npcs: [
        { id: 'npc_xuedao', name: '血刀老祖', enemyProfile: 'xuedao_laozu', x: 8, y: 4, eventId: 'book_03_event' },
        { id: 'npc_di_yun', name: '狄云', companionId: 'di_yun', x: 5, y: 6, eventId: 'recruit_di_yun' },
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
      name: '黑木崖',
      width: 18, height: 16,
      spawn: { x: 9, y: 13 },
      exit: { x: 9, y: 15 },
      grid: g,
      chests: [
        { id: 'chest_heimu', x: 15, y: 3, silver: 350, items: [{ id: 'manual_sunflower', qty: 1 }], moralityDelta: 0, label: '日月宝匣', owner: 'villain', stealing: false },
        { id: 'chest_heimu_secret', x: 2, y: 3, silver: 260, items: [{ id: 'manual_xixing', qty: 1 }], moralityDelta: 0, label: '吸星暗匣', owner: 'villain', stealing: false },
      ],
      npcs: [
        { id: 'npc_dongfang', name: '东方不败', enemyProfile: 'dongfang_bubai', x: 9, y: 4, eventId: 'book_08_event' },
      ],
    };
  }

  // 17. 高昌迷宫 (Book 06 白马啸西风)
  {
    const g = createRoom(16, 14, TILES.DESERT, TILES.MOUNTAIN);
    addProps(g, TILES.STONE_FLOOR, [[6, 3], [7, 3], [8, 3], [9, 3], [7, 4], [8, 4]]);
    scenes.gaochang_maze = {
      id: 'gaochang_maze',
      name: '高昌迷宫',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_gaochang', x: 2, y: 4, silver: 380, items: [{ id: 'goat_scroll', qty: 1 }, { id: 'jiuhua_pill', qty: 2 }, { id: 'epi_armor', qty: 1 }], moralityDelta: 0, label: '西域古匣', owner: 'cave', stealing: false },
      ],
      npcs: [
        { id: 'npc_gaochang_guard', name: '高昌守卫', enemyProfile: 'gaochang_guardian', x: 8, y: 4, eventId: 'book_06_event' },
      ],
    };
  }

  // 18. 回族部落 (Book 09 书剑恩仇录)
  {
    const g = createRoom(16, 14, TILES.DESERT, TILES.WALL);
    addProps(g, TILES.GRASS, [[5, 3], [6, 3], [7, 3], [8, 3], [9, 3], [10, 3], [6, 4], [7, 4], [8, 4], [9, 4]]);
    scenes.hui_tribe = {
      id: 'hui_tribe',
      name: '回族部落',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_hui', x: 13, y: 3, silver: 220, items: [{ id: 'tianwang_pill', qty: 1 }], moralityDelta: -2, label: '大漠宝箱', owner: 'civilian', stealing: true, unlockFlag: 'book_09_done' },
      ],
      npcs: [
        { id: 'npc_kasli', name: '香香公主', profile: 'kasli', x: 8, y: 4, eventId: 'book_09_event' },
      ],
    };
  }

  // 19. 光明顶 (Book 12 倚天屠龙记)
  {
    const g = createRoom(18, 16, TILES.STONE_FLOOR, TILES.MOUNTAIN);
    addProps(g, TILES.ALTAR, [[9, 2]]);
    scenes.bright_peak = {
      id: 'bright_peak',
      name: '光明顶',
      width: 18, height: 16,
      spawn: { x: 9, y: 13 },
      exit: { x: 9, y: 15 },
      grid: g,
      chests: [
        { id: 'chest_bright_peak', x: 2, y: 3, silver: 300, items: [{ id: 'manual_qiankun', qty: 1 }, { id: 'manual_jiuyang', qty: 1 }], moralityDelta: -3, label: '明教圣匣', owner: 'sect', stealing: true, unlockFlag: 'book_12_done', unlockCompanionId: 'zhang_wuji' },
      ],
      npcs: [
        { id: 'npc_cheng_kun', name: '成昆', enemyProfile: 'cheng_kun', x: 9, y: 4, eventId: 'book_12_event' },
        { id: 'npc_zhang_wuji', name: '张无忌', companionId: 'zhang_wuji', x: 5, y: 8, eventId: 'recruit_zhang_wuji' },
      ],
    };
  }

  // 20. 绝情谷 (Book 10 神雕侠侣)
  {
    const g = createRoom(16, 14, TILES.FLOWER, TILES.MOUNTAIN);
    addProps(g, TILES.WOOD_FLOOR, [[6, 4], [7, 4], [8, 4], [9, 4]]);
    scenes.jueqing_valley = {
      id: 'jueqing_valley',
      name: '绝情谷',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_jueqing', x: 3, y: 3, silver: 0, items: [{ id: 'duanchang_herb', qty: 1 }, { id: 'jinsi_vest', qty: 1 }], moralityDelta: 0, label: '花丛药匣', owner: 'unowned', stealing: false },
        { id: 'chest_jueqing_swords', x: 12, y: 3, silver: 0, items: [{ id: 'junzi_jian', qty: 1 }, { id: 'shunv_jian', qty: 1 }, { id: 'manual_anran_palm', qty: 1 }, { id: 'manual_yunv_sword', qty: 1 }, { id: 'manual_yunv_heart', qty: 1 }], moralityDelta: -3, label: '剑室玉匣', owner: 'sect', stealing: true, unlockFlag: 'book_10_done', unlockCompanionId: 'xiao_longnv' },
      ],
      npcs: [
        { id: 'npc_yang_guo', name: '杨过', companionId: 'yang_guo', x: 6, y: 5, eventId: 'book_10_event' },
        { id: 'npc_xiaolongnv', name: '小龙女', companionId: 'xiao_longnv', x: 10, y: 5, eventId: 'recruit_xiaolongnv' },
      ],
    };
  }

  // 21. 金蛇山洞 (Book 13 碧血剑)
  {
    const g = createRoom(14, 14, TILES.STONE_FLOOR, TILES.MOUNTAIN);
    scenes.jinshe_cave = {
      id: 'jinshe_cave',
      name: '金蛇山洞',
      width: 14, height: 14,
      spawn: { x: 7, y: 11 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_jinshe', x: 11, y: 3, silver: 280, items: [{ id: 'jinshe_jian', qty: 1 }, { id: 'manual_jinshe', qty: 1 }], moralityDelta: 0, label: '金蛇秘匣', owner: 'cave', stealing: false },
      ],
      npcs: [
        { id: 'npc_yuan_chengzhi', name: '袁承志', companionId: 'yuan_chengzhi', enemyProfile: 'yuan_chengzhi', x: 7, y: 4, eventId: 'book_13_event' },
      ],
    };
  }

  // 22. 霹雳堂
  {
    const g = createRoom(14, 14, TILES.STONE_FLOOR, TILES.WALL);
    scenes.pili_hall = {
      id: 'pili_hall',
      name: '霹雳堂',
      width: 14, height: 14,
      spawn: { x: 7, y: 11 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_pili', x: 11, y: 3, silver: 150, items: [{ id: 'pili_bomb', qty: 6 }, { id: 'hansha_sheying', qty: 4 }], moralityDelta: -2, label: '火器箱', owner: 'sect', stealing: true, unlockFlag: 'pili_done' },
      ],
      npcs: [
        { id: 'npc_pili_master', name: '孔八拉', profile: 'pili_master', x: 7, y: 4, eventId: 'pili_event' },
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
      name: '桃花岛',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_taohua', x: 3, y: 3, silver: 0, items: [{ id: 'manual_dragon_palm', qty: 1 }, { id: 'manual_dog_beating', qty: 1 }, { id: 'manual_tanzhi_finger', qty: 1 }, { id: 'jiuhua_pill', qty: 3 }], moralityDelta: -3, label: '桃花玉匣', owner: 'sect', stealing: true, unlockFlag: 'book_05_done', unlockCompanionId: 'huang_rong' },
      ],
      npcs: [
        { id: 'npc_guo_jing', name: '郭靖', companionId: 'guo_jing', x: 6, y: 5, eventId: 'book_05_event' },
        { id: 'npc_huang_rong', name: '黄蓉', companionId: 'huang_rong', x: 10, y: 5, eventId: 'recruit_huang_rong' },
        { id: 'npc_zhou_botong', name: '周伯通', profile: 'zhou_botong', x: 13, y: 8, eventId: 'zuoyou_event' },
        { id: 'npc_huang_yaoshi', name: '黄药师', enemyProfile: 'huang_yaoshi', x: 12, y: 4, eventId: 'huang_yaoshi_trial' },
      ],
    };
  }

  // 24. 神龙岛 (Book 07 鹿鼎记)
  {
    const g = createRoom(16, 14, TILES.BAMBOO, TILES.WATER);
    addProps(g, TILES.PORTAL, [[8, 13]]);
    scenes.shenlong_island = {
      id: 'shenlong_island',
      name: '神龙岛',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_shenlong', x: 13, y: 3, silver: 360, items: [{ id: 'bingpo_needle', qty: 6 }, { id: 'manual_poison', qty: 1 }], moralityDelta: 0, label: '五龙匣', owner: 'villain', stealing: false },
      ],
      npcs: [
        { id: 'npc_hong_antong', name: '洪安通', enemyProfile: 'hong_antong', x: 8, y: 4, eventId: 'book_07_event' },
      ],
    };
  }

  // 25. 侠客岛 (Book 11 侠客行)
  {
    const g = createRoom(16, 14, TILES.STONE_FLOOR, TILES.WATER);
    addProps(g, TILES.PORTAL, [[8, 13]]);
    scenes.xiake_island = {
      id: 'xiake_island',
      name: '侠客岛',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_xiake', x: 3, y: 3, silver: 500, items: [{ id: 'manual_taixuan', qty: 1 }], moralityDelta: 0, label: '石壁秘匣', owner: 'cave', stealing: false },
      ],
      npcs: [
        { id: 'npc_longmu', name: '龙岛主', enemyProfile: 'longmu_master', x: 8, y: 4, eventId: 'book_11_event' },
      ],
    };
  }

  // 26. 冰火岛
  {
    const g = createRoom(14, 14, TILES.SNOW, TILES.WATER);
    addProps(g, TILES.PORTAL, [[7, 13]]);
    scenes.binghuo_island = {
      id: 'binghuo_island',
      name: '冰火岛',
      width: 14, height: 14,
      spawn: { x: 7, y: 11 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_binghuo', x: 11, y: 3, silver: 250, items: [{ id: 'tulong_dao', qty: 1 }], moralityDelta: -2, label: '火山宝匣', owner: 'civilian', stealing: true, unlockFlag: 'binghuo_done' },
      ],
      npcs: [
        { id: 'npc_xie_xun', name: '谢逊', profile: 'xie_xun', x: 7, y: 4, eventId: 'binghuo_event' },
      ],
    };
  }

  // 27. 鸳鸯岛 (Book 14 鸳鸯刀)
  {
    const g = createRoom(14, 14, TILES.GRASS, TILES.WATER);
    addProps(g, TILES.PORTAL, [[7, 13]]);
    scenes.yuanyang_island = {
      id: 'yuanyang_island',
      name: '鸳鸯岛',
      width: 14, height: 14,
      spawn: { x: 7, y: 11 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_yuanyang', x: 11, y: 3, silver: 220, items: [{ id: 'jiuhua_pill', qty: 2 }], moralityDelta: -2, label: '鸳鸯宝箱', owner: 'civilian', stealing: true, unlockFlag: 'book_14_done' },
      ],
      npcs: [
        { id: 'npc_yuanyang', name: '萧中慧', enemyProfile: 'yuanyang_guard', x: 7, y: 4, eventId: 'book_14_event' },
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
      name: '华山圣堂',
      width: 16, height: 16,
      spawn: { x: 8, y: 13 },
      exit: { x: 8, y: 15 },
      grid: g,
      chests: [
        { id: 'chest_summit', x: 2, y: 3, silver: 0, items: [{ id: 'tianwang_pill', qty: 3 }], moralityDelta: 0, label: '论剑补给', owner: 'unowned', stealing: false },
      ],
      npcs: [
        { id: 'npc_sacred_door', name: '圣堂石碑', profile: 'stone_statue', x: 8, y: 4, eventId: 'sacred_hall_event' },
      ],
    };
  }

  // 29. 北丑居
  {
    const g = createRoom(14, 14, TILES.WOOD_FLOOR, TILES.WALL, TILES.SNOW);
    addProps(g, TILES.STONE_FLOOR, [[5, 3], [6, 3], [7, 3], [8, 3], [6, 4], [7, 4]]);
    scenes.beichou_house = {
      id: 'beichou_house',
      name: '北丑居',
      width: 14, height: 14,
      spawn: { x: 7, y: 11 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [],
      npcs: [
        { id: 'npc_beichou', name: '北丑', profile: 'beichou', x: 7, y: 4, eventId: 'beichou_talk' },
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
      name: '大轮寺',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_xueshan', x: 12, y: 3, silver: 260, items: [{ id: 'manual_blood_blade', qty: 1 }, { id: 'heiyu_ointment', qty: 1 }], moralityDelta: -3, label: '密宗经匣', owner: 'sect', stealing: true, unlockFlag: 'xueshan_spar_won' },
      ],
      npcs: [
        { id: 'npc_xueshan_guide', name: '知客僧', profile: 'monk_guide', x: 8, y: 5, eventId: 'xueshan_sect_event' },
      ],
    };
  }

  // 31. 摩天崖
  {
    const g = createRoom(14, 14, TILES.STONE_FLOOR, TILES.MOUNTAIN);
    scenes.motian_cliff = {
      id: 'motian_cliff',
      name: '摩天崖',
      width: 14, height: 14,
      spawn: { x: 7, y: 11 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_motian', x: 11, y: 4, silver: 260, items: [{ id: 'manual_shenzhao', qty: 1 }, { id: 'manual_miaojia_sword', qty: 1 }, { id: 'manual_yinyang_palm', qty: 1 }], moralityDelta: 0, label: '玄铁石匣', owner: 'cave', stealing: false },
      ],
      npcs: [
        { id: 'npc_motian_stele', name: '石崖刻字', profile: 'stone_statue', x: 7, y: 4, eventId: 'motian_cliff_event' },
        { id: 'npc_shi_potian', name: '石破天', companionId: 'shi_potian', x: 5, y: 6, eventId: 'recruit_shi_potian' },
      ],
    };
  }

  // 32. 神雕剑冢
  {
    const g = createRoom(16, 14, TILES.STONE_FLOOR, TILES.MOUNTAIN);
    addProps(g, TILES.ALTAR, [[8, 3]]);
    scenes.shendiao_cave = {
      id: 'shendiao_cave',
      name: '神雕剑冢',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_shendiao', x: 12, y: 4, silver: 300, items: [{ id: 'manual_xuantie_sword', qty: 1 }, { id: 'jiuhua_pill', qty: 1 }], moralityDelta: 0, label: '独孤剑匣', owner: 'cave', stealing: false },
      ],
      npcs: [
        { id: 'npc_shendiao_stele', name: '剑冢石碑', profile: 'stone_statue', x: 8, y: 4, eventId: 'shendiao_cave_event' },
      ],
    };
  }

  // 33. 无量山洞
  {
    const g = createRoom(14, 14, TILES.STONE_FLOOR, TILES.MOUNTAIN, TILES.FLOWER);
    scenes.wuliang_cave = {
      id: 'wuliang_cave',
      name: '无量山洞',
      width: 14, height: 14,
      spawn: { x: 7, y: 11 },
      exit: { x: 7, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_wuliang', x: 11, y: 4, silver: 280, items: [{ id: 'manual_tianshan_liuyang', qty: 1 }, { id: 'ezui_jian', qty: 1 }], moralityDelta: 0, label: '琅嬛秘匣', owner: 'cave', stealing: false },
      ],
      npcs: [
        { id: 'npc_wuliang_stele', name: '琅嬛石壁', profile: 'stone_statue', x: 7, y: 4, eventId: 'wuliang_cave_event' },
      ],
    };
  }

  // 34. 灵蛇岛
  {
    const g = createRoom(16, 14, TILES.GRASS, TILES.WATER);
    addProps(g, TILES.PORTAL, [[8, 13]]);
    scenes.lingshe_island = {
      id: 'lingshe_island',
      name: '灵蛇岛',
      width: 16, height: 14,
      spawn: { x: 8, y: 11 },
      exit: { x: 8, y: 13 },
      grid: g,
      chests: [
        { id: 'chest_lingshe', x: 12, y: 4, silver: 320, items: [{ id: 'tianwang_pill', qty: 1 }, { id: 'heiyu_ointment', qty: 2 }], moralityDelta: 0, label: '灵蛇暗匣', owner: 'cave', stealing: false },
      ],
      npcs: [
        { id: 'npc_lingshe_stele', name: '灵蛇古碑', profile: 'stone_statue', x: 8, y: 4, eventId: 'lingshe_island_event' },
        { id: 'npc_persian_envoy', name: '波斯风云使', enemyProfile: 'persian_envoy', x: 6, y: 6, eventId: 'lingshe_persian_event' },
      ],
    };
  }

  return scenes;
}

export const SCENES: Record<string, SceneDef> = buildScenes();
