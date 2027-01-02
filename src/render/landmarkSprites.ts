import {
  LANDMARK_SPRITE_METRICS,
  getLandmarkHitRect,
  resolveLandmarkSpriteKey,
  type LandmarkHitRect,
  type LandmarkSpriteKey,
  type LandmarkSpriteMetrics,
} from './landmarkMeta.ts';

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
import xueshanSectUrl from '../assets/landmarks/xueshan_sect.png';
import beichouHouseUrl from '../assets/landmarks/beichou_house.png';
import motianCliffUrl from '../assets/landmarks/motian_cliff.png';
import shendiaoCaveUrl from '../assets/landmarks/shendiao_cave.png';
import wuliangCaveUrl from '../assets/landmarks/wuliang_cave.png';
import lingsheIslandUrl from '../assets/landmarks/lingshe_island.png';
import yuanyangIslandUrl from '../assets/landmarks/yuanyang_island.png';
import huiTribeUrl from '../assets/landmarks/hui_tribe.png';
import gaochangMazeUrl from '../assets/landmarks/gaochang_maze.png';
import yuelaiInnUrl from '../assets/landmarks/yuelai_inn.png';
import siguoCliffUrl from '../assets/landmarks/siguo_cliff.png';

export {
  LANDMARK_SPRITE_METRICS,
  getLandmarkHitRect,
  resolveLandmarkSpriteKey,
  type LandmarkHitRect,
  type LandmarkSpriteKey,
  type LandmarkSpriteMetrics,
};

export interface LandmarkSpriteSpec extends LandmarkSpriteMetrics {
  url: string;
}

const LANDMARK_URLS: Record<LandmarkSpriteKey, string> = {
  shaolin_temple: shaolinUrl,
  wudang_mountain: wudangUrl,
  huashan_sect: huashanUrl,
  huashan_summit: huashanSummitUrl,
  bright_peak: brightPeakUrl,
  heimu_cliff: heimuCliffUrl,
  taohua_island: taohuaIslandUrl,
  yanziwu: yanziwuUrl,
  binghuo_island: binghuoIslandUrl,
  shenlong_island: shenlongIslandUrl,
  xiake_island: xiakeIslandUrl,
  inn: innUrl,
  home: homeUrl,
  home_snow: homeSnowUrl,
  nanxian_house: nanxianHouseUrl,
  hall: hallUrl,
  pili_hall: piliHallUrl,
  cave: caveUrl,
  cave_snow: caveSnowUrl,
  cave_desert: caveDesertUrl,
  jinshe_cave: jinsheCaveUrl,
  tangshi_cave: tangshiCaveUrl,
  leigu_mountain: leiguMountainUrl,
  jueqing_valley: jueqingValleyUrl,
  garden: gardenUrl,
  tent: tentUrl,
  island: islandUrl,
  xueshan_sect: xueshanSectUrl,
  beichou_house: beichouHouseUrl,
  motian_cliff: motianCliffUrl,
  shendiao_cave: shendiaoCaveUrl,
  wuliang_cave: wuliangCaveUrl,
  lingshe_island: lingsheIslandUrl,
  yuanyang_island: yuanyangIslandUrl,
  hui_tribe: huiTribeUrl,
  gaochang_maze: gaochangMazeUrl,
  yuelai_inn: yuelaiInnUrl,
  siguo_cliff: siguoCliffUrl,
};

export const LANDMARK_SPRITE_SPECS: Record<LandmarkSpriteKey, LandmarkSpriteSpec> = Object.fromEntries(
  (Object.keys(LANDMARK_SPRITE_METRICS) as LandmarkSpriteKey[]).map((key) => [
    key,
    { ...LANDMARK_SPRITE_METRICS[key], url: LANDMARK_URLS[key] },
  ])
) as Record<LandmarkSpriteKey, LandmarkSpriteSpec>;

const imageCache = new Map<LandmarkSpriteKey, HTMLImageElement>();
let landmarkAssetsVersion = 0;

export function getLandmarkAssetsVersion(): number {
  return landmarkAssetsVersion;
}

export function getLandmarkSpriteImage(key: LandmarkSpriteKey): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = imageCache.get(key);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      landmarkAssetsVersion += 1;
    };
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
