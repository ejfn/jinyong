import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BALANCE,
  evaluateSparringGate,
  getSkillExpForNextLevel,
  getSkillLevelDamageMultiplier,
  calculateLowLevelSkillExpMultiplier,
  getSparringDecayMultiplier,
  getSummitTeamSize,
  calculateFastTravelFee,
} from '../src/config/balance.ts';
import { createNewGameState } from '../src/core/state.ts';
import { createBattleState } from '../src/systems/battle.ts';
import { ITEMS } from '../src/data/items.ts';
import { SKILLS } from '../src/data/skills.ts';
import { COMPANIONS, ENEMIES } from '../src/data/characters.ts';
import { BATTLES } from '../src/data/events.ts';
import type { BattleDef, CharacterTemplate, ItemDef, SkillDef } from '../src/types.ts';

const ITEMS_RECORD: Record<string, ItemDef> = ITEMS;
const SKILLS_RECORD: Record<string, SkillDef> = SKILLS;
const COMPANIONS_RECORD: Record<string, CharacterTemplate> = COMPANIONS;
const ENEMIES_RECORD: Record<string, CharacterTemplate> = ENEMIES;

test('BALANCE invariants hold across morality, sparring, travel, bosses, and progression', () => {
  const { morality, sparring, travel, bosses, progression, combat } = BALANCE;

  assert.ok(
    morality.min < morality.evilThreshold &&
      morality.evilThreshold < morality.initial &&
      morality.initial >= morality.righteousThreshold &&
      morality.righteousThreshold < morality.max,
    'a new game should start on the righteous path'
  );

  const recruitMinByCompanion: Record<string, number> = {
    guo_jing: BALANCE.recruitment.guoJingMinMorality,
    zhang_wuji: BALANCE.recruitment.zhangWujiMinMorality,
    xu_zhu: BALANCE.recruitment.xuZhuMinMorality,
    di_yun: BALANCE.recruitment.diYunMinMorality,
  };
  assert.equal(morality.righteousLeaveDelta, 5);
  assert.deepEqual(
    Object.keys(morality.righteousLeaveThresholds).sort(),
    Object.keys(recruitMinByCompanion).sort(),
    'righteousLeaveThresholds must match companions with morality recruitment gates 1:1'
  );
  for (const [id, leaveThreshold] of Object.entries(morality.righteousLeaveThresholds)) {
    assert.ok(
      leaveThreshold >= morality.evilThreshold,
      `righteousLeaveThresholds.${id} (${leaveThreshold}) must stay >= evilThreshold (${morality.evilThreshold})`
    );
    assert.equal(
      recruitMinByCompanion[id] - leaveThreshold,
      morality.righteousLeaveDelta,
      `righteousLeaveThresholds.${id} (${leaveThreshold}) must equal recruit minimum (${recruitMinByCompanion[id]}) - ${morality.righteousLeaveDelta}`
    );
  }

  for (const [label, tiers] of [
    ['silverDecayMultipliers', sparring.silverDecayMultipliers],
    ['consumableDecayMultipliers', sparring.consumableDecayMultipliers],
  ] as const) {
    assert.ok(tiers.length >= 1, `${label} must be non-empty`);
    for (let i = 0; i < tiers.length; i++) {
      assert.ok(tiers[i] > 0 && tiers[i] <= 1, `${label}[${i}] must be in (0, 1]`);
      if (i > 0) {
        assert.ok(tiers[i] <= tiers[i - 1], `${label} must be monotonically non-increasing`);
      }
    }
  }

  assert.ok(
    ITEMS_RECORD[sparring.repeatFallbackConsumableId],
    `repeatFallbackConsumableId (${sparring.repeatFallbackConsumableId}) must exist in ITEMS`
  );

  assert.ok(travel.fastTravelBaseFee > 0);
  assert.ok(travel.fastTravelBaseFee <= travel.fastTravelMaxFee);

  assert.ok(bosses.huashanSummitMultiplier.hp > bosses.sparringScaleMaxMultiplier.hp);
  assert.ok(bosses.huashanSummitMultiplier.atk > bosses.sparringScaleMaxMultiplier.atk);
  assert.ok(bosses.huashanSummitMultiplier.def > bosses.sparringScaleMaxMultiplier.def);

  assert.ok(progression.expMultiplier > 0);
  assert.ok(progression.manualExpMultiplier > 0);

  // Skill exp curve invariants (smooth Lv.1–5, steep Lv.6–10)
  assert.equal(progression.skillLevelExpTable.length, 9);
  for (let i = 1; i < progression.skillLevelExpTable.length; i++) {
    assert.ok(
      progression.skillLevelExpTable[i] > progression.skillLevelExpTable[i - 1],
      'skillLevelExpTable must be strictly increasing'
    );
  }
  const earlyStep = progression.skillLevelExpTable[3] - progression.skillLevelExpTable[0];
  const lateStep = progression.skillLevelExpTable[8] - progression.skillLevelExpTable[4];
  assert.ok(lateStep > earlyStep * 2, 'Lv.6–10 skill exp curve must be steeper than Lv.1–5');

  // Tier exp & max-power multipliers
  assert.ok(
    progression.skillTierExpMultiplier.common < progression.skillTierExpMultiplier.elite &&
      progression.skillTierExpMultiplier.elite < progression.skillTierExpMultiplier.supreme
  );
  assert.ok(
    progression.skillTierMaxPowerMultiplier.common < progression.skillTierMaxPowerMultiplier.elite &&
      progression.skillTierMaxPowerMultiplier.elite < progression.skillTierMaxPowerMultiplier.supreme
  );
  assert.ok(
    getSkillExpForNextLevel(5, 'common') < getSkillExpForNextLevel(5, 'elite') &&
      getSkillExpForNextLevel(5, 'elite') < getSkillExpForNextLevel(5, 'supreme')
  );

  // Power curve & stepped damage multiplier invariants (strictly convex marginal gains + Lv.10 capstone jump)
  const assertConvex = (label: string, values: readonly number[]): void => {
    const eps = 1e-9;
    for (let i = 1; i < values.length; i++) {
      assert.ok(values[i] > values[i - 1], `${label} must be strictly increasing`);
    }
    for (let i = 2; i < values.length; i++) {
      const prevDelta = values[i - 1] - values[i - 2];
      const currDelta = values[i] - values[i - 1];
      assert.ok(
        currDelta + eps >= prevDelta,
        `${label} must have non-decreasing marginal gains at index ${i} (${prevDelta.toFixed(4)} -> ${currDelta.toFixed(4)})`
      );
    }
  };

  assertConvex('skillLevelExpTable', progression.skillLevelExpTable);
  assert.equal(progression.skillPowerCurve.length, 10);
  assert.ok(progression.skillPowerCurve[9] > 1.0, 'Lv.10 skill power curve should spike past 1.0');
  assertConvex('skillPowerCurve', progression.skillPowerCurve);
  assert.ok(
    progression.skillPowerCurve[9] - progression.skillPowerCurve[8] >
      progression.skillPowerCurve[8] - progression.skillPowerCurve[7],
    'skillPowerCurve Lv.10 capstone jump must exceed Lv.8->9'
  );
  for (const tier of ['common', 'elite', 'supreme'] as const) {
    const table = combat.skillLevelDamageMultiplier[tier];
    assert.equal(table.length, 10);
    assertConvex(`skillLevelDamageMultiplier.${tier}`, table);
    assert.ok(
      table[9] - table[8] > table[8] - table[7],
      `skillLevelDamageMultiplier.${tier} Lv.10 capstone jump must exceed Lv.8->9`
    );
  }
  assert.ok(
    getSkillLevelDamageMultiplier(10, 'common') < getSkillLevelDamageMultiplier(10, 'elite') &&
      getSkillLevelDamageMultiplier(10, 'elite') < getSkillLevelDamageMultiplier(10, 'supreme')
  );

  // Low-level enemy skill exp decay invariants (normal < T1 < T0)
  const decay = progression.lowLevelSkillExpDecay;
  assert.ok(decay.normal.safeGap >= 0 && decay.normal.decayPerLevel > 0);
  assert.ok(decay.normal.minMultiplier > 0 && decay.normal.minMultiplier < 1);
  assert.ok(decay.T1.safeGap > decay.normal.safeGap);
  assert.ok(decay.T1.minMultiplier > decay.normal.minMultiplier && decay.T1.minMultiplier < 1);
  assert.equal(decay.T0.minMultiplier, 1.0);
  assert.equal(decay.T0.decayPerLevel, 0);
  assert.equal(calculateLowLevelSkillExpMultiplier(10, undefined), 1.0);

  assert.ok(
    combat.weaponSynergyStandardMultiplier >= 1.15 &&
      combat.weaponSynergyStandardMultiplier < combat.weaponSynergyDefaultMultiplier &&
      combat.weaponSynergyDefaultMultiplier < combat.weaponSynergyHighMultiplier &&
      combat.weaponSynergyHighMultiplier <= 1.25,
    'weapon synergy multipliers must be strictly ordered within [1.15, 1.25]'
  );
  assert.ok(combat.ruanweiReflectRatio > 0 && combat.ruanweiReflectRatio <= 0.5);
  assert.ok(combat.reflectMinDamage > 0);
  assert.ok(combat.yangLongSynergyMultiplier > 1);
  assert.ok(combat.yangLongSynergySkillIds.length > 0);
  for (const skId of combat.yangLongSynergySkillIds) {
    assert.ok(SKILLS_RECORD[skId], `yangLongSynergySkillIds references unknown skill ${skId}`);
  }
});

