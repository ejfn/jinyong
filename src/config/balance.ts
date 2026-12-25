import { clamp } from '../core/rng.ts';

/**
 * 集中式数值平衡配置（零 DOM 依赖，供 core / systems / ui 及 Node 测试直接引用）。
 *
 * 后续调参时可在此统一修改：
 * - 战斗公式倍率与毒伤/调息参数
 * - 经验与武学修炼曲线
 * - 切磋递减系数（#9）
 * - 宝箱道德扣除规则（#10）
 * - 队友招募门禁阈值（#11）
 * - 驿马速达费用参数（#12）
 * - 宗师 Boss 护体与动态缩放（#13）
 * - 正邪双线道德分界阈值（#14）
 */
export const BALANCE = {
  combat: {
    /** 王语嫣「武学活字典」光环：全队攻防倍率 */
    wuxueAuraMultiplier: 1.15,
    /** 武功阴/阳属性与施展者属性一致时的伤害加成 */
    alignmentMatchMultiplier: 1.15,
    /** 体力对伤害修正系数下限 / 上限 / 除数 */
    staminaModMin: 0.65,
    staminaModMax: 1.0,
    staminaModDivisor: 280,
    /** 伤害随机浮动区间 [min, min + span) */
    damageVarianceMin: 0.94,
    damageVarianceSpan: 0.12,
    /** 暴击基础概率 / 轻功加成除数 / 暴击伤害倍率 */
    critBaseChance: 0.08,
    critSpdDivisor: 650,
    critMultiplier: 1.35,
    /** 基础伤害公式权重与最低保底伤害 */
    skillPowerWeight: 0.42,
    atkWeight: 1.18,
    masteryWeight: 0.45,
    defWeight: 0.62,
    minDamage: 8,
    /** 中毒回合扣血倍率 / 保底扣血 / 每回合衰减 */
    poisonTickMultiplier: 0.7,
    poisonMinTick: 4,
    poisonDecayPerTurn: 6,
    /** 施毒武功附加毒量：用毒属性系数与下限 */
    poisonSkillScale: 0.25,
    poisonMinApply: 6,
    /** 战斗内调息恢复比例与下限 */
    restHpRatio: 0.08,
    restHpMin: 8,
    restMpRatio: 0.14,
    restMpMin: 12,
    restStaminaGain: 25,
    /** 移动力计算：floor(base + spd / divisor)，钳制在 [min, max] */
    moveRangeBase: 3,
    moveRangeSpdDivisor: 22,
    moveRangeMin: 3,
    moveRangeMax: 6,
    /** 医疗招式对医疗属性的加成系数 */
    medicalSkillStatScale: 0.8,
    /** 战败撤退后恢复的气血/内力比例与内力保底 */
    defeatReviveHpRatio: 0.5,
    defeatReviveMpRatio: 0.5,
    defeatReviveMpMin: 10,
    /** 倒地队友开战时最低气血比例 */
    battleStartReviveHpRatio: 0.2,
    /** 神兵-武学专属契合常规加成倍率（+15%） */
    weaponSynergyStandardMultiplier: 1.15,
    /** 神兵-武学专属契合默认加成倍率（+20%） */
    weaponSynergyDefaultMultiplier: 1.2,
    /** 神兵-武学专属契合高阶加成倍率（+25%） */
    weaponSynergyHighMultiplier: 1.25,
    /** 软猬甲受击反伤比例（按实际受击伤害折算） */
    ruanweiReflectRatio: 0.25,
    /** 反伤最低保底伤害 */
    reflectMinDamage: 4,
    /** 杨过与小龙女同阵存活时的「双剑合璧」伤害加成倍率（+18%） */
    yangLongSynergyMultiplier: 1.18,
    /** 触发杨过/小龙女「双剑合璧」协同加成的武学 ID（仅引用当前已存在技能） */
    yangLongSynergySkillIds: ['yunv_sword', 'yunv_heart', 'anran_palm'] as readonly string[],
  },

  progression: {
    /** 全局经验获取倍率（便于实测热调） */
    expMultiplier: 1.0,
    /** 秘籍修炼全局经验倍率（便于实测热调） */
    manualExpMultiplier: 1.0,
    /** 资质对经验与修炼的修正：base + aptitude / divisor */
    aptitudeExpBase: 0.75,
    aptitudeExpDivisor: 110,
    /** 单场最低经验保底 */
    minExpGain: 10,
    /** 升级所需经验：base + level * perLevel */
    levelUpExpBase: 60,
    levelUpExpPerLevel: 45,
    /** 升级成长参数 */
    levelUpHpBase: 12,
    levelUpHpAptDivisor: 12,
    levelUpMpBase: 10,
    levelUpMpAptDivisor: 14,
    levelUpAtkGain: 3,
    levelUpDefGain: 2,
    levelUpSpdGain: 2,
    /** 秘籍修炼默认每战经验与战斗经验折算系数 */
    manualDefaultExpPerBattle: 24,
    manualBattleExpScale: 0.12,
    /** 武功升级所需经验：base + skillLevel * perLevel */
    skillLevelExpBase: 55,
    skillLevelExpPerLevel: 12,
    /** BattleDef 未指定 expReward 时的默认胜利经验 */
    defaultVictoryExp: 100,
  },

  sparring: {
    /** 重复切磋经验倍率（不锁等级上限） */
    repeatExpMultiplier: 0.75,
    /** 银两按切磋胜利次数递减（第 1 / 2 / 3+ 次） */
    silverDecayMultipliers: [1.0, 0.5, 0.25] as readonly number[],
    /** 常规消耗品按切磋胜利次数递减（第 1 / 2 / 3+ 次） */
    consumableDecayMultipliers: [1.0, 0.5, 0.25] as readonly number[],
    /** 多次切磋后可回退发放的基础小药 ID */
    repeatFallbackConsumableId: 'zhixue_cao',
    /** 切磋等级/进度/队伍羁绊门槛（NPC 保持可见，悬殊时礼貌婉拒） */
    gates: {
      sparring_heluo: {
        maxAvgLevel: 12,
        maxBooks: 3,
      },
      shaolin_spar: {
        maxAvgLevel: 15,
        requireFlagForTooStrong: 'shaolin_spar_won',
      },
      hong_qigong_trial: {
        minAvgLevel: 10,
        minBooks: 3,
        bondCompanions: ['guo_jing', 'huang_rong'] as readonly string[],
        bypassFlag: 'hong_qigong_trial_won',
      },
      feng_qingyang_spar: {
        minAvgLevel: 10,
        minBooks: 3,
        bondCompanions: ['linghu_chong'] as readonly string[],
        bypassFlag: 'feng_qingyang_won',
      },
      huang_yaoshi_trial: {
        minAvgLevel: 10,
        minBooks: 4,
        bondCompanions: ['huang_rong', 'guo_jing'] as readonly string[],
        requireFlag: 'book_05_done',
        bypassFlag: 'huang_yaoshi_trial_won',
      },
      wudang_spar: {
        minAvgLevel: 12,
        minBooks: 4,
        bypassFlag: 'wudang_spar_won',
      },
      saodi_spar: {
        minAvgLevel: 12,
        minBooks: 4,
        bondCompanions: ['xu_zhu'] as readonly string[],
        bypassFlag: 'saodi_spar_won',
      },
    },
  },

  chests: {
    /** 有主民居/普通宝箱默认强取道德惩罚 */
    defaultStealingMoralityPenalty: -2,
    /** 门派宝箱默认强取道德惩罚 */
    sectStealingMoralityPenalty: -3,
  },

  recruitment: {
    /** 虚竹入队最低道德 */
    xuZhuMinMorality: 60,
    /** 郭靖入队最低道德与天书数量 */
    guoJingMinMorality: 65,
    guoJingMinBooks: 3,
    /** 张无忌入队最低道德与天书数量 */
    zhangWujiMinMorality: 60,
    zhangWujiMinBooks: 5,
    /** 令狐冲入队最低天书数量 */
    linghuMinBooks: 2,
    /** 杨过 / 小龙女入队最低天书数量 */
    yangGuoMinBooks: 4,
    xiaoLongnvMinBooks: 4,
    /** 袁承志 / 狄云 / 石破天入队门槛（#57） */
    yuanChengzhiMinBooks: 3,
    diYunMinMorality: 55,
    shiPotianMinBooks: 5,
  },

  travel: {
    /** 驿马速达起步价（两） */
    fastTravelBaseFee: 20,
    /** 每格曼哈顿/欧氏距离递增费用（两） */
    fastTravelFeePerTile: 1.0,
    /** 驿马速达封顶价（两） */
    fastTravelMaxFee: 90,
    /** 「驿马兼程」过场时长（毫秒） */
    fastTravelTransitionMs: 1000,
  },

  bosses: {
    /** T0/T1 宗师单次受击最大掉血占 maxHp 比例（无参战上下文时的默认回退） */
    singleHitCapRatio: {
      T0: 0.38,
      T1: 0.45,
    },
    /** 宗师动态护体区间：单人低级趋近 max 放宽，满编满级趋近 min 收紧（不入存档） */
    singleHitCapDynamic: {
      T0: { min: 0.28, max: 0.48 },
      T1: { min: 0.35, max: 0.55 },
      partySizeWeight: 0.55,
      avgLevelWeight: 0.45,
      basePartySize: 1,
      maxPartySize: 6,
      baseAvgLevel: 8,
      maxAvgLevel: 30,
    },
    /** 桃花岛东邪顽童合并切磋解锁天书数门槛 */
    taohuaDuoMinBooks: 6,
    /** 华山论剑终局战（arena: 'summit'）属性倍率（已按 3~6 位动态人数调平） */
    huashanSummitMultiplier: {
      hp: 1.08,
      atk: 1.05,
      def: 1.05,
    },
    /** 切磋 Boss 随已收集天书数轻微上浮系数 */
    sparringScalePerBook: {
      hp: 0.01,
      atk: 0.006,
      def: 0.006,
    },
    /** 切磋 Boss 随队伍平均等级（超出基础等级部分）轻微上浮系数 */
    sparringScalePerAvgLevel: {
      hp: 0.006,
      atk: 0.004,
      def: 0.004,
    },
    /** 切磋 Boss 动态缩放封顶倍率（防止满级反被惩罚，且始终低于华山论剑倍率） */
    sparringScaleMaxMultiplier: {
      hp: 1.05,
      atk: 1.03,
      def: 1.03,
    },
    /** 切磋 Boss 等级上浮起算等级 */
    sparringScaleBaseLevel: 5,
    /** 华山论剑终局动态编队、宿敌亲和度与替补 T1 晋升补正（#56） */
    summit: {
      minTeamSize: 3,
      maxTeamSize: 6,
      /** 按我方人数（1..6）映射华山论剑 Boss 数量：1-2 人打 3、3 人打 4、4 人打 5、5-6 人打 6 */
      teamSizeByPartySize: [3, 3, 4, 5, 6, 6] as readonly number[],
      coreBaseScore: 100,
      reserveBaseScore: 60,
      rivalAffinityBonus: 50,
      t1PromotionMultiplier: {
        hp: 1.25,
        atk: 1.12,
        def: 1.12,
      },
      pools: {
        huashan_summit_righteous: {
          core: ['dongfang_bubai', 'ouyang_feng', 'jinlun_fawang'] as readonly string[],
          reserve: ['ren_woxing', 'jiumozhi', 'hong_antong', 'cheng_kun'] as readonly string[],
        },
        huashan_summit_evil: {
          core: ['qiao_feng', 'zhang_sanfeng', 'saodi_monk'] as readonly string[],
          reserve: ['feng_qingyang', 'longmu_master', 'huang_yaoshi', 'hong_qigong', 'zhou_botong', 'mu_master'] as readonly string[],
        },
        huashan_summit_battle: {
          core: ['qiao_feng', 'dongfang_bubai', 'zhang_sanfeng'] as readonly string[],
          reserve: ['saodi_monk', 'jinlun_fawang', 'ouyang_feng', 'longmu_master', 'feng_qingyang'] as readonly string[],
        },
      },
      rivalAffinity: {
        linghu_chong: ['dongfang_bubai', 'feng_qingyang', 'ren_woxing'],
        guo_jing: ['ouyang_feng', 'jinlun_fawang', 'zhou_botong'],
        huang_rong: ['ouyang_feng', 'jinlun_fawang'],
        yang_guo: ['jinlun_fawang', 'ouyang_feng'],
        xiao_longnv: ['jinlun_fawang'],
        zhang_wuji: ['cheng_kun', 'zhang_sanfeng'],
        qiao_feng: ['jiumozhi', 'saodi_monk'],
        duan_yu: ['jiumozhi', 'saodi_monk'],
        xu_zhu: ['jiumozhi', 'saodi_monk'],
      } as Record<string, readonly string[]>,
    },
  },

  morality: {
    min: 0,
    max: 100,
    initial: 50,
    /** 正派线门槛（>=） */
    righteousThreshold: 60,
    /** 邪派线门槛（<） */
    evilThreshold: 40,
  },

  intel: {
    /** 北丑居付费精准天书情报价格（按前/中/后期档位） */
    bookIntelPrice: {
      early: 80,
      mid: 140,
      late: 220,
    },
    /** 北丑居限量稀货价格（两） */
    rareGoods: {
      tianwangPillPrice: 260,
      shengshengPillPrice: 220,
      piliBombPackPrice: 180,
      bingpoNeedlePackPrice: 140,
    },
  },
} as const;

