import type { LocationDef } from '../types.ts';

export type LandmarkSpriteKey =
  | 'shaolin_temple'
  | 'wudang_mountain'
  | 'huashan_sect'
  | 'huashan_summit'
  | 'bright_peak'
  | 'heimu_cliff'
  | 'taohua_island'
  | 'yanziwu'
  | 'binghuo_island'
  | 'shenlong_island'
  | 'xiake_island'
  | 'inn'
  | 'home'
  | 'home_snow'
  | 'nanxian_house'
  | 'hall'
  | 'pili_hall'
  | 'cave'
  | 'cave_snow'
  | 'cave_desert'
  | 'jinshe_cave'
  | 'tangshi_cave'
  | 'leigu_mountain'
  | 'jueqing_valley'
  | 'garden'
  | 'tent'
  | 'island'
  | 'xueshan_sect'
  | 'beichou_house'
  | 'motian_cliff'
  | 'shendiao_cave'
  | 'wuliang_cave'
  | 'lingshe_island'
  | 'yuanyang_island'
  | 'hui_tribe'
  | 'gaochang_maze'
  | 'yuelai_inn'
  | 'siguo_cliff';

export interface LandmarkSpriteMetrics {
  /** Target display width in world pixels (height scales proportionally). */
  drawWidth: number;
  /** Vertical pixel offset from tile center (sy) to sprite bottom edge. */
  baseOffsetY: number;
  /** Label center height above tile center (sy) when sprite is rendered. */
  labelOffsetY: number;
}

export interface LandmarkHitRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export const LANDMARK_SPRITE_METRICS: Record<LandmarkSpriteKey, LandmarkSpriteMetrics> = {
  shaolin_temple: { drawWidth: 112, baseOffsetY: 20, labelOffsetY: 100 },
  wudang_mountain: { drawWidth: 112, baseOffsetY: 20, labelOffsetY: 108 },
  huashan_sect: { drawWidth: 102, baseOffsetY: 20, labelOffsetY: 116 },
  huashan_summit: { drawWidth: 106, baseOffsetY: 20, labelOffsetY: 127 },
  bright_peak: { drawWidth: 108, baseOffsetY: 20, labelOffsetY: 107 },
  heimu_cliff: { drawWidth: 100, baseOffsetY: 20, labelOffsetY: 123 },
  taohua_island: { drawWidth: 108, baseOffsetY: 20, labelOffsetY: 73 },
  yanziwu: { drawWidth: 118, baseOffsetY: 20, labelOffsetY: 108 },
  binghuo_island: { drawWidth: 110, baseOffsetY: 20, labelOffsetY: 131 },
  shenlong_island: { drawWidth: 104, baseOffsetY: 20, labelOffsetY: 103 },
  xiake_island: { drawWidth: 108, baseOffsetY: 20, labelOffsetY: 132 },
  inn: { drawWidth: 94, baseOffsetY: 18, labelOffsetY: 94 },
  home: { drawWidth: 94, baseOffsetY: 18, labelOffsetY: 84 },
  home_snow: { drawWidth: 98, baseOffsetY: 18, labelOffsetY: 85 },
  nanxian_house: { drawWidth: 102, baseOffsetY: 18, labelOffsetY: 79 },
  hall: { drawWidth: 110, baseOffsetY: 20, labelOffsetY: 90 },
  pili_hall: { drawWidth: 102, baseOffsetY: 20, labelOffsetY: 88 },
  cave: { drawWidth: 92, baseOffsetY: 18, labelOffsetY: 85 },
  cave_snow: { drawWidth: 94, baseOffsetY: 18, labelOffsetY: 100 },
  cave_desert: { drawWidth: 96, baseOffsetY: 18, labelOffsetY: 83 },
  jinshe_cave: { drawWidth: 94, baseOffsetY: 18, labelOffsetY: 98 },
  tangshi_cave: { drawWidth: 96, baseOffsetY: 18, labelOffsetY: 104 },
  leigu_mountain: { drawWidth: 104, baseOffsetY: 20, labelOffsetY: 96 },
  jueqing_valley: { drawWidth: 102, baseOffsetY: 20, labelOffsetY: 85 },
  garden: { drawWidth: 102, baseOffsetY: 18, labelOffsetY: 88 },
  tent: { drawWidth: 104, baseOffsetY: 18, labelOffsetY: 71 },
  island: { drawWidth: 100, baseOffsetY: 20, labelOffsetY: 108 },
  xueshan_sect: { drawWidth: 106, baseOffsetY: 20, labelOffsetY: 103 },
  beichou_house: { drawWidth: 100, baseOffsetY: 18, labelOffsetY: 85 },
  motian_cliff: { drawWidth: 96, baseOffsetY: 20, labelOffsetY: 122 },
  shendiao_cave: { drawWidth: 108, baseOffsetY: 18, labelOffsetY: 101 },
  wuliang_cave: { drawWidth: 104, baseOffsetY: 18, labelOffsetY: 96 },
  lingshe_island: { drawWidth: 110, baseOffsetY: 20, labelOffsetY: 102 },
  yuanyang_island: { drawWidth: 108, baseOffsetY: 20, labelOffsetY: 88 },
  hui_tribe: { drawWidth: 108, baseOffsetY: 18, labelOffsetY: 90 },
  gaochang_maze: { drawWidth: 104, baseOffsetY: 18, labelOffsetY: 86 },
  yuelai_inn: { drawWidth: 96, baseOffsetY: 18, labelOffsetY: 99 },
  siguo_cliff: { drawWidth: 100, baseOffsetY: 20, labelOffsetY: 104 },
};

