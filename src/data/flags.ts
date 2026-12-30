/**
 * Story flags produced by events (`setFlag`) or battles (`onVictoryFlags`).
 * Naming: `nanxian_met`, `book_NN_done`, `*_spar_won` / `*_trial_won`, `recruited_*`.
 * Source of truth for authoring; world tests reject flags missing from this list.
 */
export const FLAGS = [
  'binghuo_done',
  'binghuo_reunion_done',
  'book_01_done',
  'book_02_done',
  'book_03_done',
  'book_04_done',
  'book_05_done',
  'book_06_done',
  'book_07_done',
  'book_08_done',
  'book_09_done',
  'book_10_done',
  'book_11_done',
  'book_12_done',
  'book_13_done',
  'book_14_done',
  'fallen_to_evil',
  'feng_qingyang_won',
  'fuwei_done',
  'fuwei_extorted',
  'gaochang_discovered',
  'gaochang_secret_opened',
  'hero_invite_given',
  'hong_qigong_trial_won',
  'huang_yaoshi_trial_won',
  'huashan_won',
  'leigu_ding_triggered',
  'leigu_done',
  'lingshe_done',
  'nanxian_met',
  'pili_done',
  'recruited_cheng_lingsu',
  'recruited_di_yun',
  'recruited_duan_yu',
  'recruited_guo_jing',
  'recruited_hu_fei',
  'recruited_huang_rong',
  'recruited_linghu',
  'recruited_shi_potian',
  'recruited_tian_boguang',
  'recruited_wang_yuyan',
  'recruited_xiaolongnv',
  'recruited_xuzhu',
  'recruited_yang_guo',
  'recruited_yuan_chengzhi',
  'recruited_zhang_wuji',
  'saodi_spar_won',
  'shangshan_token_given',
  'shaolin_blessing_done',
  'shaolin_spar_won',
  'taohua_duo_trial_won',
  'wudang_spar_won',
  'wuliang_statue_seen',
  'xueshan_spar_won',
  'yang_guo_cured',
  'zhou_botong_spar_won',
  'zuoyou_given',
] as const;

export type FlagId = (typeof FLAGS)[number];

/**
 * Flags set directly by game systems (not event `setFlag` or battle `onVictoryFlags`).
 */
export const SYSTEM_PRODUCED_FLAGS = [
  'fallen_to_evil',
  'gaochang_discovered',
] as const satisfies readonly FlagId[];

/**
 * Flags read only by save migration, not produced by events or battles.
 * Keep empty unless a backfill must recognize a legacy flag that content no longer sets.
 */
export const SAVE_MIGRATION_FLAGS = [] as const satisfies readonly FlagId[];
