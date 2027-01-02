import type { PortraitSpec, SpriteSpec } from '../types.ts';

import heroUrl from '../assets/characters/hero.png';
import heroWalkF1Url from '../assets/characters/hero_walk_f1.png';
import heroWalkF2Url from '../assets/characters/hero_walk_f2.png';
import heroBackUrl from '../assets/characters/hero_back.png';
import heroWalkB1Url from '../assets/characters/hero_walk_b1.png';
import heroWalkB2Url from '../assets/characters/hero_walk_b2.png';
import heroBattleUrl from '../assets/characters/hero_battle.png';

// Named hero, companion, sage & villain sprites (100% unique per named character)
import swordsmanUrl from '../assets/characters/swordsman.png'; // 令狐冲
import heroBladeUrl from '../assets/characters/hero_blade.png'; // 胡斐
import scholarUrl from '../assets/characters/scholar.png'; // 段誉
import youngHeroUrl from '../assets/characters/young_hero.png'; // 张无忌
import heroineGreenUrl from '../assets/characters/heroine_green.png'; // 黄蓉
import heroineWhiteUrl from '../assets/characters/heroine_white.png'; // 小龙女
import monkUrl from '../assets/characters/monk.png'; // 虚竹
import taoistUrl from '../assets/characters/taoist.png'; // 张三丰
import sageUrl from '../assets/characters/sage.png'; // 南贤
import oldUrchinUrl from '../assets/characters/old_urchin.png'; // 周伯通
import villainBossUrl from '../assets/characters/villain_boss.png'; // 东方不败
import elderVillainUrl from '../assets/characters/elder_villain.png'; // 欧阳锋

import yangGuoUrl from '../assets/characters/yang_guo.png';
import yangGuoEastUrl from '../assets/characters/yang_guo_east.png';
import guoJingUrl from '../assets/characters/guo_jing.png';
import wangYuyanUrl from '../assets/characters/wang_yuyan.png';
import chengLingsuUrl from '../assets/characters/cheng_lingsu.png';
import tianBoguangUrl from '../assets/characters/tian_boguang.png';
import qiaoFengUrl from '../assets/characters/qiao_feng.png';
import xieXunUrl from '../assets/characters/xie_xun.png';
import saodiMonkUrl from '../assets/characters/saodi_monk.png';
import fengQingyangUrl from '../assets/characters/feng_qingyang.png';
import suXingheUrl from '../assets/characters/su_xinghe.png';
import miaoRenfengUrl from '../assets/characters/miao_renfeng.png';
import linPingzhiUrl from '../assets/characters/lin_pingzhi.png';
import kasliUrl from '../assets/characters/kasli.png';
import yuanChengzhiUrl from '../assets/characters/yuan_chengzhi.png';
import xiaoZhonghuiUrl from '../assets/characters/xiao_zhonghui.png';
import longMasterUrl from '../assets/characters/long_master.png';
import muMasterUrl from '../assets/characters/mu_master.png';
import kongBalaUrl from '../assets/characters/kong_bala.png';
import murongFuUrl from '../assets/characters/murong_fu.png';
import ouyangKeUrl from '../assets/characters/ouyang_ke.png';
import jiumozhiUrl from '../assets/characters/jiumozhi.png';
import jinlunFawangUrl from '../assets/characters/jinlun_fawang.png';
import huoDuUrl from '../assets/characters/huo_du.png';
import renWoxingUrl from '../assets/characters/ren_woxing.png';
import dingChunqiuUrl from '../assets/characters/ding_chunqiu.png';
import xuedaoLaozuUrl from '../assets/characters/xuedao_laozu.png';
import hongAntongUrl from '../assets/characters/hong_antong.png';
import miejueShitaiUrl from '../assets/characters/miejue_shitai.png';
import chengKunUrl from '../assets/characters/cheng_kun.png';
import tianGuinongUrl from '../assets/characters/tian_guinong.png';
import yanJiUrl from '../assets/characters/yan_ji.png';
import zhaohuiUrl from '../assets/characters/zhaohui.png';
import beichouUrl from '../assets/characters/beichou.png';
import diYunUrl from '../assets/characters/di_yun.png';
import shiPotianUrl from '../assets/characters/shi_potian.png';
import huangYaoshiUrl from '../assets/characters/huang_yaoshi.png';
import hongQigongUrl from '../assets/characters/hong_qigong.png';
import persianEnvoyUrl from '../assets/characters/persian_envoy.png';

