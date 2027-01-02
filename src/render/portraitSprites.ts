import type { PortraitSpec } from '../types.ts';

import xiaoxiamiUrl from '../assets/portraits/xiaoxiami.jpg';
import yangGuoUrl from '../assets/portraits/yang_guo.jpg';
import guoJingUrl from '../assets/portraits/guo_jing.jpg';
import xiaoLongnvUrl from '../assets/portraits/xiao_longnv.jpg';
import duanYuUrl from '../assets/portraits/duan_yu.jpg';
import huangRongUrl from '../assets/portraits/huang_rong.jpg';
import huFeiUrl from '../assets/portraits/hu_fei.jpg';
import linghuChongUrl from '../assets/portraits/linghu_chong.jpg';
import zhangWujiUrl from '../assets/portraits/zhang_wuji.jpg';
import wangYuyanUrl from '../assets/portraits/wang_yuyan.jpg';
import xuzhuUrl from '../assets/portraits/xuzhu.jpg';
import chengLingsuUrl from '../assets/portraits/cheng_lingsu.jpg';
import tianBoguangUrl from '../assets/portraits/tian_boguang.jpg';
import zhangSanfengUrl from '../assets/portraits/zhang_sanfeng.jpg';
import nanxianUrl from '../assets/portraits/nanxian.jpg';
import zhouBotongUrl from '../assets/portraits/zhou_botong.jpg';
import suXingheUrl from '../assets/portraits/su_xinghe.jpg';
import qiaoFengUrl from '../assets/portraits/qiao_feng.jpg';
import xieXunUrl from '../assets/portraits/xie_xun.jpg';
import saodiMonkUrl from '../assets/portraits/saodi_monk.jpg';
import fengQingyangUrl from '../assets/portraits/feng_qingyang.jpg';
import miaoRenfengUrl from '../assets/portraits/miao_renfeng.jpg';
import linPingzhiUrl from '../assets/portraits/lin_pingzhi.jpg';
import kasliUrl from '../assets/portraits/kasli.jpg';
import yuanChengzhiUrl from '../assets/portraits/yuan_chengzhi.jpg';
import xiaoZhonghuiUrl from '../assets/portraits/xiao_zhonghui.jpg';
import longMasterUrl from '../assets/portraits/long_master.jpg';
import muMasterUrl from '../assets/portraits/mu_master.jpg';
import kongBalaUrl from '../assets/portraits/kong_bala.jpg';
import dongfangUrl from '../assets/portraits/dongfang.jpg';
import elderVillainUrl from '../assets/portraits/elder_villain.jpg';
import ouyangKeUrl from '../assets/portraits/ouyang_ke.jpg';
import murongFuUrl from '../assets/portraits/murong_fu.jpg';
import jiumozhiUrl from '../assets/portraits/jiumozhi.jpg';
import jinlunFawangUrl from '../assets/portraits/jinlun_fawang.jpg';
import huoDuUrl from '../assets/portraits/huo_du.jpg';
import renWoxingUrl from '../assets/portraits/ren_woxing.jpg';
import dingChunqiuUrl from '../assets/portraits/ding_chunqiu.jpg';
import xuedaoLaozuUrl from '../assets/portraits/xuedao_laozu.jpg';
import hongAntongUrl from '../assets/portraits/hong_antong.jpg';
import miejueShitaiUrl from '../assets/portraits/miejue_shitai.jpg';
import chengKunUrl from '../assets/portraits/cheng_kun.jpg';
import tianGuinongUrl from '../assets/portraits/tian_guinong.jpg';
import yanJiUrl from '../assets/portraits/yan_ji.jpg';
import zhaohuiUrl from '../assets/portraits/zhaohui.jpg';
import beichouUrl from '../assets/portraits/beichou.jpg';
import diYunUrl from '../assets/portraits/di_yun.jpg';
import shiPotianUrl from '../assets/portraits/shi_potian.jpg';
import huangYaoshiUrl from '../assets/portraits/huang_yaoshi.jpg';
import hongQigongUrl from '../assets/portraits/hong_qigong.jpg';
import persianEnvoyUrl from '../assets/portraits/persian_envoy.jpg';
import innkeeperUrl from '../assets/portraits/innkeeper.jpg';
import sectDiscipleUrl from '../assets/portraits/sect_disciple.jpg';
import shaolinMonkUrl from '../assets/portraits/shaolin_monk.jpg';
import jinhuaPopoUrl from '../assets/portraits/jinhua_popo.jpg';
import daiqisiUrl from '../assets/portraits/daiqisi.jpg';
import dalunLamaUrl from '../assets/portraits/dalun_lama.jpg';
import xueshanGuideUrl from '../assets/portraits/xueshan_guide.jpg';
import steleUrl from '../assets/portraits/stele.jpg';
import rogueUrl from '../assets/portraits/rogue.jpg';

