import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewGameState, createCharacterInstance } from '../src/core/state.ts';
import { COMPANIONS } from '../src/data/characters.ts';
import { BATTLES } from '../src/data/events.ts';
import { SKILLS, getSkillPowerAtLevel } from '../src/data/skills.ts';
import {
  createBattleState,
  getActiveUnit,
  getLivingUnits,
  executeSkill,
  executeBattleItem,
  runAiTurn,
  checkBattleOutcome,
} from '../src/systems/battle.ts';
import { getEffectiveStats, addItemToInventory, getItemQty } from '../src/systems/progression.ts';

test('baseball fist spikes dramatically from Lv.9 to Lv.10', () => {
  const lv1 = getSkillPowerAtLevel(SKILLS.baseball_fist, 1);
  const lv9 = getSkillPowerAtLevel(SKILLS.baseball_fist, 9);
  const lv10 = getSkillPowerAtLevel(SKILLS.baseball_fist, 10);
  assert.ok(lv1 < 40);
  assert.ok(lv9 < 200);
  assert.equal(lv10, 950);
});

test('turn order sorts living units by SPD (轻功)', () => {
  const gs = createNewGameState('测试侠', { maxHp: 120, hp: 120, maxMp: 80, mp: 80, atk: 30, def: 20, spd: 95, aptitude: 40 });
  const battle = createBattleState(gs, BATTLES.sparring_heluo);
  const active = getActiveUnit(battle);
  assert.ok(active);
  assert.equal(active.id, 'xiao_xiami');
});

test('zuoyou_hubo triggers double strike when aptitude < 45', () => {
  const gs = createNewGameState('郭二', { maxHp: 200, hp: 200, maxMp: 100, mp: 100, atk: 40, def: 25, spd: 80, aptitude: 35 });
  gs.party[0].skills.push({ id: 'zuoyou_hubo', level: 1, exp: 0 });
  const battle = createBattleState(gs, BATTLES.sparring_heluo);
  const hero = getActiveUnit(battle);
  assert.ok(hero);
  const enemy = getLivingUnits(battle, 'enemy')[0];
  hero.x = enemy.x - 1;
  hero.y = enemy.y;
  const res = executeSkill(battle, hero, 'baseball_fist', enemy.x, enemy.y);
  assert.equal(res.ok, true);
  assert.equal(res.strikes, 2);
});

test('Wang Yuyan passive aura boosts ally ATK and DEF by 15%', () => {
  const hero = createCharacterInstance(COMPANIONS.hu_fei);
  const wang = createCharacterInstance(COMPANIONS.wang_yuyan);
  const solo = getEffectiveStats(hero, [hero]);
  const withWang = getEffectiveStats(hero, [hero, wang]);
  assert.ok(withWang.wuxueAura);
  assert.ok(withWang.atk > solo.atk);
  assert.ok(withWang.def > solo.def);
});

test('healing, antidote, AI turn, and victory rewards work', () => {
  const gs = createNewGameState('医仙', { maxHp: 250, hp: 250, maxMp: 180, mp: 180, atk: 140, def: 50, spd: 80, aptitude: 60 });
  gs.party[0].skills.push({ id: 'healing_art', level: 5, exp: 0 });
  gs.party[0].equippedManual = 'manual_baseball';
  addItemToInventory(gs, 'jiedu_san', 2);

  const battle = createBattleState(gs, BATTLES.sparring_heluo);
  const hero = getActiveUnit(battle);
  assert.ok(hero);
  hero.hp = 100;
  hero.poisonLevel = 30;
  executeBattleItem(battle, hero, 'jiedu_san', hero.x, hero.y);
  assert.equal(hero.poisonLevel, 0);
  assert.ok(hero.hp > 100);

  // Test AI turn doesn't throw
  const enemy = getLivingUnits(battle, 'enemy')[0];
  battle.activeUid = enemy.uid;
  runAiTurn(battle);

  // Force victory and verify EXP/silver/drops
  for (const e of getLivingUnits(battle, 'enemy')) e.hp = 0;
  const silverBefore = gs.silver;
  const outcome = checkBattleOutcome(battle);
  assert.equal(outcome, 'victory');
  assert.ok(gs.silver > silverBefore);
  assert.ok(battle.result && battle.result.outcome === 'victory' && battle.result.exp > 0);
});