// Generic NPCs & props
import heroFistUrl from '../assets/characters/hero_fist.png';
import heroineRedUrl from '../assets/characters/heroine_red.png';
import waiterUrl from '../assets/characters/waiter.png';
import sectDiscipleUrl from '../assets/characters/sect_disciple.png';
import shaolinMonkUrl from '../assets/characters/shaolin_monk.png';
import jinhuaPopoUrl from '../assets/characters/jinhua_popo.png';
import daiqisiUrl from '../assets/characters/daiqisi.png';
import dalunLamaUrl from '../assets/characters/dalun_lama.png';
import xueshanGuideUrl from '../assets/characters/xueshan_guide.png';
import banditUrl from '../assets/characters/bandit.png';
import steleUrl from '../assets/characters/stele.png';
import boatUrl from '../assets/characters/boat.png';
import boatBackUrl from '../assets/characters/boat_back.png';
import chestUrl from '../assets/characters/chest.png';
import chestOpenUrl from '../assets/characters/chest_open.png';

export type CharacterSpriteKey =
  | 'hero'
  | 'hero_walk_f1'
  | 'hero_walk_f2'
  | 'hero_back'
  | 'hero_walk_b1'
  | 'hero_walk_b2'
  | 'hero_battle'
  | 'swordsman'
  | 'hero_blade'
  | 'scholar'
  | 'hero_fist'
  | 'young_hero'
  | 'heroine_green'
  | 'heroine_white'
  | 'heroine_red'
  | 'monk'
  | 'taoist'
  | 'sage'
  | 'old_urchin'
  | 'yang_guo'
  | 'yang_guo_east'
  | 'guo_jing'
  | 'wang_yuyan'
  | 'cheng_lingsu'
  | 'tian_boguang'
  | 'qiao_feng'
  | 'xie_xun'
  | 'saodi_monk'
  | 'feng_qingyang'
  | 'su_xinghe'
  | 'miao_renfeng'
  | 'lin_pingzhi'
  | 'kasli'
  | 'yuan_chengzhi'
  | 'xiao_zhonghui'
  | 'long_master'
  | 'mu_master'
  | 'kong_bala'
  | 'murong_fu'
  | 'ouyang_ke'
  | 'jiumozhi'
  | 'jinlun_fawang'
  | 'huo_du'
  | 'ren_woxing'
  | 'ding_chunqiu'
  | 'xuedao_laozu'
  | 'hong_antong'
  | 'miejue_shitai'
  | 'cheng_kun'
  | 'tian_guinong'
  | 'yan_ji'
  | 'zhaohui'
  | 'beichou'
  | 'di_yun'
  | 'shi_potian'
  | 'huang_yaoshi'
  | 'hong_qigong'
  | 'persian_envoy'
  | 'waiter'
  | 'sect_disciple'
  | 'shaolin_monk'
  | 'jinhua_popo'
  | 'daiqisi'
  | 'dalun_lama'
  | 'xueshan_guide'
  | 'villain_boss'
  | 'elder_villain'
  | 'bandit'
  | 'stele'
  | 'boat'
  | 'boat_back'
  | 'chest'
  | 'chest_open';