export function resolveLandmarkSpriteKey(loc: LocationDef | null | undefined): LandmarkSpriteKey {
  if (!loc) return 'home';
  switch (loc.id) {
    case 'shaolin_temple':
    case 'wudang_mountain':
    case 'huashan_sect':
    case 'huashan_summit':
    case 'bright_peak':
    case 'heimu_cliff':
    case 'taohua_island':
    case 'yanziwu':
    case 'binghuo_island':
    case 'shenlong_island':
    case 'xiake_island':
    case 'jinshe_cave':
    case 'tangshi_cave':
    case 'leigu_mountain':
    case 'jueqing_valley':
    case 'pili_hall':
    case 'nanxian_house':
    case 'xueshan_sect':
    case 'beichou_house':
    case 'motian_cliff':
    case 'shendiao_cave':
    case 'wuliang_cave':
    case 'lingshe_island':
    case 'yuanyang_island':
    case 'hui_tribe':
    case 'gaochang_maze':
    case 'yuelai_inn':
    case 'siguo_cliff':
      return loc.id;
    case 'chuangwang_cave':
      return 'cave_snow';
    case 'miaorenfeng_home':
      return 'home_snow';
    default:
      break;
  }

  switch (loc.icon) {
    case 'inn':
      return 'inn';
    case 'hall':
      return 'hall';
    case 'cave':
      if (loc.region === 'region.snow_mountains') return 'cave_snow';
      if (loc.region === 'region.western_regions') return 'cave_desert';
      return 'cave';
    case 'garden':
      return 'garden';
    case 'tent':
      return 'tent';
    case 'island':
      return 'island';
    case 'temple':
      return 'shaolin_temple';
    case 'mountain':
      return 'huashan_sect';
    case 'summit':
      return 'huashan_summit';
    case 'palace':
      return 'yanziwu';
    case 'home':
    case 'sage':
    default:
      return 'home';
  }
}

export function getLandmarkHitRect(
  metrics: LandmarkSpriteMetrics,
  sx: number,
  sy: number,
  naturalWidth: number,
  naturalHeight: number
): LandmarkHitRect {
  const safeW = Math.max(1, naturalWidth);
  const drawW = metrics.drawWidth;
  const drawH = (naturalHeight / safeW) * drawW;
  const insetX = drawW * 0.08;
  return {
    left: sx - drawW / 2 + insetX,
    right: sx + drawW / 2 - insetX,
    top: sy + metrics.baseOffsetY - drawH,
    bottom: sy + metrics.baseOffsetY,
  };
}