export type PortraitKey =
  | 'xiaoxiami'
  | 'yang_guo'
  | 'guo_jing'
  | 'xiao_longnv'
  | 'duan_yu'
  | 'huang_rong'
  | 'hu_fei'
  | 'linghu_chong'
  | 'zhang_wuji'
  | 'wang_yuyan'
  | 'xuzhu'
  | 'cheng_lingsu'
  | 'tian_boguang'
  | 'zhang_sanfeng'
  | 'nanxian'
  | 'zhou_botong'
  | 'su_xinghe'
  | 'qiao_feng'
  | 'xie_xun'
  | 'saodi_monk'
  | 'feng_qingyang'
  | 'miao_renfeng'
  | 'lin_pingzhi'
  | 'kasli'
  | 'yuan_chengzhi'
  | 'xiao_zhonghui'
  | 'long_master'
  | 'mu_master'
  | 'kong_bala'
  | 'dongfang'
  | 'elder_villain'
  | 'ouyang_ke'
  | 'murong_fu'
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
  | 'innkeeper'
  | 'sect_disciple'
  | 'shaolin_monk'
  | 'jinhua_popo'
  | 'daiqisi'
  | 'dalun_lama'
  | 'xueshan_guide'
  | 'stele'
  | 'rogue';

export const PORTRAIT_URLS: Record<PortraitKey, string> = {
  xiaoxiami: xiaoxiamiUrl,
  yang_guo: yangGuoUrl,
  guo_jing: guoJingUrl,
  xiao_longnv: xiaoLongnvUrl,
  duan_yu: duanYuUrl,
  huang_rong: huangRongUrl,
  hu_fei: huFeiUrl,
  linghu_chong: linghuChongUrl,
  zhang_wuji: zhangWujiUrl,
  wang_yuyan: wangYuyanUrl,
  xuzhu: xuzhuUrl,
  cheng_lingsu: chengLingsuUrl,
  tian_boguang: tianBoguangUrl,
  zhang_sanfeng: zhangSanfengUrl,
  nanxian: nanxianUrl,
  zhou_botong: zhouBotongUrl,
  su_xinghe: suXingheUrl,
  qiao_feng: qiaoFengUrl,
  xie_xun: xieXunUrl,
  saodi_monk: saodiMonkUrl,
  feng_qingyang: fengQingyangUrl,
  miao_renfeng: miaoRenfengUrl,
  lin_pingzhi: linPingzhiUrl,
  kasli: kasliUrl,
  yuan_chengzhi: yuanChengzhiUrl,
  xiao_zhonghui: xiaoZhonghuiUrl,
  long_master: longMasterUrl,
  mu_master: muMasterUrl,
  kong_bala: kongBalaUrl,
  dongfang: dongfangUrl,
  elder_villain: elderVillainUrl,
  ouyang_ke: ouyangKeUrl,
  murong_fu: murongFuUrl,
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
  innkeeper: innkeeperUrl,
  sect_disciple: sectDiscipleUrl,
  shaolin_monk: shaolinMonkUrl,
  jinhua_popo: jinhuaPopoUrl,
  daiqisi: daiqisiUrl,
  dalun_lama: dalunLamaUrl,
  xueshan_guide: xueshanGuideUrl,
  stele: steleUrl,
  rogue: rogueUrl,
};