test('getSparringDecayMultiplier returns expected tiers and clamps beyond last tier', () => {
  const tiers = [1.0, 0.5, 0.25];
  assert.equal(getSparringDecayMultiplier(0, tiers), 1.0);
  assert.equal(getSparringDecayMultiplier(1, tiers), 0.5);
  assert.equal(getSparringDecayMultiplier(2, tiers), 0.25);
  assert.equal(getSparringDecayMultiplier(5, tiers), 0.25);
  assert.equal(getSparringDecayMultiplier(-1, tiers), 1.0);
  assert.equal(getSparringDecayMultiplier(0, []), 1.0);
});

test('calculateFastTravelFee is free at zero distance and clamped between base and max fee', () => {
  assert.equal(calculateFastTravelFee(0), 0);
  assert.equal(calculateFastTravelFee(-10), 0);
  assert.equal(calculateFastTravelFee(NaN), 0);

  const nearFee = calculateFastTravelFee(1);
  assert.ok(nearFee >= BALANCE.travel.fastTravelBaseFee);
  assert.ok(nearFee <= BALANCE.travel.fastTravelMaxFee);

  const midFee = calculateFastTravelFee(35);
  assert.ok(midFee > nearFee && midFee < BALANCE.travel.fastTravelMaxFee, `expected mid-range fee (${midFee}) below cap`);

  assert.equal(calculateFastTravelFee(1000), BALANCE.travel.fastTravelMaxFee);

  // Party size multipliers: 1-2 => 1x, 3-4 => 2x, 5-6 => 3x
  const baseMid = calculateFastTravelFee(35, 1);
  assert.equal(calculateFastTravelFee(35, 2), baseMid);
  assert.equal(calculateFastTravelFee(35, 3), baseMid * 2);
  assert.equal(calculateFastTravelFee(35, 4), baseMid * 2);
  assert.equal(calculateFastTravelFee(35, 5), baseMid * 3);
  assert.equal(calculateFastTravelFee(35, 6), baseMid * 3);
  assert.equal(calculateFastTravelFee(1000, 3), BALANCE.travel.fastTravelMaxFee * 2);
  assert.equal(calculateFastTravelFee(1000, 6), BALANCE.travel.fastTravelMaxFee * 3);
  assert.equal(calculateFastTravelFee(0, 6), 0);
});