test('sparring_heluo decays silver and consumables while granting steady repeat EXP', () => {
  const gs = createNewGameState('练拳侠');
  gs.silver = 0;
  const baseHerb = getItemQty(gs, 'zhixue_cao');
  const basePill = getItemQty(gs, 'xiaohuan_dan');

  const winOnce = () => {
    const b = createBattleState(gs, BATTLES.sparring_heluo);
    for (const e of getLivingUnits(b, 'enemy')) e.hp = 0;
    assert.equal(checkBattleOutcome(b), 'victory');
    assert.ok(b.result && b.result.outcome === 'victory');
    return b.result;
  };

  // 1st win: full rewards
  const r1 = winOnce();
  assert.equal(gs.sparringWins.sparring_heluo, 1);
  assert.equal(r1.exp, 120);
  assert.equal(r1.silver, 140);
  assert.equal(gs.silver, 140);
  assert.equal(getItemQty(gs, 'zhixue_cao') - baseHerb, 2);
  assert.equal(getItemQty(gs, 'xiaohuan_dan') - basePill, 1);

  // 2nd win: 75% EXP, 50% silver, decayed consumables
  const r2 = winOnce();
  assert.equal(gs.sparringWins.sparring_heluo, 2);
  assert.equal(r2.exp, 90);
  assert.equal(r2.silver, 70);
  assert.equal(gs.silver, 210);
  assert.equal(getItemQty(gs, 'zhixue_cao') - baseHerb, 3);
  assert.equal(getItemQty(gs, 'xiaohuan_dan') - basePill, 1);

  // 3rd win: 75% EXP, 25% silver, fallback consumable (zhixue_cao x1)
  const r3 = winOnce();
  assert.equal(gs.sparringWins.sparring_heluo, 3);
  assert.equal(r3.exp, 90);
  assert.equal(r3.silver, 35);
  assert.equal(gs.silver, 245);
  assert.equal(getItemQty(gs, 'zhixue_cao') - baseHerb, 4);
  assert.equal(getItemQty(gs, 'xiaohuan_dan') - basePill, 1);
});

test('wudang_spar awards manual_taiji_fist only on first clear', () => {
  const gs = createNewGameState('悟道侠');
  gs.silver = 0;

  const winWudang = () => {
    const b = createBattleState(gs, BATTLES.wudang_spar);
    for (const e of getLivingUnits(b, 'enemy')) e.hp = 0;
    assert.equal(checkBattleOutcome(b), 'victory');
    assert.ok(b.result && b.result.outcome === 'victory');
    return b.result;
  };

  const r1 = winWudang();
  assert.equal(gs.sparringWins.wudang_spar, 1);
  assert.equal(r1.exp, 380);
  assert.equal(r1.silver, 300);
  assert.equal(getItemQty(gs, 'manual_taiji_fist'), 1);

  const r2 = winWudang();
  assert.equal(gs.sparringWins.wudang_spar, 2);
  assert.equal(r2.exp, 285);
  assert.equal(r2.silver, 150);
  assert.equal(getItemQty(gs, 'manual_taiji_fist'), 1);
  assert.equal(r2.rewards.some((msg) => msg.includes('太极拳经')), false);
  assert.equal(r2.rewards.some((msg) => msg.includes('仅首次胜出发放')), false);
  assert.equal(r2.rewards.some((msg) => msg.includes('按次调整')), false);
});

test('non-sparring battles keep full rewards and do not record sparringWins', () => {
  const gs = createNewGameState('正道侠');
  gs.silver = 0;
  const b = createBattleState(gs, BATTLES.book_01_battle);
  for (const e of getLivingUnits(b, 'enemy')) e.hp = 0;
  assert.equal(checkBattleOutcome(b), 'victory');
  assert.ok(b.result && b.result.outcome === 'victory');
  assert.equal(b.result.silver, BATTLES.book_01_battle.silverReward);
  assert.equal(b.result.exp, BATTLES.book_01_battle.expReward);
  assert.equal(Object.keys(gs.sparringWins).length, 0);
  assert.equal(getItemQty(gs, 'book_01'), 1);
});