export function resolvePortraitKey(name: string, portrait?: Partial<PortraitSpec>): PortraitKey {
  const n = (name || '').toLowerCase();

  // Protagonist & 15 Companions (matched by immutable ASCII ID/key)
  if (n.includes('xiao_xiami')) return 'xiaoxiami';
  if (n.includes('hu_fei')) return 'hu_fei';
  if (n.includes('duan_yu')) return 'duan_yu';
  if (n.includes('linghu_chong')) return 'linghu_chong';
  if (n.includes('zhang_wuji')) return 'zhang_wuji';
  if (n.includes('guo_jing')) return 'guo_jing';
  if (n.includes('huang_rong')) return 'huang_rong';
  if (n.includes('yang_guo')) return 'yang_guo';
  if (n.includes('xiao_longnv')) return 'xiao_longnv';
  if (n.includes('xu_zhu') || n.includes('xuzhu')) return 'xuzhu';
  if (n.includes('cheng_lingsu')) return 'cheng_lingsu';
  if (n.includes('tian_boguang')) return 'tian_boguang';
  if (n.includes('wang_yuyan')) return 'wang_yuyan';
  if (n.includes('di_yun')) return 'di_yun';
  if (n.includes('shi_potian')) return 'shi_potian';

  // Named Sages, Heroes & Neutral Masters
  if (n.includes('zhang_sanfeng')) return 'zhang_sanfeng';
  if (n.includes('nanxian')) return 'nanxian';
  if (n.includes('beichou')) return 'beichou';
  if (n.includes('huang_yaoshi')) return 'huang_yaoshi';
  if (n.includes('hong_qigong')) return 'hong_qigong';
  if (n.includes('zhou_botong')) return 'zhou_botong';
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

  // Named Villains & Bosses
  if (n.includes('dongfang')) return 'dongfang';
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

  // Monuments, stone steles & wooden plaques
  if (
    n.includes('stele') ||
    n.includes('stone_statue') ||
    n.includes('home_altar') ||
    n.includes('altar') ||
    n.includes('sign') ||
    n.includes('plaque') ||
    n.includes('wall') ||
    n.includes('inscription') ||
    n.includes('heimu') ||
    n.includes('bright_peak') ||
    n === 'ev.book_02_event.speaker_1' ||
    n === 'ev.book_03_event.speaker_1' ||
    n === 'ev.book_07_event.speaker_1'
  ) {
    return 'stele';
  }

  // Generic inn staff, sect guides, disciples, guards, bandits
  if (n.includes('innkeeper') || n.includes('waiter')) return 'innkeeper';
  if (n.includes('monk') || n.includes('shaolin')) return 'shaolin_monk';
  if (n.includes('wudang') || n.includes('taoist') || n.includes('dao_guide')) return 'zhang_sanfeng';
  if (n.includes('disciple') || n.includes('guard') || n.includes('ming') || n.includes('bully') || n.includes('doctor')) return 'sect_disciple';
  if (n.includes('bandit') || n.includes('sparrer') || n.includes('rogue')) return 'rogue';

  // Fallback by portrait metadata
  if (portrait) {
    if (portrait.style === 'monk') return 'shaolin_monk';
    if (portrait.gender === 'f') {
      if (portrait.style === 'elder') return 'miejue_shitai';
      return portrait.style === 'lady' ? 'huang_rong' : 'xiao_longnv';
    }
    if (portrait.style === 'elder') return 'nanxian';
    if (portrait.style === 'scholar') return 'duan_yu';
    if (portrait.style === 'rogue') return 'rogue';
    if (portrait.style === 'hero') return 'guo_jing';
    if (portrait.style === 'youth') return 'xiaoxiami';
  }

  return 'rogue';
}