test('intel prices scale strictly by tier and rare goods prices are positive', () => {
  const { bookIntelPrice, rareGoods } = BALANCE.intel;
  assert.ok(
    bookIntelPrice.early > 0 &&
      bookIntelPrice.early < bookIntelPrice.mid &&
      bookIntelPrice.mid < bookIntelPrice.late,
    'bookIntelPrice must be strictly increasing from early -> mid -> late'
  );
  for (const [k, v] of Object.entries(rareGoods)) {
    assert.ok(v > 0, `rareGoods.${k} must be > 0`);
  }
});

test('summit boss pools, teamSize, and T1 promotion multipliers are valid', () => {
  const { summit } = BALANCE.bosses;
  assert.equal(summit.minTeamSize, 3);
  assert.equal(summit.maxTeamSize, 6);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(getSummitTeamSize), [3, 3, 4, 5, 6, 6]);
  assert.ok(summit.t1PromotionMultiplier.hp > 1);
  assert.ok(summit.t1PromotionMultiplier.atk > 1);
  assert.ok(summit.t1PromotionMultiplier.def > 1);
  for (const [battleId, pool] of Object.entries(summit.pools)) {
    for (const id of [...pool.core, ...pool.reserve]) {
      assert.ok(id in ENEMIES, `summit pool ${battleId} references unknown enemy ${id}`);
    }
    assert.ok(pool.core.length >= summit.minTeamSize);
    assert.ok(pool.core.length + pool.reserve.length >= summit.maxTeamSize);
  }
  const { yuanChengzhiMinBooks, diYunMinMorality, shiPotianMinBooks } = BALANCE.recruitment;
  assert.ok(yuanChengzhiMinBooks > 0 && diYunMinMorality > 0 && shiPotianMinBooks > 0);

  // Verify NPC tier separation (common < firstRate < grandmasterT1 < apexT0)
  const { npcTiers } = BALANCE;
  assert.ok(npcTiers.common.maxHp < npcTiers.firstRate.minHp);
  assert.ok(npcTiers.firstRate.maxHp < npcTiers.grandmasterT1.minHp);
  assert.ok(npcTiers.grandmasterT1.maxHp < npcTiers.apexT0.minHp);

  for (const [id, tpl] of Object.entries(ENEMIES_RECORD)) {
    const lv = tpl.level ?? 1;
    const hp = tpl.maxHp ?? 0;
    const tierKey =
      tpl.bossTier === 'T0'
        ? 'apexT0'
        : tpl.bossTier === 'T1'
          ? 'grandmasterT1'
          : lv >= npcTiers.firstRate.minLevel
            ? 'firstRate'
            : 'common';
    const band = npcTiers[tierKey];
    assert.ok(
      lv >= band.minLevel && lv <= band.maxLevel,
      `${id} (${tierKey}) level ${lv} outside [${band.minLevel}, ${band.maxLevel}]`
    );
    assert.ok(
      hp >= band.minHp && hp <= band.maxHp,
      `${id} (${tierKey}) maxHp ${hp} outside [${band.minHp}, ${band.maxHp}]`
    );
  }
});

