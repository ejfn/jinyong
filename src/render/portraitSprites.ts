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
  stele: steleUrl,
  rogue: rogueUrl,
};

export function resolvePortraitKey(name: string, portrait?: Partial<PortraitSpec>): PortraitKey {
  const n = name || '';

  // Protagonist & 12 Companions (all unique)
  if (n.includes('小虾米')) return 'xiaoxiami';
  if (n.includes('胡斐')) return 'hu_fei';
  if (n.includes('段誉')) return 'duan_yu';
  if (n.includes('令狐冲')) return 'linghu_chong';
  if (n.includes('张无忌')) return 'zhang_wuji';
  if (n.includes('郭靖')) return 'guo_jing';
  if (n.includes('黄蓉')) return 'huang_rong';
  if (n.includes('杨过')) return 'yang_guo';
  if (n.includes('小龙女')) return 'xiao_longnv';
  if (n.includes('虚竹')) return 'xuzhu';
  if (n.includes('程灵素')) return 'cheng_lingsu';
  if (n.includes('田伯光')) return 'tian_boguang';
  if (n.includes('王语嫣')) return 'wang_yuyan';
  if (n.includes('狄云')) return 'di_yun';
  if (n.includes('石破天')) return 'shi_potian';

  // Named Sages, Heroes & Neutral Masters (all unique)
  if (n.includes('张三丰')) return 'zhang_sanfeng';
  if (n.includes('南贤')) return 'nanxian';
  if (n.includes('北丑')) return 'beichou';
  if (n.includes('黄药师') || n.includes('东邪')) return 'huang_yaoshi';
  if (n.includes('洪七公') || n.includes('北丐')) return 'hong_qigong';
  if (n.includes('周伯通') || n.includes('老顽童')) return 'zhou_botong';
  if (n.includes('苏星河')) return 'su_xinghe';
  if (n.includes('乔峰') || n.includes('萧峰')) return 'qiao_feng';
  if (n.includes('谢逊')) return 'xie_xun';
  if (n.includes('扫地')) return 'saodi_monk';
  if (n.includes('风清扬')) return 'feng_qingyang';
  if (n.includes('苗人凤')) return 'miao_renfeng';
  if (n.includes('林平之')) return 'lin_pingzhi';
  if (n.includes('香香')) return 'kasli';
  if (n.includes('袁承志')) return 'yuan_chengzhi';
  if (n.includes('萧中慧')) return 'xiao_zhonghui';
  if (n.includes('龙岛主')) return 'long_master';
  if (n.includes('木岛主')) return 'mu_master';
  if (n.includes('孔八拉')) return 'kong_bala';

  // Named Villains & Bosses (all unique)
  if (n.includes('东方不败')) return 'dongfang';
  if (n.includes('欧阳锋')) return 'elder_villain';
  if (n.includes('欧阳克')) return 'ouyang_ke';
  if (n.includes('慕容复')) return 'murong_fu';
  if (n.includes('鸠摩智')) return 'jiumozhi';
  if (n.includes('金轮')) return 'jinlun_fawang';
  if (n.includes('霍都')) return 'huo_du';
  if (n.includes('任我行')) return 'ren_woxing';
  if (n.includes('丁春秋')) return 'ding_chunqiu';
  if (n.includes('血刀')) return 'xuedao_laozu';
  if (n.includes('洪安通')) return 'hong_antong';
  if (n.includes('灭绝')) return 'miejue_shitai';
  if (n.includes('成昆')) return 'cheng_kun';
  if (n.includes('田归农')) return 'tian_guinong';
  if (n.includes('阎基')) return 'yan_ji';
  if (n.includes('兆惠')) return 'zhaohui';
  if (n.includes('波斯')) return 'persian_envoy';

  // Monuments, stone steles & wooden plaques
  if (
    n.includes('石碑') ||
    n.includes('木牌') ||
    n.includes('石壁') ||
    n.includes('刻字') ||
    n.includes('碑') ||
    n === '黑木崖' ||
    n === '光明顶'
  ) {
    return 'stele';
  }

  // Generic inn staff, sect guides, disciples, guards, bandits
  if (n.includes('店小二') || n.includes('掌柜') || n.includes('小二')) return 'innkeeper';
  if (n.includes('知客僧') || n.includes('少林') || n.includes('僧')) return 'shaolin_monk';
  if (n.includes('武当') || n.includes('道长')) return 'zhang_sanfeng';
  if (n.includes('弟子') || n.includes('守卫') || n.includes('卫') || n.includes('众')) return 'sect_disciple';
  if (n.includes('山贼') || n.includes('豪客') || n.includes('贼') || n.includes('匪')) {
    return 'rogue';
  }

  // Fallback by portrait metadata
  if (portrait) {
    if (portrait.style === 'monk') return 'shaolin_monk';
    if (portrait.gender === 'f') {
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