export const CHARACTER_SPRITE_URLS: Record<CharacterSpriteKey, string> = {
  hero: heroUrl,
  hero_walk_f1: heroWalkF1Url,
  hero_walk_f2: heroWalkF2Url,
  hero_back: heroBackUrl,
  hero_walk_b1: heroWalkB1Url,
  hero_walk_b2: heroWalkB2Url,
  hero_battle: heroBattleUrl,
  swordsman: swordsmanUrl,
  hero_blade: heroBladeUrl,
  scholar: scholarUrl,
  hero_fist: heroFistUrl,
  young_hero: youngHeroUrl,
  heroine_green: heroineGreenUrl,
  heroine_white: heroineWhiteUrl,
  heroine_red: heroineRedUrl,
  monk: monkUrl,
  taoist: taoistUrl,
  sage: sageUrl,
  old_urchin: oldUrchinUrl,
  yang_guo: yangGuoUrl,
  yang_guo_east: yangGuoEastUrl,
  guo_jing: guoJingUrl,
  wang_yuyan: wangYuyanUrl,
  cheng_lingsu: chengLingsuUrl,
  tian_boguang: tianBoguangUrl,
  qiao_feng: qiaoFengUrl,
  xie_xun: xieXunUrl,
  saodi_monk: saodiMonkUrl,
  feng_qingyang: fengQingyangUrl,
  su_xinghe: suXingheUrl,
  miao_renfeng: miaoRenfengUrl,
  lin_pingzhi: linPingzhiUrl,
  kasli: kasliUrl,
  yuan_chengzhi: yuanChengzhiUrl,
  xiao_zhonghui: xiaoZhonghuiUrl,
  long_master: longMasterUrl,
  mu_master: muMasterUrl,
  kong_bala: kongBalaUrl,
  murong_fu: murongFuUrl,
  ouyang_ke: ouyangKeUrl,
  jiumozhi: jiumozhiUrl,
  jinlun_fawang: jinlunFawangUrl,
  huo_du: huoDuUrl,
  ren_woxing: renWoxingUrl,
  ding_chunqiu: dingChunqiuUrl,
  xuedao_laozu: xuedaoLaozuUrl,
  hong_antong: hongAntongUrl,
  miejue_shitai: miejueShitaiUrl,
  cheng_kun: chengKunUrl,
  tian_guinong: tianGuinongUrl,
  yan_ji: yanJiUrl,
  zhaohui: zhaohuiUrl,
  beichou: beichouUrl,
  di_yun: diYunUrl,
  shi_potian: shiPotianUrl,
  huang_yaoshi: huangYaoshiUrl,
  hong_qigong: hongQigongUrl,
  persian_envoy: persianEnvoyUrl,
  waiter: waiterUrl,
  sect_disciple: sectDiscipleUrl,
  shaolin_monk: shaolinMonkUrl,
  jinhua_popo: jinhuaPopoUrl,
  daiqisi: daiqisiUrl,
  dalun_lama: dalunLamaUrl,
  xueshan_guide: xueshanGuideUrl,
  villain_boss: villainBossUrl,
  elder_villain: elderVillainUrl,
  bandit: banditUrl,
  stele: steleUrl,
  boat: boatUrl,
  boat_back: boatBackUrl,
  chest: chestUrl,
  chest_open: chestOpenUrl,
};

const imageCache = new Map<CharacterSpriteKey, HTMLImageElement>();