test('total forced battle moralityDelta keeps evil route reachable across all 14 books', () => {
  const battles: Record<string, BattleDef> = BATTLES;
  const totalBattleMorality = Object.values(battles).reduce(
    (sum, b) => sum + (b.moralityDelta || 0),
    0
  );
  assert.ok(
    totalBattleMorality <= 25,
    `total battle moralityDelta (${totalBattleMorality}) must stay <= 25 so evil route (< ${BALANCE.morality.evilThreshold}) remains reachable`
  );
});

test('issue #144: grandmaster tiers, summit +2 level bonus, and staggered sparring gates', () => {
  // Quasi-grandmasters (16-18) < Five Greats (19-22) < Apex Grandmasters (23-25)
  for (const id of ['murong_fu', 'cheng_kun', 'hong_antong', 'jiumozhi', 'jinhua_popo', 'daiqisi', 'ren_woxing']) {
    const lv = ENEMIES_RECORD[id].level ?? 0;
    assert.ok(lv >= 16 && lv <= 18, `quasi-grandmaster ${id} level ${lv} not in [16, 18]`);
  }
  for (const id of ['zhou_botong', 'ouyang_feng', 'jinlun_fawang', 'feng_qingyang', 'huang_yaoshi', 'hong_qigong']) {
    const lv = ENEMIES_RECORD[id].level ?? 0;
    assert.ok(lv >= 19 && lv <= 22, `five greats ${id} level ${lv} not in [19, 22]`);
  }
  for (const id of ['longmu_master', 'mu_master', 'dongfang_bubai', 'qiao_feng', 'zhang_sanfeng', 'saodi_monk']) {
    const lv = ENEMIES_RECORD[id].level ?? 0;
    assert.ok(lv >= 23 && lv <= 25, `apex T0 ${id} level ${lv} not in [23, 25]`);
  }

  // Saodi Monk is Lv.25 in regular spar and Lv.27 in Huashan Summit
  const gs = createNewGameState('核验侠');
  const normalSaodi = createBattleState(gs, BATTLES.saodi_spar).units.find((u) => u.id === 'saodi_monk')!;
  const summitSaodi = createBattleState(gs, BATTLES.huashan_summit_evil).units.find((u) => u.id === 'saodi_monk')!;
  assert.equal(normalSaodi.level, 25);
  assert.equal(summitSaodi.level, 27);

  // Staggered sparring gates across early/mid/late progression
  const early2 = createNewGameState('初探侠');
  early2.collectedBooks = ['book_01', 'book_02'];
  assert.equal(evaluateSparringGate(early2, 'hong_qigong_trial'), 'allowed');
  assert.equal(evaluateSparringGate(early2, 'feng_qingyang_spar'), 'allowed');
  assert.equal(evaluateSparringGate(early2, 'huang_yaoshi_trial'), 'too_weak');
  assert.equal(evaluateSparringGate(early2, 'wudang_spar'), 'too_weak');
  assert.equal(evaluateSparringGate(early2, 'saodi_spar'), 'too_weak');

  const mid3 = createNewGameState('中期侠');
  mid3.flags.book_05_done = true;
  mid3.collectedBooks = ['book_01', 'book_02', 'book_03'];
  assert.equal(evaluateSparringGate(mid3, 'huang_yaoshi_trial'), 'allowed');
  assert.equal(evaluateSparringGate(mid3, 'wudang_spar'), 'too_weak');
  assert.equal(evaluateSparringGate(mid3, 'saodi_spar'), 'too_weak');

  const mid4 = createNewGameState('成名侠');
  mid4.collectedBooks = ['book_01', 'book_02', 'book_03', 'book_04'];
  assert.equal(evaluateSparringGate(mid4, 'wudang_spar'), 'allowed');
  assert.equal(evaluateSparringGate(mid4, 'saodi_spar'), 'too_weak');

  const late6 = createNewGameState('宗师侠');
  late6.flags.shaolin_spar_won = true;
  late6.collectedBooks = ['book_01', 'book_02', 'book_03', 'book_04', 'book_05', 'book_06'];
  assert.equal(evaluateSparringGate(late6, 'saodi_spar'), 'too_weak');

  const late9NoFlag = createNewGameState('九书未破阵');
  late9NoFlag.party[0].level = 20;
  late9NoFlag.collectedBooks = Array.from({ length: 9 }, (_, i) => `book_0${i + 1}`);
  assert.equal(evaluateSparringGate(late9NoFlag, 'shaolin_spar'), 'allowed');
  assert.equal(evaluateSparringGate(late9NoFlag, 'saodi_spar'), 'too_weak');

  const late9LowLv = createNewGameState('九书未满二十级');
  late9LowLv.flags.shaolin_spar_won = true;
  late9LowLv.party[0].level = 19;
  late9LowLv.collectedBooks = Array.from({ length: 9 }, (_, i) => `book_0${i + 1}`);
  assert.equal(evaluateSparringGate(late9LowLv, 'shaolin_spar'), 'allowed');
  assert.equal(evaluateSparringGate(late9LowLv, 'saodi_spar'), 'too_weak');

  const lv20FewBooks = createNewGameState('二十级缺天书');
  lv20FewBooks.flags.shaolin_spar_won = true;
  lv20FewBooks.party[0].level = 20;
  lv20FewBooks.collectedBooks = Array.from({ length: 8 }, (_, i) => `book_0${i + 1}`);
  assert.equal(evaluateSparringGate(lv20FewBooks, 'shaolin_spar'), 'allowed');
  assert.equal(evaluateSparringGate(lv20FewBooks, 'saodi_spar'), 'too_weak');

  const lv20And9 = createNewGameState('二十级九书侠');
  lv20And9.flags.shaolin_spar_won = true;
  lv20And9.party[0].level = 20;
  lv20And9.collectedBooks = Array.from({ length: 9 }, (_, i) => `book_0${i + 1}`);
  assert.equal(evaluateSparringGate(lv20And9, 'shaolin_spar'), 'too_strong');
  assert.equal(evaluateSparringGate(lv20And9, 'saodi_spar'), 'allowed');

  const saodiWonBypass = createNewGameState('已胜扫地旧档');
  saodiWonBypass.flags.saodi_spar_won = true;
  assert.equal(evaluateSparringGate(saodiWonBypass, 'saodi_spar'), 'allowed');
});

