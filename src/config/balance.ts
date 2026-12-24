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
  },

  progression: {
    /** 全局经验获取倍率（便于实测热调） */
    expMultiplier: 1.0,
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
  },

  travel: {
    /** 驿马速达起步价（两） */
    fastTravelBaseFee: 20,
    /** 每格曼哈顿/欧氏距离递增费用（两） */
    fastTravelFeePerTile: 1.5,
    /** 驿马速达封顶价（两） */
    fastTravelMaxFee: 90,
    /** 「驿马兼程」过场时长（毫秒） */
    fastTravelTransitionMs: 1000,
  },

  bosses: {
    /** T0/T1 宗师单次受击最大掉血占 maxHp 比例（防一拳秒杀，同时保留满级神功压制力） */
    singleHitCapRatio: {
      T0: 0.35,
      T1: 0.42,
    },
    /** 平时切磋的 T0 宗师留手基准系数（仍是绝顶高手，但不超过华山论剑终局版） */
    sparringT0BaseMultiplier: {
      hp: 0.82,
      atk: 0.88,
      def: 0.88,
    },
    /** 华山论剑终局战（arena: 'summit'）地狱难度宗师倍率 */
    huashanSummitMultiplier: {
      hp: 1.35,
      atk: 1.20,
      def: 1.18,
    },
    /** 切磋 Boss 随已收集天书数轻微上浮系数 */
    sparringScalePerBook: {
      hp: 0.015,
      atk: 0.01,
      def: 0.01,
    },
    /** 切磋 Boss 随队伍平均等级（超出基础等级部分）轻微上浮系数 */
    sparringScalePerAvgLevel: {
      hp: 0.008,
      atk: 0.005,
      def: 0.005,
    },
    /** 切磋 Boss 动态缩放封顶倍率（防止满级反被惩罚） */
    sparringScaleMaxMultiplier: {
      hp: 1.25,
      atk: 1.15,
      def: 1.15,
    },
    /** 切磋 Boss 等级上浮起算等级 */
    sparringScaleBaseLevel: 5,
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
} as const;

export type BossTier = keyof typeof BALANCE.bosses.singleHitCapRatio;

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
 * 计算驿马速达费用：距离 <= 0（当前位置）免费，否则钳制在 [起步价, 封顶价] 内并取整。
 */
export function calculateFastTravelFee(distanceTiles: number): number {
  if (!Number.isFinite(distanceTiles) || distanceTiles <= 0) return 0;
  const raw = Math.round(
    BALANCE.travel.fastTravelBaseFee + distanceTiles * BALANCE.travel.fastTravelFeePerTile
  );
  return clamp(raw, BALANCE.travel.fastTravelBaseFee, BALANCE.travel.fastTravelMaxFee);
}