export function resolveCharacterSpriteKey(
  name: string,
  sprite?: SpriteSpec,
  portrait?: Partial<PortraitSpec>
): CharacterSpriteKey {
  const n = (name || '').toLowerCase();

  // Protagonist
  if (n.includes('xiao_xiami')) return 'hero';

  // Monuments / plaques / stone steles
  if (
    n.includes('stele') ||
    n.includes('stone_statue') ||
    n.includes('home_altar') ||
    n.includes('altar') ||
    n.includes('sign') ||
    n.includes('plaque') ||
    n.includes('wall') ||
    n.includes('inscription') ||
    n === 'ev.book_02_event.speaker_1' ||
    n === 'ev.book_03_event.speaker_1' ||
    n === 'ev.book_07_event.speaker_1'
  ) {
    return 'stele';
  }

  // 15 Companions (each unique, matched by immutable ASCII ID/key)
  if (n.includes('hu_fei')) return 'hero_blade';
  if (n.includes('duan_yu')) return 'scholar';
  if (n.includes('linghu_chong')) return 'swordsman';
  if (n.includes('zhang_wuji')) return 'young_hero';
  if (n.includes('guo_jing')) return 'guo_jing';
  if (n.includes('huang_rong')) return 'heroine_green';
  if (n.includes('yang_guo')) return 'yang_guo';
  if (n.includes('xiao_longnv')) return 'heroine_white';
  if (n.includes('xu_zhu') || n.includes('xuzhu')) return 'monk';
  if (n.includes('cheng_lingsu')) return 'cheng_lingsu';
  if (n.includes('tian_boguang')) return 'tian_boguang';
  if (n.includes('wang_yuyan')) return 'wang_yuyan';
  if (n.includes('di_yun')) return 'di_yun';
  if (n.includes('shi_potian')) return 'shi_potian';

  // Named Sages, Heroes & Neutral Masters (each unique)
  if (n.includes('zhang_sanfeng')) return 'taoist';
  if (n.includes('nanxian')) return 'sage';
  if (n.includes('beichou')) return 'beichou';
  if (n.includes('huang_yaoshi')) return 'huang_yaoshi';
  if (n.includes('hong_qigong')) return 'hong_qigong';
  if (n.includes('zhou_botong')) return 'old_urchin';
  if (n.includes('su_xinghe')) return 'su_xinghe';
  if (n.includes('qiao_feng')) return 'qiao_feng';
  if (n.includes('xie_xun')) return 'xie_xun';
  if (n.includes('saodi')) return 'saodi_monk';
  if (n.includes('feng_qingyang')) return 'feng_qingyang';
  if (n.includes('miao_renfeng')) return 'miao_renfeng';
  if (n.includes('lin_pingzhi')) return 'lin_pingzhi';
  if (n.includes('xiangxiang') || n.includes('kasli')) return 'kasli';
  if (n.includes('yuan_chengzhi')) return 'yuan_chengzhi';
  if (n.includes('xiao_zhonghui') || n.includes('yuanyang_guard')) return 'xiao_zhonghui';
  if (n.includes('long_master') || n.includes('longmu')) return 'long_master';
  if (n.includes('mu_master')) return 'mu_master';
  if (n.includes('kong_bala') || n.includes('pili_master')) return 'kong_bala';

  // Named Villains & Bosses (each unique)
  if (n.includes('dongfang')) return 'villain_boss';
  if (n.includes('ouyang_feng')) return 'elder_villain';
  if (n.includes('ouyang_ke')) return 'ouyang_ke';
  if (n.includes('murong_fu')) return 'murong_fu';
  if (n.includes('jiumozhi')) return 'jiumozhi';
  if (n.includes('jinlun')) return 'jinlun_fawang';
  if (n.includes('dalun_lama')) return 'dalun_lama';
  if (n.includes('xueshan_guide')) return 'xueshan_guide';
  if (n.includes('huo_du')) return 'huo_du';
  if (n.includes('ren_woxing')) return 'ren_woxing';
  if (n.includes('ding_chunqiu')) return 'ding_chunqiu';
  if (n.includes('xuedao')) return 'xuedao_laozu';
  if (n.includes('hong_antong')) return 'hong_antong';
  if (n.includes('miejue')) return 'miejue_shitai';
  if (n.includes('jinhua_popo')) return 'jinhua_popo';
  if (n.includes('daiqisi')) return 'daiqisi';
  if (n.includes('cheng_kun')) return 'cheng_kun';
  if (n.includes('tian_guinong')) return 'tian_guinong';
  if (n.includes('yan_ji')) return 'yan_ji';
  if (n.includes('zhaohui') || n.includes('desert_general')) return 'zhaohui';
  if (n.includes('persian')) return 'persian_envoy';

  // Generic inn staff, sect guides, disciples, bandits
  if (n.includes('innkeeper') || n.includes('waiter')) return 'waiter';
  if (n.includes('monk') || n.includes('shaolin')) return 'shaolin_monk';
  if (n.includes('wudang') || n.includes('taoist') || n.includes('dao_guide')) return 'taoist';
  if (n.includes('bandit') || n.includes('rogue')) return 'bandit';
  if (n.includes('sparrer')) return 'hero_fist';
  if (n.includes('disciple') || n.includes('guard') || n.includes('ming') || n.includes('bully') || n.includes('doctor')) return 'sect_disciple';

  // Fallback by portrait metadata
  if (portrait) {
    if (portrait.style === 'monk') return 'shaolin_monk';
    if (portrait.gender === 'f') return portrait.style === 'lady' ? 'heroine_green' : 'heroine_red';
    if (portrait.style === 'elder') return 'sage';
    if (portrait.style === 'scholar') return 'scholar';
    if (portrait.style === 'rogue') return 'bandit';
    if (portrait.style === 'hero') return 'young_hero';
    if (portrait.style === 'youth') return 'hero';
  }

  if (sprite?.weapon === 'sword') return 'swordsman';
  if (sprite?.weapon === 'blade') return 'hero_blade';
  if (sprite?.weapon === 'staff') return 'elder_villain';
  return 'sect_disciple';
}

export function getCharacterSpriteImage(key: CharacterSpriteKey): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = imageCache.get(key);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = CHARACTER_SPRITE_URLS[key];
    imageCache.set(key, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function preloadCharacterSprites(): void {
  if (typeof Image === 'undefined') return;
  for (const key of Object.keys(CHARACTER_SPRITE_URLS) as CharacterSpriteKey[]) {
    getCharacterSpriteImage(key);
  }
}
