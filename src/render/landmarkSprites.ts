import type { LocationDef } from '../types.ts';

import shaolinUrl from '../assets/landmarks/shaolin_temple.png';
import wudangUrl from '../assets/landmarks/wudang_mountain.png';
import huashanUrl from '../assets/landmarks/huashan_sect.png';
import huashanSummitUrl from '../assets/landmarks/huashan_summit.png';
import brightPeakUrl from '../assets/landmarks/bright_peak.png';
import heimuCliffUrl from '../assets/landmarks/heimu_cliff.png';
import taohuaIslandUrl from '../assets/landmarks/taohua_island.png';
import yanziwuUrl from '../assets/landmarks/yanziwu.png';
import binghuoIslandUrl from '../assets/landmarks/binghuo_island.png';
import innUrl from '../assets/landmarks/inn.png';
import homeUrl from '../assets/landmarks/home.png';
import homeSnowUrl from '../assets/landmarks/home_snow.png';
import hallUrl from '../assets/landmarks/hall.png';
import caveUrl from '../assets/landmarks/cave.png';
import caveSnowUrl from '../assets/landmarks/cave_snow.png';
import caveDesertUrl from '../assets/landmarks/cave_desert.png';
import gardenUrl from '../assets/landmarks/garden.png';
import tentUrl from '../assets/landmarks/tent.png';
import islandUrl from '../assets/landmarks/island.png';
import shenlongIslandUrl from '../assets/landmarks/shenlong_island.png';
import xiakeIslandUrl from '../assets/landmarks/xiake_island.png';
import jinsheCaveUrl from '../assets/landmarks/jinshe_cave.png';
import tangshiCaveUrl from '../assets/landmarks/tangshi_cave.png';
import leiguMountainUrl from '../assets/landmarks/leigu_mountain.png';
import jueqingValleyUrl from '../assets/landmarks/jueqing_valley.png';
import piliHallUrl from '../assets/landmarks/pili_hall.png';
import nanxianHouseUrl from '../assets/landmarks/nanxian_house.png';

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
  | 'island';

export interface LandmarkSpriteSpec {
  url: string;
  /** Target display width in world pixels (height scales proportionally). */
  drawWidth: number;
  /** Vertical pixel offset from tile center (sy) to sprite bottom edge. */
  baseOffsetY: number;
  /** Estimated label height above tile center (sy) when sprite is rendered. */
  labelOffsetY: number;
}

export const LANDMARK_SPRITE_SPECS: Record<LandmarkSpriteKey, LandmarkSpriteSpec> = {
  shaolin_temple: { url: shaolinUrl, drawWidth: 112, baseOffsetY: 20, labelOffsetY: 96 },
  wudang_mountain: { url: wudangUrl, drawWidth: 102, baseOffsetY: 20, labelOffsetY: 106 },
  huashan_sect: { url: huashanUrl, drawWidth: 98, baseOffsetY: 20, labelOffsetY: 108 },
  huashan_summit: { url: huashanSummitUrl, drawWidth: 112, baseOffsetY: 20, labelOffsetY: 96 },
  bright_peak: { url: brightPeakUrl, drawWidth: 108, baseOffsetY: 20, labelOffsetY: 102 },
  heimu_cliff: { url: heimuCliffUrl, drawWidth: 74, baseOffsetY: 20, labelOffsetY: 118 },
  taohua_island: { url: taohuaIslandUrl, drawWidth: 108, baseOffsetY: 20, labelOffsetY: 72 },
  yanziwu: { url: yanziwuUrl, drawWidth: 108, baseOffsetY: 20, labelOffsetY: 84 },
  binghuo_island: { url: binghuoIslandUrl, drawWidth: 110, baseOffsetY: 20, labelOffsetY: 94 },
  shenlong_island: { url: shenlongIslandUrl, drawWidth: 104, baseOffsetY: 20, labelOffsetY: 94 },
  xiake_island: { url: xiakeIslandUrl, drawWidth: 108, baseOffsetY: 20, labelOffsetY: 88 },
  inn: { url: innUrl, drawWidth: 92, baseOffsetY: 18, labelOffsetY: 88 },
  home: { url: homeUrl, drawWidth: 94, baseOffsetY: 18, labelOffsetY: 80 },
  home_snow: { url: homeSnowUrl, drawWidth: 98, baseOffsetY: 18, labelOffsetY: 82 },
  nanxian_house: { url: nanxianHouseUrl, drawWidth: 102, baseOffsetY: 18, labelOffsetY: 82 },
  hall: { url: hallUrl, drawWidth: 104, baseOffsetY: 20, labelOffsetY: 92 },
  pili_hall: { url: piliHallUrl, drawWidth: 102, baseOffsetY: 20, labelOffsetY: 90 },
  cave: { url: caveUrl, drawWidth: 92, baseOffsetY: 18, labelOffsetY: 82 },
  cave_snow: { url: caveSnowUrl, drawWidth: 94, baseOffsetY: 18, labelOffsetY: 84 },
  cave_desert: { url: caveDesertUrl, drawWidth: 96, baseOffsetY: 18, labelOffsetY: 84 },
  jinshe_cave: { url: jinsheCaveUrl, drawWidth: 94, baseOffsetY: 18, labelOffsetY: 84 },
  tangshi_cave: { url: tangshiCaveUrl, drawWidth: 94, baseOffsetY: 18, labelOffsetY: 88 },
  leigu_mountain: { url: leiguMountainUrl, drawWidth: 104, baseOffsetY: 20, labelOffsetY: 94 },
  jueqing_valley: { url: jueqingValleyUrl, drawWidth: 102, baseOffsetY: 20, labelOffsetY: 94 },
  garden: { url: gardenUrl, drawWidth: 100, baseOffsetY: 18, labelOffsetY: 80 },
  tent: { url: tentUrl, drawWidth: 104, baseOffsetY: 18, labelOffsetY: 68 },
  island: { url: islandUrl, drawWidth: 100, baseOffsetY: 20, labelOffsetY: 90 },
};

const imageCache = new Map<LandmarkSpriteKey, HTMLImageElement>();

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
      return loc.id;
    case 'chuangwang_cave':
      return 'cave_snow';
    case 'miaorenfeng_home':
      return 'home_snow';
    case 'gaochang_maze':
      return 'cave_desert';
    default:
      break;
  }

  switch (loc.icon) {
    case 'inn':
      return 'inn';
    case 'hall':
      return 'hall';
    case 'cave':
      if (loc.region === '雪山') return 'cave_snow';
      if (loc.region === '西域') return 'cave_desert';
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

export function getLandmarkSpriteImage(key: LandmarkSpriteKey): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = imageCache.get(key);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = LANDMARK_SPRITE_SPECS[key].url;
    imageCache.set(key, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function preloadLandmarkSprites(): void {
  if (typeof Image === 'undefined') return;
  for (const key of Object.keys(LANDMARK_SPRITE_SPECS) as LandmarkSpriteKey[]) {
    getLandmarkSpriteImage(key);
  }
}