export type BossTier = keyof typeof BALANCE.bosses.singleHitCapRatio;
export type SparringGateId = keyof typeof BALANCE.sparring.gates;
export type SparringGateVerdict = 'allowed' | 'too_weak' | 'too_strong';

type SparringGateConfig = {
  minAvgLevel?: number;
  maxAvgLevel?: number;
  minBooks?: number;
  maxBooks?: number;
  bondCompanions?: readonly string[];
  requireFlag?: string;
  requireFlagForTooStrong?: string;
  bypassFlag?: string;
};

/**
 * Evaluate whether the party is appropriately matched for a sparring NPC.
 * Shared by EventRunner (polite decline) and NPC migration (hide/retire).
 */
export function evaluateSparringGate(
  state: {
    party?: readonly { id: string; level?: number }[];
    collectedBooks?: readonly string[];
    flags?: Record<string, boolean>;
  },
  gateId: SparringGateId
): SparringGateVerdict {
  const cfg = BALANCE.sparring.gates[gateId] as SparringGateConfig;
  const party = state.party || [];
  const avgLevel =
    party.length > 0 ? party.reduce((sum, m) => sum + (m.level || 1), 0) / party.length : 1;
  const books = (state.collectedBooks || []).length;
  const flags = state.flags || {};

  if (cfg.maxAvgLevel !== undefined) {
    const levelTooHigh = avgLevel >= cfg.maxAvgLevel;
    const booksOk = cfg.maxBooks === undefined || books >= cfg.maxBooks;
    const flagOk = !cfg.requireFlagForTooStrong || Boolean(flags[cfg.requireFlagForTooStrong]);
    if (levelTooHigh && booksOk && flagOk) return 'too_strong';
    return 'allowed';
  }

  if (cfg.minAvgLevel !== undefined) {
    if (cfg.bypassFlag && flags[cfg.bypassFlag]) return 'allowed';
    if (cfg.requireFlag && !flags[cfg.requireFlag]) return 'too_weak';
    const hasBond = Boolean(cfg.bondCompanions?.some((id) => party.some((m) => m.id === id)));
    const levelOk = avgLevel >= cfg.minAvgLevel;
    const booksOk = cfg.minBooks !== undefined && books >= cfg.minBooks;
    if (levelOk || booksOk || hasBond) return 'allowed';
    return 'too_weak';
  }

  return 'allowed';
}

