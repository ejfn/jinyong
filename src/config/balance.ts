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
 * - 宗师 Boss 档位与动态缩放（#13）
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
    /** 习得凌波微步后额外移动格数，并可突破常规 6 格上限 */
    lingboMoveBonus: 1,
    lingboMoveRangeMax: 7,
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
    /** 不同品阶武学 Lv.1–10 阶梯式伤害倍率（非线性跃升，满级质变） */
    skillLevelDamageMultiplier: {
      common: [1.0, 1.01, 1.03, 1.05, 1.08, 1.11, 1.15, 1.20, 1.25, 1.32] as readonly number[],
      elite: [1.0, 1.02, 1.04, 1.07, 1.10, 1.14, 1.19, 1.25, 1.32, 1.44] as readonly number[],
      supreme: [1.0, 1.02, 1.05, 1.08, 1.12, 1.17, 1.24, 1.33, 1.44, 1.62] as readonly number[],
    },
    /** 左右互搏学会即满级，出招必定双连击 */
    zuoyouHuboTriggerRate: 1.0,
  },

  progression: {
    /** 全局经验获取倍率（便于实测热调） */
    expMultiplier: 1.0,
    /** 秘籍修炼全局经验倍率（便于实测热调） */
    manualExpMultiplier: 1.0,
    /** 资质对经验与修炼的修正：base + aptitude / divisor */
    aptitudeExpBase: 0.75,
    aptitudeExpDivisor: 110,
    /** 资质对武学秘籍修炼的专属修正：拉开低资质与高资质的练功速度差距 */
    manualAptitudeBase: 0.45,
    manualAptitudeDivisor: 75,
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
    /** 武功升级基础经验表（Lv.1→2 至 Lv.9→10）：1–5 平滑，6–10 陡增 */
    skillLevelExpTable: [45, 60, 80, 105, 140, 185, 245, 325, 430] as readonly number[],
    /** 不同品阶武学修炼经验倍率（神功难练，满级回报更高） */
    skillTierExpMultiplier: {
      common: 1.0,
      elite: 1.18,
      supreme: 1.35,
    },
    /** 武学威力非线性成长曲线（Lv.1–10），10 级提供显著质变 */
    skillPowerCurve: [0.0, 0.06, 0.13, 0.21, 0.31, 0.43, 0.57, 0.73, 0.91, 1.15] as readonly number[],
    /** 不同品阶武学满级威力上限倍率 */
    skillTierMaxPowerMultiplier: {
      common: 1.0,
      elite: 1.06,
      supreme: 1.15,
    },
    /** 低级敌人武学经验衰减规则（按对手档位区分）：levelGap = charLevel - enemyLevel */
    lowLevelSkillExpDecay: {
      /** 普通/一流敌人（非 Boss）：超过 safeGap 后每级 -15%，最低 15% */
      normal: { safeGap: 3, decayPerLevel: 0.15, minMultiplier: 0.15 },
      /** T1 宗师：宽容安全差（10 级内满额），超出后温和衰减（每级 -5%），保底 70% */
      T1: { safeGap: 10, decayPerLevel: 0.05, minMultiplier: 0.7 },
      /** T0 顶峰宗师（全游戏最高档位）：不衰减（恒 1.0） */
      T0: { safeGap: 99, decayPerLevel: 0, minMultiplier: 1.0 },
    },
    /** 多宗师（仅限 T0 / T1）经验叠加规则：由高到低排序，第 1 位 1.0，其后逐位乘以 decayRatio，总倍率封顶 maxMultiplier */
    multiBossExpBonus: {
      decayRatio: 0.35,
      maxMultiplier: 1.6,
    },
    /** BattleDef 未指定 expReward 时的默认胜利经验 */
    defaultVictoryExp: 100,
  },

  sparring: {
    /** 重复切磋经验倍率（不锁等级上限，提升中期切磋收益以减少后期集中刷扫地僧） */
    repeatExpMultiplier: 0.85,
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
        maxAvgLevel: 20,
        maxBooks: 9,
        requireFlagForTooStrong: 'shaolin_spar_won',
      },
      hong_qigong_trial: {
        minAvgLevel: 8,
        minBooks: 2,
        bondCompanions: ['guo_jing', 'huang_rong'] as readonly string[],
        bypassFlag: 'hong_qigong_trial_won',
      },
      feng_qingyang_spar: {
        minAvgLevel: 9,
        minBooks: 2,
        bondCompanions: ['linghu_chong'] as readonly string[],
        bypassFlag: 'feng_qingyang_won',
      },
      huang_yaoshi_trial: {
        minAvgLevel: 11,
        minBooks: 3,
        bondCompanions: ['huang_rong', 'guo_jing'] as readonly string[],
        requireFlag: 'book_05_done',
        bypassFlag: 'huang_yaoshi_trial_won',
      },
      wudang_spar: {
        minAvgLevel: 13,
        minBooks: 4,
        bypassFlag: 'wudang_spar_won',
      },
      xueshan_monk_spar: {
        maxAvgLevel: 22,
        maxBooks: 12,
        requireFlagForTooStrong: 'xueshan_spar_won',
      },
      saodi_spar: {
        minAvgLevel: 20,
        minBooks: 9,
        requireAllConditions: true,
        requireFlag: 'shaolin_spar_won',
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
    guoJingMinMorality: 60,
    guoJingMinBooks: 3,
    /** 张无忌入队最低道德与天书数量（光明顶决战前即可入隊） */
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
    shiPotianMinBooks: 3,
  },

  travel: {
    /** 驿马速达起步价（两） */
    fastTravelBaseFee: 20,
    /** 每格曼哈顿/欧氏距离递增费用（两） */
    fastTravelFeePerTile: 1.0,
    /** 驿马速达封顶价（两，1–2 人基础价） */
    fastTravelMaxFee: 90,
    /** 按出战人数（1..6）映射驿马费率倍率：1–2 人 1×、3–4 人 2×、5–6 人 3× */
    fastTravelPartyFeeMultiplier: [1, 1, 2, 2, 3, 3] as readonly number[],
    /** 「驿马兼程」过场时长（毫秒） */
    fastTravelTransitionMs: 1000,
  },

  bosses: {
    /** 桃花岛东邪顽童合并切磋解锁天书数门槛 */
    taohuaDuoMinBooks: 6,
    /** 华山论剑终局战（arena: 'summit'）属性倍率（已按 3~6 位动态人数调平） */
    huashanSummitMultiplier: {
      hp: 1.45,
      atk: 1.20,
      def: 1.20,
    },
    /** 切磋 Boss 随已收集天书数轻微上浮系数 */
    sparringScalePerBook: {
      hp: 0.012,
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
      hp: 1.32,
      atk: 1.14,
      def: 1.14,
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
        atk: 1.03,
        def: 1.05,
      },
      /** 华山论剑终局 Boss 相对常规切磋形态上浮等级（再拆半档） */
      levelBonus: 2,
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
    initial: 60,
    /** 正派线门槛（>=） */
    righteousThreshold: 60,
    /** 邪派线门槛（<） */
    evilThreshold: 40,
    /** 堕入邪道后正向道德增量倍率 */
    evilRedemptionGainMultiplier: 0.5,
    /** 正派同伴離隊道德緩衝差值（低於「招募道德門檻 - 5」時自動離隊） */
    righteousLeaveDelta: 5,
    /** 正派同伴自動離隊道德底線（統一為招募道德門檻 - 5，保留於 roster 以便道德回升至招募門檻後重邀） */
    righteousLeaveThresholds: {
      guo_jing: 55,
      zhang_wuji: 55,
      xu_zhu: 55,
      di_yun: 50,
    } as Record<string, number>,
  },

  tokens: {
    /** 南贤授予赏善罚恶令所需天书数 */
    shangshanTokenMinBooks: 5,
  },

  piliShop: {
    /** 霹雳堂孔八拉常驻火器商店价格（两） */
    piliBombPackPrice: 160,
    hanshaPackPrice: 140,
    feihuangPackPrice: 50,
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
      bingpoNeedlePackPrice: 140,
    },
  },

  /** NPC 数值档位参考区间（供单测校验普通 / 一流 / 准宗师&五绝 T1 / 顶级宗师 T0 梯度分层） */
  npcTiers: {
    common: { minLevel: 2, maxLevel: 7, minHp: 75, maxHp: 300 },
    firstRate: { minLevel: 8, maxLevel: 14, minHp: 320, maxHp: 780 },
    grandmasterT1: { minLevel: 16, maxLevel: 22, minHp: 1100, maxHp: 1850 },
    apexT0: { minLevel: 23, maxLevel: 26, minHp: 2100, maxHp: 2950 },
  },
} as const;

