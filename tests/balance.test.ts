import test from 'node:test';
import assert from 'node:assert/strict';
import { BALANCE, getSparringDecayMultiplier, calculateFastTravelFee } from '../src/config/balance.ts';
import { ITEMS } from '../src/data/items.ts';
import type { ItemDef } from '../src/types.ts';

const ITEMS_RECORD: Record<string, ItemDef> = ITEMS;

test('BALANCE invariants hold across morality, sparring, travel, bosses, and progression', () => {
  const { morality, sparring, travel, bosses, progression } = BALANCE;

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

  assert.equal(calculateFastTravelFee(1000), BALANCE.travel.fastTravelMaxFee);
});