/**
 * 根据此前切磋胜利次数返回对应递减倍率；超出档位后取最后一档。
 */
export function getSparringDecayMultiplier(
  priorWins: number,
  tiers: readonly number[] = BALANCE.sparring.silverDecayMultipliers
): number {
  if (tiers.length === 0) return 1.0;
  const idx = clamp(Math.floor(Math.max(0, priorWins)), 0, tiers.length - 1);
  return tiers[idx];
}

/**
 * 根据参战队伍人数与平均等级动态计算 T0/T1 宗师护体单次掉血比例（严格钳制在 [min, max]）。
 * 单人低级趋近 max 适度放宽，满编满级趋近 min 收紧。
 */
export function calculateBossSingleHitCapRatio(
  tier: BossTier,
  partySize: number,
  avgLevel: number
): number {
  const cfg = BALANCE.bosses.singleHitCapDynamic;
  const range = cfg[tier];
  const sizeSpan = Math.max(1, cfg.maxPartySize - cfg.basePartySize);
  const levelSpan = Math.max(1, cfg.maxAvgLevel - cfg.baseAvgLevel);
  const sizeFactor = clamp((partySize - cfg.basePartySize) / sizeSpan, 0, 1);
  const levelFactor = clamp((avgLevel - cfg.baseAvgLevel) / levelSpan, 0, 1);
  const tightness = clamp(sizeFactor * cfg.partySizeWeight + levelFactor * cfg.avgLevelWeight, 0, 1);
  return range.max - tightness * (range.max - range.min);
}

/**
 * 计算驿马速达费用：距离 <= 0（当前位置）免费，否则钳制在 [起步价, 封顶价] 内并取整。
 */
export function calculateFastTravelFee(distanceTiles: number): number {
  if (!Number.isFinite(distanceTiles) || distanceTiles <= 0) return 0;
  const raw = Math.round(
    BALANCE.travel.fastTravelBaseFee + distanceTiles * BALANCE.travel.fastTravelFeePerTile
  );
  return clamp(raw, BALANCE.travel.fastTravelBaseFee, BALANCE.travel.fastTravelMaxFee);
}

/**
 * 按我方参战人数返回华山论剑 Boss 数量（1-2 人打 3、3 人打 4、4 人打 5、5-6 人打 6）。
 */
export function getSummitTeamSize(partySize: number): number {
  const table = BALANCE.bosses.summit.teamSizeByPartySize;
  const idx = clamp(Math.floor(partySize || 1), 1, table.length) - 1;
  return table[idx];
}