export type BossTier = 'T0' | 'T1';
export type SkillTier = 'common' | 'elite' | 'supreme';
export type SparringGateId = keyof typeof BALANCE.sparring.gates;
export type SparringGateVerdict = 'allowed' | 'too_weak' | 'too_strong';

type SparringGateConfig = {
  minAvgLevel?: number;
  maxAvgLevel?: number;
  minBooks?: number;
  maxBooks?: number;
  requireAllConditions?: boolean;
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
    if (cfg.requireAllConditions) {
      if (levelOk && (cfg.minBooks === undefined || booksOk)) return 'allowed';
      return 'too_weak';
    }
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
 * 按武学等级与品阶返回升至下一级所需修炼经验。
 */
export function getSkillExpForNextLevel(level: number, tier: SkillTier = 'common'): number {
  const table = BALANCE.progression.skillLevelExpTable;
  const idx = clamp(Math.floor(level || 1), 1, table.length) - 1;
  return Math.round(table[idx] * BALANCE.progression.skillTierExpMultiplier[tier]);
}

/**
 * 按武学等级与品阶返回阶梯式伤害倍率。
 */
export function getSkillLevelDamageMultiplier(level: number, tier: SkillTier = 'common'): number {
  const table = BALANCE.combat.skillLevelDamageMultiplier[tier];
  const idx = clamp(Math.floor(level || 1), 1, table.length) - 1;
  return table[idx];
}

/**
 * 左右互搏学会即满级，触发双连击概率恒为 100%。
 * `level` 仅保留给旧调用点；未学会时不要调用本函数。
 */
export function getZuoyouHuboTriggerRateForLevel(_level?: number): number {
  return BALANCE.combat.zuoyouHuboTriggerRate;
}

/**
 * 计算低级敌人对武学修炼经验的衰减倍率（按 normal / T1 / T0 档位区分）。
 * 未传入 enemyLevel 时返回 1.0；T0 顶峰宗师不衰减；T1 宗师温和衰减；普通怪严格衰减。
 */
export function calculateLowLevelSkillExpMultiplier(
  charLevel: number,
  enemyLevel?: number,
  bossTier?: BossTier
): number {
  if (enemyLevel === undefined || !Number.isFinite(enemyLevel)) return 1.0;
  const cfg = bossTier
    ? BALANCE.progression.lowLevelSkillExpDecay[bossTier]
    : BALANCE.progression.lowLevelSkillExpDecay.normal;
  const gap = Math.max(0, (charLevel || 1) - enemyLevel);
  if (gap <= cfg.safeGap) return 1.0;
  const raw = 1.0 - (gap - cfg.safeGap) * cfg.decayPerLevel;
  return Math.max(cfg.minMultiplier, Number(raw.toFixed(4)));
}

export type EnemyExpProfile = {
  level: number;
  bossTier?: BossTier;
};

function sortBossProfilesDesc(enemies: readonly EnemyExpProfile[]): EnemyExpProfile[] {
  const tierRank = (tier?: BossTier): number => (tier === 'T0' ? 2 : tier === 'T1' ? 1 : 0);
  return enemies
    .filter((e) => e.bossTier === 'T0' || e.bossTier === 'T1')
    .sort((a, b) => tierRank(b.bossTier) - tierRank(a.bossTier) || (b.level || 1) - (a.level || 1));
}

/**
 * 计算多宗师（仅限 T0 / T1）人物胜利经验倍率：
 * 0 或 1 名宗师返回 1.0；多名宗师按 T0 > T1 > 等级从高到低排序，权重 1 + 0.5 + 0.25 + ...，封顶 maxMultiplier。
 */
export function calculateMultiBossExpMultiplier(enemies: readonly EnemyExpProfile[]): number {
  const bosses = sortBossProfilesDesc(enemies);
  if (bosses.length <= 1) return 1.0;
  const { decayRatio, maxMultiplier } = BALANCE.progression.multiBossExpBonus;
  let total = 0;
  let weight = 1.0;
  for (let i = 0; i < bosses.length; i++) {
    total += weight;
    weight *= decayRatio;
  }
  return Math.min(maxMultiplier, Number(total.toFixed(4)));
}

/**
 * 计算敌方阵容对武学修炼经验的综合倍率：
 * - 若存在 T0 / T1 宗师：由高到低排序，每位宗师按自身档位与等级计算衰减倍率并乘以递减权重（1, 0.5, 0.25...）叠加，封顶 maxMultiplier；
 * - 若全为普通敌：取最高等级普通敌的单体衰减倍率。
 */
export function calculateMultiBossSkillExpMultiplier(
  charLevel: number,
  enemies: readonly EnemyExpProfile[]
): number {
  if (enemies.length === 0) return 1.0;
  const bosses = sortBossProfilesDesc(enemies);
  if (bosses.length === 0) {
    const maxNormalLevel = Math.max(...enemies.map((e) => e.level || 1));
    return calculateLowLevelSkillExpMultiplier(charLevel, maxNormalLevel, undefined);
  }
  const { decayRatio, maxMultiplier } = BALANCE.progression.multiBossExpBonus;
  let total = 0;
  let weight = 1.0;
  for (const boss of bosses) {
    total += calculateLowLevelSkillExpMultiplier(charLevel, boss.level, boss.bossTier) * weight;
    weight *= decayRatio;
  }
  return Math.min(maxMultiplier, Number(total.toFixed(4)));
}

/**
 * 按队伍人数返回驿马费率倍率（1–2 人 1×、3–4 人 2×、5–6 人 3×）。
 */
export function getFastTravelPartyMultiplier(partySize: number): number {
  const table = BALANCE.travel.fastTravelPartyFeeMultiplier;
  const idx = clamp(Math.floor(partySize || 1), 1, table.length) - 1;
  return table[idx];
}

/**
 * 计算驿马速达费用：距离 <= 0（当前位置）免费，否则先钳制在 [起步价, 封顶价] 内并按队伍人数倍率倍增。
 */
export function calculateFastTravelFee(distanceTiles: number, partySize = 1): number {
  if (!Number.isFinite(distanceTiles) || distanceTiles <= 0) return 0;
  const raw = Math.round(
    BALANCE.travel.fastTravelBaseFee + distanceTiles * BALANCE.travel.fastTravelFeePerTile
  );
  const baseFee = clamp(raw, BALANCE.travel.fastTravelBaseFee, BALANCE.travel.fastTravelMaxFee);
  return baseFee * getFastTravelPartyMultiplier(partySize);
}

/**
 * 按我方参战人数返回华山论剑 Boss 数量（1-2 人打 3、3 人打 4、4 人打 5、5-6 人打 6）。
 */
export function getSummitTeamSize(partySize: number): number {
  const table = BALANCE.bosses.summit.teamSizeByPartySize;
  const idx = clamp(Math.floor(partySize || 1), 1, table.length) - 1;
  return table[idx];
}