test('mid-to-late companions outscale early recruits while staying below T1 grandmasters', () => {
  const earlyMaxLevel = Math.max(
    ...['hu_fei', 'duan_yu', 'cheng_lingsu', 'tian_boguang', 'wang_yuyan', 'linghu_chong', 'xu_zhu'].map(
      (id) => COMPANIONS_RECORD[id].level ?? 1
    )
  );
  const earlyMaxHp = Math.max(
    ...['hu_fei', 'duan_yu', 'cheng_lingsu', 'tian_boguang', 'wang_yuyan', 'linghu_chong', 'xu_zhu'].map(
      (id) => COMPANIONS_RECORD[id].maxHp ?? 0
    )
  );

  for (const id of [
    'yuan_chengzhi',
    'di_yun',
    'huang_rong',
    'xiao_longnv',
    'guo_jing',
    'yang_guo',
    'zhang_wuji',
    'shi_potian',
  ]) {
    const tpl = COMPANIONS_RECORD[id];
    assert.ok(
      (tpl.level ?? 0) > earlyMaxLevel,
      `${id} level ${tpl.level} should exceed early-game max (${earlyMaxLevel})`
    );
    assert.ok(
      (tpl.maxHp ?? 0) > earlyMaxHp,
      `${id} maxHp ${tpl.maxHp} should exceed early-game max (${earlyMaxHp})`
    );
    assert.ok(
      (tpl.level ?? 0) < BALANCE.npcTiers.grandmasterT1.minLevel,
      `${id} level ${tpl.level} should remain below T1 grandmaster min (${BALANCE.npcTiers.grandmasterT1.minLevel})`
    );
    assert.ok(
      (tpl.maxHp ?? 0) < BALANCE.npcTiers.grandmasterT1.minHp / 2,
      `${id} maxHp ${tpl.maxHp} should stay moderate relative to T1 grandmasters`
    );
  }
});
