import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BALANCE,
  calculateBossSingleHitCapRatio,
  getSparringDecayMultiplier,
  getSummitTeamSize,
  calculateFastTravelFee,
} from '../src/config/balance.ts';
import { ITEMS } from '../src/data/items.ts';
import { SKILLS } from '../src/data/skills.ts';
import { ENEMIES } from '../src/data/characters.ts';
import { BATTLES } from '../src/data/events.ts';
import type { BattleDef, ItemDef, SkillDef } from '../src/types.ts';

const ITEMS_RECORD: Record<string, ItemDef> = ITEMS;
const SKILLS_RECORD: Record<string, SkillDef> = SKILLS;

test('BALANCE invariants hold across morality, sparring, travel, bosses, and progression', () => {
  const { morality, sparring, travel, bosses, progression, combat } = BALANCE;

  assert.ok(
    morality.min < morality.evilThreshold &&
      morality.evilThreshold < morality.initial &&
      morality.initial < morality.righteousThreshold &&
      morality.righteousThreshold < morality.max,
    'morality thresholds should be strictly ordered'
  );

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

  assert.ok(bosses.singleHitCapRatio.T0 > 0 && bosses.singleHitCapRatio.T0 <= 1);
  assert.ok(bosses.singleHitCapRatio.T1 > 0 && bosses.singleHitCapRatio.T1 <= 1);
  assert.ok(bosses.singleHitCapRatio.T0 <= bosses.singleHitCapRatio.T1);

  assert.ok(progression.expMultiplier > 0);
  assert.ok(progression.manualExpMultiplier > 0);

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
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(getSummitTeamSize), [3, 3, 5, 5, 6, 6]);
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

  // Dynamic boss guard ratio bounds & monotonicity (solo low-lv relaxed -> full high-lv tightened)
  const { singleHitCapDynamic: dyn } = BALANCE.bosses;
  for (const tier of ['T0', 'T1'] as const) {
    const soloLow = calculateBossSingleHitCapRatio(tier, 1, 5);
    const mid = calculateBossSingleHitCapRatio(tier, 3, 18);
    const fullMax = calculateBossSingleHitCapRatio(tier, 6, 30);
    assert.ok(soloLow <= dyn[tier].max && soloLow >= dyn[tier].min);
    assert.ok(fullMax <= dyn[tier].max && fullMax >= dyn[tier].min);
    assert.ok(soloLow > mid && mid > fullMax, `${tier} ratio must tighten as party size/level grows`);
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
