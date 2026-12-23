import test from 'node:test';
import assert from 'node:assert/strict';
import {
  rollStarterStats,
  createNewGameState,
  serializeState,
  deserializeState,
} from '../src/core/state.ts';
import {
  equipManual,
  equipGear,
  applyExpAndCultivation,
  addItemToInventory,
} from '../src/systems/progression.ts';

test('rollStarterStats stays within balanced bounds', () => {
  for (let i = 0; i < 30; i++) {
    const s = rollStarterStats();
    assert.ok(s.maxHp >= 40 && s.maxHp <= 60);
    assert.ok(s.maxMp >= 30 && s.maxMp <= 60);
    assert.ok(s.aptitude >= 30 && s.aptitude <= 95);
    assert.ok(s.atk >= 22 && s.atk <= 32);
    assert.ok(s.spd >= 22 && s.spd <= 35);
  }
});

test('manual cultivation levels baseball fist up to Lv.10 with stat growth', () => {
  const gs = createNewGameState('勤修侠', { maxHp: 60, hp: 60, maxMp: 60, mp: 60, atk: 25, def: 20, spd: 25, aptitude: 90 });
  const hero = gs.party[0];
  const res = equipManual(hero, 'manual_baseball');
  assert.equal(res.ok, true);

  const atkBefore = hero.atk;
  for (let i = 0; i < 40; i++) {
    applyExpAndCultivation(hero, 120);
  }
  const bf = hero.skills.find((s) => s.id === 'baseball_fist');
  assert.ok(bf);
  assert.equal(bf.level, 10);
  assert.ok(hero.atk > atkBefore);
});

test('zuoyou manual enforces aptitude < 45 requirement', () => {
  const smart = createNewGameState('聪明侠', { aptitude: 80 }).party[0];
  const honest = createNewGameState('憨厚侠', { aptitude: 36 }).party[0];
  assert.equal(equipManual(smart, 'manual_zuoyou').ok, false);
  assert.equal(equipManual(honest, 'manual_zuoyou').ok, true);
});

test('equipment bonuses and save/load serialization roundtrip', () => {
  const gs = createNewGameState('侠客');
  addItemToInventory(gs, 'tulong_dao', 1);
  const res = equipGear(gs, gs.party[0], 'tulong_dao');
  assert.equal(res.ok, true);
  assert.equal(gs.party[0].equippedWeapon, 'tulong_dao');

  const json = serializeState(gs);
  const restored = deserializeState(json);
  assert.equal(restored.playerName, '侠客');
  assert.equal(restored.party[0].equippedWeapon, 'tulong_dao');
});
