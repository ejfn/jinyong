import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewGameState, createCharacterInstance, serializeState, deserializeState } from '../src/core/state.ts';
import { COMPANIONS, ENEMIES } from '../src/data/characters.ts';
import { BATTLES } from '../src/data/events.ts';
import { SKILLS, getSkillPowerAtLevel } from '../src/data/skills.ts';
import {
  createBattleState,
  getActiveUnit,
  getUnitMoveRange,
  getBattleHintLines,
  getDefaultBattleSkillId,
  getUnitAt,
  getLivingUnits,
  rememberUnitBattleSkill,
  calculateSkillDamage,
  getWeaponSynergyMultiplier,
  getYangLongSynergyMultiplier,
  getArmorReflectDamage,
  executeSkill,
  executeBattleItem,
  runAiTurn,
  checkBattleOutcome,
  computeSparringBossScale,
  resolveSummitEnemies,
} from '../src/systems/battle.ts';
import { BALANCE, getSkillLevelDamageMultiplier } from '../src/config/balance.ts';
import { getEffectiveStats, addItemToInventory, getItemQty, equipGear } from '../src/systems/progression.ts';

test('baseball fist spikes dramatically from Lv.9 to Lv.10 and leads all Lv.10 skills in single-target power', () => {
  const lv1 = getSkillPowerAtLevel(SKILLS.baseball_fist, 1);
  const lv9 = getSkillPowerAtLevel(SKILLS.baseball_fist, 9);
  const lv10 = getSkillPowerAtLevel(SKILLS.baseball_fist, 10);
  assert.ok(lv1 < 40);
  assert.equal(lv9, 190);
  assert.equal(lv10, 1900);
  assert.equal(lv10, lv9 * 10);
  const maxOtherLv10 = Math.max(
    ...Object.values(SKILLS)
      .filter((s) => s.id !== 'baseball_fist')
      .map((s) => getSkillPowerAtLevel(s, 10))
  );
  assert.ok(
    lv10 >= Math.round(maxOtherLv10 * 1.5),
    `expected Lv.10 baseball_fist (${lv10}) to be >= 1.5x strongest other Lv.10 skill (${maxOtherLv10})`
  );
});

test('turn order sorts living units by SPD (轻功)', () => {
  const gs = createNewGameState('测试侠', { maxHp: 120, hp: 120, maxMp: 80, mp: 80, atk: 30, def: 20, spd: 95, aptitude: 40 });
  const battle = createBattleState(gs, BATTLES.sparring_heluo);
  const active = getActiveUnit(battle);
  assert.ok(active);
  assert.equal(active.id, 'xiao_xiami');
});

test('zuoyou_hubo always double-strikes once learned, including legacy mid-level copies', () => {
  const gs = createNewGameState('郭二', { maxHp: 200, hp: 200, maxMp: 300, mp: 300, atk: 40, def: 25, spd: 80, aptitude: 35 });
  gs.party[0].skills.push({ id: 'zuoyou_hubo', level: 1, exp: 0 });
  gs.party[0].skills.push({ id: 'healing_art', level: 1, exp: 0 });
  const battle = createBattleState(gs, BATTLES.sparring_heluo);
  const hero = getActiveUnit(battle);
  assert.ok(hero);
  const enemy = getLivingUnits(battle, 'enemy')[0];
  hero.x = enemy.x - 1;
  hero.y = enemy.y;
  const origRandom = Math.random;
  try {
    Math.random = () => 0.99;
    hero.acted = false;
    hero.mp = hero.maxMp;
    enemy.hp = enemy.maxHp;
    const atkRes = executeSkill(battle, hero, 'baseball_fist', enemy.x, enemy.y);
    assert.equal(atkRes.ok, true);
    assert.equal(atkRes.strikes, 2);

    hero.acted = false;
    hero.mp = hero.maxMp;
    hero.hp = 100;
    const healRes = executeSkill(battle, hero, 'healing_art', hero.x, hero.y);
    assert.equal(healRes.ok, true);
    assert.equal(healRes.strikes, 1);
  } finally {
    Math.random = origRandom;
  }
});

test('lingbo_steps adds one movement tile and can break the usual 6-tile cap', () => {
  const gs = createNewGameState('凌波侠', { spd: 80 });
  const battle = createBattleState(gs, BATTLES.sparring_heluo);
  const hero = battle.units.find((u) => u.id === 'xiao_xiami');
  assert.ok(hero);
  hero.spd = 80;
  hero.skills = hero.skills.filter((s) => s.id !== 'lingbo_steps');
  assert.equal(getUnitMoveRange(hero), BALANCE.combat.moveRangeMax);
  hero.skills.push({ id: 'lingbo_steps', level: 1, exp: 0 });
  assert.equal(getUnitMoveRange(hero), BALANCE.combat.lingboMoveRangeMax);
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

  // 2nd win: 85% EXP, 50% silver, decayed consumables
  const r2 = winOnce();
  assert.equal(gs.sparringWins.sparring_heluo, 2);
  assert.equal(r2.exp, 102);
  assert.equal(r2.silver, 70);
  assert.equal(gs.silver, 210);
  assert.equal(getItemQty(gs, 'zhixue_cao') - baseHerb, 3);
  assert.equal(getItemQty(gs, 'xiaohuan_dan') - basePill, 1);

  // 3rd win: 85% EXP, 25% silver, fallback consumable (zhixue_cao x1)
  const r3 = winOnce();
  assert.equal(gs.sparringWins.sparring_heluo, 3);
  assert.equal(r3.exp, 102);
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
  assert.equal(r1.exp, 520);
  assert.equal(r1.silver, 300);
  assert.equal(getItemQty(gs, 'manual_taiji_fist'), 1);

  const r2 = winWudang();
  assert.equal(gs.sparringWins.wudang_spar, 2);
  assert.equal(r2.exp, 442);
  assert.equal(r2.silver, 150);
  assert.equal(getItemQty(gs, 'manual_taiji_fist'), 1);
  assert.equal(r2.rewards.some((msg) => msg.includes('太极拳经')), false);
  assert.equal(r2.rewards.some((msg) => msg.includes('仅首次胜出发放')), false);
  assert.equal(r2.rewards.some((msg) => msg.includes('按次调整')), false);

  // Legacy save that already has sparringWins > 0 but is missing a newly-added manual still recovers it once
  gs.sparringWins.zhou_botong_spar = 2;
  assert.equal(getItemQty(gs, 'manual_jiuyin'), 0);
  const bZhou1 = createBattleState(gs, BATTLES.zhou_botong_spar);
  for (const e of getLivingUnits(bZhou1, 'enemy')) e.hp = 0;
  assert.equal(checkBattleOutcome(bZhou1), 'victory');
  assert.equal(getItemQty(gs, 'manual_jiuyin'), 1);
  assert.equal(gs.flags.zhou_botong_spar_won, true);

  const bZhou2 = createBattleState(gs, BATTLES.zhou_botong_spar);
  for (const e of getLivingUnits(bZhou2, 'enemy')) e.hp = 0;
  assert.equal(checkBattleOutcome(bZhou2), 'victory');
  assert.equal(getItemQty(gs, 'manual_jiuyin'), 1);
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

test('T0/T1 bosses take full uncapped damage from skills and throwing items', () => {
  const gs = createNewGameState('破天侠', {
    level: 25,
    maxHp: 500,
    hp: 500,
    maxMp: 300,
    mp: 300,
    atk: 260,
    def: 120,
    spd: 99,
    aptitude: 35,
    fist: 100,
  });
  gs.party[0].skills = [
    { id: 'baseball_fist', level: 10, exp: 0 },
    { id: 'zuoyou_hubo', level: 10, exp: 0 },
  ];
  addItemToInventory(gs, 'pili_bomb', 1);

  const battle = createBattleState(gs, BATTLES.huashan_summit_evil);
  const hero = battle.units.find((u) => u.id === 'xiao_xiami');
  const saodi = battle.units.find((u) => u.id === 'saodi_monk');
  assert.ok(hero && saodi);
  assert.equal(saodi.bossTier, 'T0');

  hero.x = saodi.x - 1;
  hero.y = saodi.y;
  const origRandom = Math.random;
  Math.random = () => 0.5;
  try {
    const calc = calculateSkillDamage(hero, saodi, SKILLS.baseball_fist, 10, [hero], [saodi]);
    assert.ok(calc.dmg > 1000, `expected high uncapped burst > 1000, got ${calc.dmg}`);

    const hpBefore = saodi.hp;
    const res = executeSkill(battle, hero, 'baseball_fist', saodi.x, saodi.y);
    assert.equal(res.ok, true);
    assert.equal(res.strikes, 2);
    const totalDealt = res.hits.reduce((sum, h) => sum + (h.dmg || 0), 0);
    assert.equal(hpBefore - saodi.hp, Math.min(hpBefore, totalDealt));
    assert.ok((res.hits[0]?.dmg || 0) > 1000, 'first strike must apply full uncapped damage');
    assert.equal(battle.logs.some((line) => line.includes('宗师护体')), false);

    // Throwing item deals exact full damage to T0 boss
    saodi.maxHp = 500;
    saodi.hp = 500;
    const bombRes = executeBattleItem(battle, hero, 'pili_bomb', saodi.x, saodi.y);
    assert.equal(bombRes.ok, true);
    assert.ok(500 - saodi.hp > 0);
    assert.equal(battle.logs.some((line) => line.includes('宗师护体')), false);
  } finally {
    Math.random = origRandom;
  }
});

test('sparring boss scales upward with collected books and average party level', () => {
  const lowGs = createNewGameState('初试侠', { level: 3, maxHp: 120, hp: 120 });
  const highGs = createNewGameState('宗师侠', { level: 20, maxHp: 400, hp: 400 });
  highGs.collectedBooks = ['book_01', 'book_02', 'book_03', 'book_04', 'book_05', 'book_06'];

  const lowScale = computeSparringBossScale(lowGs);
  const highScale = computeSparringBossScale(highGs);
  assert.ok(highScale.hp > lowScale.hp);
  assert.ok(highScale.atk > lowScale.atk);
  assert.ok(highScale.def > lowScale.def);

  const bLow = createBattleState(lowGs, BATTLES.wudang_spar);
  const bHigh = createBattleState(highGs, BATTLES.wudang_spar);
  const zLow = bLow.units.find((u) => u.id === 'zhang_sanfeng');
  const zHigh = bHigh.units.find((u) => u.id === 'zhang_sanfeng');
  assert.ok(zLow && zHigh);
  assert.ok(zHigh.maxHp > zLow.maxHp);
  assert.ok(zHigh.atk > zLow.atk);
  assert.ok(zHigh.def > zLow.def);

  // Huashan Summit version must always remain strictly stronger than everyday sparring even at max level
  const maxGs = createNewGameState('满级侠', { level: 30, maxHp: 600, hp: 600 });
  maxGs.collectedBooks = Array.from({ length: 14 }, (_, i) => `book_${String(i + 1).padStart(2, '0')}`);
  const bMaxSpar = createBattleState(maxGs, BATTLES.wudang_spar);
  const bSummit = createBattleState(maxGs, BATTLES.huashan_summit_battle);
  const zMaxSpar = bMaxSpar.units.find((u) => u.id === 'zhang_sanfeng');
  const zSummit = bSummit.units.find((u) => u.id === 'zhang_sanfeng');
  assert.ok(zMaxSpar && zSummit);
  assert.ok(zSummit.maxHp > zMaxSpar.maxHp);
  assert.ok(zSummit.atk > zMaxSpar.atk);
  assert.ok(zSummit.def > zMaxSpar.def);
});

test('upgraded AI chooses AoE target that hits multiple clustered allies', () => {
  const gs = createNewGameState('甲', { maxHp: 200, hp: 200, spd: 20 });
  gs.party.push(
    createCharacterInstance(COMPANIONS.hu_fei, { maxHp: 200, hp: 200 }),
    createCharacterInstance(COMPANIONS.duan_yu, { maxHp: 200, hp: 200 })
  );
  const battle = createBattleState(gs, BATTLES.huashan_summit_battle);
  const boss = battle.units.find((u) => u.id === 'dongfang_bubai');
  const others = battle.units.filter((u) => u.team === 'enemy' && u.uid !== boss?.uid);
  for (const o of others) o.hp = 0;
  assert.ok(boss);

  // Cluster all 3 allies around (6,8), leave boss within range
  const allies = getLivingUnits(battle, 'ally');
  allies[0].x = 6; allies[0].y = 8;
  allies[1].x = 7; allies[1].y = 8;
  allies[2].x = 6; allies[2].y = 9;
  boss.x = 9; boss.y = 8;
  battle.activeUid = boss.uid;

  runAiTurn(battle);
  const damagedAllies = allies.filter((a) => a.hp < a.maxHp).length;
  assert.ok(damagedAllies >= 2, `expected AoE AI to hit >=2 allies, hit ${damagedAllies}`);
  assert.ok(getUnitAt(battle, boss.x, boss.y));
});

test('rememberUnitBattleSkill persists per-character selection across battles while auto-battle decides freely', () => {
  const gs = createNewGameState('忘忧侠', { maxMp: 120, mp: 120, atk: 60 });
  gs.party[0].skills = [
    { id: 'baseball_fist', level: 1, exp: 0 },
    { id: 'dragon_palm', level: 5, exp: 0 },
    { id: 'healing_art', level: 3, exp: 0 },
  ];

  const b1 = createBattleState(gs, BATTLES.sparring_heluo);
  const hero1 = b1.units.find((u) => u.id === 'xiao_xiami');
  assert.ok(hero1);
  // Before any manual pick, defaults to first usable skill
  assert.equal(getDefaultBattleSkillId(hero1), 'baseball_fist');

  // Remember manual choice and verify it syncs to party CharacterInstance
  rememberUnitBattleSkill(hero1, 'dragon_palm');
  assert.equal(hero1.lastBattleSkillId, 'dragon_palm');
  assert.equal(gs.party[0].lastBattleSkillId, 'dragon_palm');
  assert.equal(getDefaultBattleSkillId(hero1), 'dragon_palm');
  assert.equal(getDefaultBattleSkillId(hero1, { attackOnly: true }), 'dragon_palm');

  // Low MP falls back without erasing saved preference
  hero1.mp = 0;
  assert.equal(getDefaultBattleSkillId(hero1), 'baseball_fist');
  assert.equal(hero1.lastBattleSkillId, 'dragon_palm');
  hero1.mp = 120;
  assert.equal(getDefaultBattleSkillId(hero1), 'dragon_palm');

  // Persists into a new battle
  const b2 = createBattleState(gs, BATTLES.sparring_heluo);
  const hero2 = b2.units.find((u) => u.id === 'xiao_xiami');
  assert.ok(hero2);
  assert.equal(getDefaultBattleSkillId(hero2), 'dragon_palm');

  // Remembered medical skill is used as default after moving, but skipped for attackOnly quick-clicks
  rememberUnitBattleSkill(hero2, 'healing_art');
  assert.equal(getDefaultBattleSkillId(hero2), 'healing_art');
  assert.equal(getDefaultBattleSkillId(hero2, { attackOnly: true }), 'baseball_fist');

  // Auto-battle AI acts independently and does not overwrite player's saved skill preference
  b2.activeUid = hero2.uid;
  runAiTurn(b2);
  assert.equal(hero2.lastBattleSkillId, 'healing_art');
  assert.equal(gs.party[0].lastBattleSkillId, 'healing_art');
});

test('weapon-skill synergy boosts matching skill damage and applies uncapped to T0 boss', () => {
  const gs = createNewGameState('持棒侠', {
    level: 10,
    maxHp: 300,
    hp: 300,
    maxMp: 200,
    mp: 200,
    atk: 120,
    def: 60,
    spd: 50,
    special: 80,
    aptitude: 60,
  });
  gs.party[0].skills = [{ id: 'dog_beating_staff', level: 5, exp: 0 }];

  const battle = createBattleState(gs, BATTLES.sparring_heluo);
  const hero = battle.units.find((u) => u.id === 'xiao_xiami');
  const enemy = getLivingUnits(battle, 'enemy')[0];
  assert.ok(hero && enemy);

  const origRandom = Math.random;
  Math.random = () => 0.5;
  try {
    // Baseline: unmatched weapon (jiachuan_jian) vs matched weapon (dagou_stick with same ATK offset removed via stats)
    hero.equippedWeapon = null;
    assert.deepEqual(getWeaponSynergyMultiplier(hero, 'dog_beating_staff'), {
      multiplier: 1.0,
      matched: false,
      weaponName: null,
    });
    const baseAtk = hero.atk;
    hero.atk = baseAtk + 42;
    const baseRes = calculateSkillDamage(hero, enemy, SKILLS.dog_beating_staff, 5, [hero], [enemy]);
    assert.equal(baseRes.weaponSynergy, false);

    hero.atk = baseAtk;
    hero.equippedWeapon = 'dagou_stick';
    const synInfo = getWeaponSynergyMultiplier(hero, 'dog_beating_staff');
    assert.equal(synInfo.matched, true);
    assert.equal(synInfo.multiplier, BALANCE.combat.weaponSynergyHighMultiplier);
    const synRes = calculateSkillDamage(hero, enemy, SKILLS.dog_beating_staff, 5, [hero], [enemy]);
    assert.equal(synRes.weaponSynergy, true);
    assert.ok(synRes.dmg > baseRes.dmg);
    // Tolerance due to rounding of variance * crit * synergy
    assert.ok(
      Math.abs(synRes.dmg / baseRes.dmg - BALANCE.combat.weaponSynergyHighMultiplier) < 0.03,
      `expected ~${BALANCE.combat.weaponSynergyHighMultiplier}x, got ${(synRes.dmg / baseRes.dmg).toFixed(3)}x`
    );

    // Synergy damage applies uncapped against T0 boss
    const bossBattle = createBattleState(gs, BATTLES.huashan_summit_evil);
    const boss = bossBattle.units.find((u) => u.bossTier === 'T0');
    assert.ok(boss);
    hero.atk = 500;
    const bossRes = calculateSkillDamage(hero, boss, SKILLS.dog_beating_staff, 10, [hero], [boss]);
    assert.equal(bossRes.weaponSynergy, true);
    assert.ok(bossRes.dmg > 900, `expected uncapped synergy damage > 900, got ${bossRes.dmg}`);
  } finally {
    Math.random = origRandom;
  }
});

test('ruanwei_armor reflects damage on skill hits, ignores medical/throwing, and stops lethal double strike', () => {
  const gs = createNewGameState('甲胄侠', { maxHp: 300, hp: 300, maxMp: 160, mp: 160, atk: 50, def: 40, spd: 80 });
  gs.party[0].equippedArmor = 'ruanwei_armor';
  gs.party[0].skills.push({ id: 'healing_art', level: 3, exp: 0 });
  addItemToInventory(gs, 'feihuang_shi', 1);

  const battle = createBattleState(gs, BATTLES.sparring_heluo);
  const hero = battle.units.find((u) => u.id === 'xiao_xiami');
  const enemy = getLivingUnits(battle, 'enemy')[0];
  assert.ok(hero && enemy);
  hero.x = 5;
  hero.y = 5;
  enemy.x = 6;
  enemy.y = 5;

  assert.equal(getArmorReflectDamage(hero, 100).reflectDmg, 25);
  assert.equal(getArmorReflectDamage(hero, 1).reflectDmg, BALANCE.combat.reflectMinDamage);
  assert.equal(getArmorReflectDamage(hero, 0).reflectDmg, 0);

  // Enemy attacks hero wearing ruanwei_armor
  const enemyHpBefore = enemy.hp;
  const hitRes = executeSkill(battle, enemy, 'yinyang_palm', hero.x, hero.y);
  assert.equal(hitRes.ok, true);
  assert.ok(hitRes.hits[0].dmg && hitRes.hits[0].dmg > 0);
  const expectedReflect = Math.max(
    BALANCE.combat.reflectMinDamage,
    Math.round(hitRes.hits[0].dmg * BALANCE.combat.ruanweiReflectRatio)
  );
  assert.equal(hitRes.hits[0].reflectDmg, expectedReflect);
  assert.equal(enemyHpBefore - enemy.hp, expectedReflect);
  assert.ok(battle.logs.some((line) => line.includes('反震')));
  assert.ok(battle.vfxQueue.some((v) => v.text && v.text.includes(`-${expectedReflect}`) && v.color === '#ff9f43'));

  // Throwing items and medical skills never trigger reflect
  enemy.equippedArmor = 'ruanwei_armor';
  const heroHpBefore = hero.hp;
  const throwRes = executeBattleItem(battle, hero, 'feihuang_shi', enemy.x, enemy.y);
  assert.equal(throwRes.ok, true);
  assert.equal(hero.hp, heroHpBefore);
  const healRes = executeSkill(battle, hero, 'healing_art', hero.x, hero.y);
  assert.equal(healRes.ok, true);
  assert.ok(hero.hp >= heroHpBefore);

  // Lethal reflect on 1st strike prevents zuoyou_hubo 2nd strike
  enemy.skills.push({ id: 'zuoyou_hubo', level: 10, exp: 0 });
  enemy.aptitude = 30;
  enemy.hp = 1;
  hero.hp = hero.maxHp;
  const fatalRes = executeSkill(battle, enemy, 'yinyang_palm', hero.x, hero.y);
  assert.equal(fatalRes.ok, true);
  assert.equal(fatalRes.strikes, 2);
  assert.equal(fatalRes.hits.length, 1);
  assert.equal(enemy.hp, 0);
});

test('Yang Guo and Xiaolongnv trigger Twin Swords Synergy only when both are alive on the same team', () => {
  const gs = createNewGameState('旁观侠');
  const yang = createCharacterInstance(COMPANIONS.yang_guo);
  const longnv = createCharacterInstance(COMPANIONS.xiao_longnv);
  gs.party.push(yang, longnv);

  const battle = createBattleState(gs, BATTLES.sparring_heluo);
  const uYang = battle.units.find((u) => u.id === 'yang_guo');
  const uLong = battle.units.find((u) => u.id === 'xiao_longnv');
  const enemy = getLivingUnits(battle, 'enemy')[0];
  assert.ok(uYang && uLong && enemy);

  const origRandom = Math.random;
  Math.random = () => 0.5;
  try {
    assert.deepEqual(getYangLongSynergyMultiplier(uLong, 'yunv_sword', [uLong]), {
      multiplier: 1.0,
      active: false,
    });
    assert.deepEqual(getYangLongSynergyMultiplier(uLong, 'yunv_sword', [uYang, uLong]), {
      multiplier: BALANCE.combat.yangLongSynergyMultiplier,
      active: true,
    });

    const soloDmg = calculateSkillDamage(uLong, enemy, SKILLS.yunv_sword, 5, [uLong], [enemy]);
    const duoDmg = calculateSkillDamage(uLong, enemy, SKILLS.yunv_sword, 5, [uYang, uLong], [enemy]);
    assert.equal(soloDmg.coupleSynergy, false);
    assert.equal(duoDmg.coupleSynergy, true);
    assert.ok(duoDmg.dmg > soloDmg.dmg);

    // KO partner disables synergy
    uYang.hp = 0;
    const koRes = calculateSkillDamage(uLong, enemy, SKILLS.yunv_sword, 5, [uYang, uLong], [enemy]);
    assert.equal(koRes.coupleSynergy, false);
    assert.equal(koRes.dmg, soloDmg.dmg);
  } finally {
    Math.random = origRandom;
  }
});

test('legacy save JSON without new weapon/armor fields deserializes cleanly and equips new gear', () => {
  const fresh = createNewGameState('旧档侠');
  const legacyJson = serializeState(fresh);
  const loaded = deserializeState(legacyJson);
  assert.equal(loaded.party[0].equippedWeapon, null);
  addItemToInventory(loaded, 'shenghuo_ling', 1);
  addItemToInventory(loaded, 'epi_armor', 1);
  assert.equal(equipGear(loaded, loaded.party[0], 'shenghuo_ling').ok, true);
  assert.equal(equipGear(loaded, loaded.party[0], 'epi_armor').ok, true);
  assert.equal(loaded.party[0].equippedWeapon, 'shenghuo_ling');
  assert.equal(loaded.party[0].equippedArmor, 'epi_armor');
  const battle = createBattleState(loaded, BATTLES.sparring_heluo);
  assert.equal(battle.units[0].equippedWeapon, 'shenghuo_ling');
  assert.equal(battle.units[0].equippedArmor, 'epi_armor');
});

test('xuantie_sword synergizes with xuantie_jian, xixing_dafa drains MP, and shenzhao_jing self-heals', () => {
  const gs = createNewGameState('宗师侠', {
    level: 10,
    maxHp: 400,
    hp: 250,
    maxMp: 260,
    mp: 180,
    atk: 90,
    def: 60,
    spd: 60,
    sword: 80,
    fist: 80,
  });
  gs.party[0].equippedWeapon = 'xuantie_jian';
  gs.party[0].skills = [
    { id: 'xuantie_sword', level: 5, exp: 0 },
    { id: 'xixing_dafa', level: 5, exp: 0 },
    { id: 'shenzhao_jing', level: 5, exp: 0 },
  ];

  const battle = createBattleState(gs, BATTLES.sparring_heluo);
  const hero = battle.units.find((u) => u.id === 'xiao_xiami');
  const enemy = getLivingUnits(battle, 'enemy')[0];
  assert.ok(hero && enemy);
  hero.x = 5;
  hero.y = 5;
  enemy.x = 6;
  enemy.y = 5;
  enemy.maxHp = 600;
  enemy.hp = 600;
  enemy.maxMp = 120;
  enemy.mp = 120;

  // xuantie_jian synergy with xuantie_sword
  const syn = getWeaponSynergyMultiplier(hero, 'xuantie_sword');
  assert.equal(syn.matched, true);
  assert.equal(syn.multiplier, BALANCE.combat.weaponSynergyDefaultMultiplier);

  // xixing_dafa drains enemy MP into caster MP
  const heroMpBefore = hero.mp;
  const drainRes = executeSkill(battle, hero, 'xixing_dafa', enemy.x, enemy.y);
  assert.equal(drainRes.ok, true);
  assert.equal(enemy.mp, 120 - (SKILLS.xixing_dafa.mpDrain ?? 0));
  assert.equal(hero.mp, heroMpBefore - SKILLS.xixing_dafa.mpCost + (SKILLS.xixing_dafa.mpDrain ?? 0));

  // shenzhao_jing heals caster on cast
  hero.hp = 200;
  hero.acted = false;
  const healRes = executeSkill(battle, hero, 'shenzhao_jing', hero.x, hero.y);
  assert.equal(healRes.ok, true);
  assert.equal(hero.hp, 200 + (SKILLS.shenzhao_jing.healPower ?? 0));
});

test('resolveSummitEnemies avoids mirror clashes, matches rivals, and promotes T1 reserves to T0', () => {
  const defaultGs = createNewGameState('默认侠');
  assert.deepEqual(
    resolveSummitEnemies(defaultGs, 'huashan_summit_righteous'),
    ['dongfang_bubai', 'ouyang_feng', 'jinlun_fawang']
  );
  assert.deepEqual(
    resolveSummitEnemies(defaultGs, 'huashan_summit_evil'),
    ['qiao_feng', 'zhang_sanfeng', 'saodi_monk']
  );
  assert.deepEqual(
    resolveSummitEnemies(defaultGs, 'huashan_summit_battle'),
    ['qiao_feng', 'dongfang_bubai', 'zhang_sanfeng']
  );

  // Qiao Feng in party -> excluded from evil & neutral routes, replaced cleanly with 3 unique bosses
  const qiaoPartyGs = createNewGameState('乔帮主盟友');
  qiaoPartyGs.party.push(createCharacterInstance({ id: 'qiao_feng', name: '乔峰' }));
  const evilNoQiao = resolveSummitEnemies(qiaoPartyGs, 'huashan_summit_evil');
  assert.equal(evilNoQiao.length, 3);
  assert.equal(new Set(evilNoQiao).size, 3);
  assert.equal(evilNoQiao.includes('qiao_feng'), false);
  const neutralNoQiao = resolveSummitEnemies(qiaoPartyGs, 'huashan_summit_battle');
  assert.equal(neutralNoQiao.length, 3);
  assert.equal(new Set(neutralNoQiao).size, 3);
  assert.equal(neutralNoQiao.includes('qiao_feng'), false);

  // Qiao Feng in roster (dismissed) -> still excluded (no mirror clash)
  const qiaoRosterGs = createNewGameState('名册侠');
  qiaoRosterGs.roster.qiao_feng = createCharacterInstance({ id: 'qiao_feng', name: '乔峰' });
  assert.equal(resolveSummitEnemies(qiaoRosterGs, 'huashan_summit_evil').includes('qiao_feng'), false);
  assert.equal(resolveSummitEnemies(qiaoRosterGs, 'huashan_summit_battle').includes('qiao_feng'), false);

  // Rival affinity pulls in Feng Qingyang (T1 reserve) on evil route when Linghu Chong is in party
  const rivalGs = createNewGameState('宿敌侠');
  rivalGs.party.push(createCharacterInstance({ id: 'qiao_feng', name: '乔峰' }));
  rivalGs.party.push(createCharacterInstance(COMPANIONS.linghu_chong));
  const evilRival = resolveSummitEnemies(rivalGs, 'huashan_summit_evil');
  assert.equal(evilRival.includes('qiao_feng'), false);
  assert.equal(evilRival.includes('feng_qingyang'), true);

  // T1 reserve promoted to T0 in summit battle with combined summit + promotion multipliers
  const summitBattle = createBattleState(rivalGs, BATTLES.huashan_summit_evil);
  const fengUnit = summitBattle.units.find((u) => u.id === 'feng_qingyang');
  assert.ok(fengUnit);
  assert.equal(fengUnit.bossTier, 'T0');
  const { huashanSummitMultiplier: sm, summit: { t1PromotionMultiplier: pm } } = BALANCE.bosses;
  assert.equal(fengUnit.maxHp, Math.round(ENEMIES.feng_qingyang.maxHp * sm.hp * pm.hp));
  assert.equal(fengUnit.atk, Math.round(ENEMIES.feng_qingyang.atk * sm.atk * pm.atk));
  assert.equal(fengUnit.def, Math.round(ENEMIES.feng_qingyang.def * sm.def * pm.def));

  // Righteous route rival: Zhang Wuji brings Cheng Kun when a core boss is excluded
  const wujiGs = createNewGameState('明教侠');
  wujiGs.party.push(createCharacterInstance(COMPANIONS.zhang_wuji));
  const rightRival = resolveSummitEnemies(wujiGs, 'huashan_summit_righteous');
  assert.equal(rightRival.length, 3);
  assert.equal(rightRival.includes('cheng_kun'), true);

  // Dynamic summit boss count tiers: 1-2 -> 3, 3 -> 4, 4 -> 5, 5-6 -> 6
  const twoPartyGs = createNewGameState('双人侠');
  twoPartyGs.party.push(createCharacterInstance(COMPANIONS.hu_fei));
  assert.equal(resolveSummitEnemies(twoPartyGs, 'huashan_summit_righteous').length, 3);

  const threePartyGs = createNewGameState('三人侠');
  threePartyGs.party.push(
    createCharacterInstance(COMPANIONS.hu_fei),
    createCharacterInstance(COMPANIONS.linghu_chong)
  );
  assert.equal(resolveSummitEnemies(threePartyGs, 'huashan_summit_righteous').length, 4);

  const fourPartyGs = createNewGameState('四人侠');
  fourPartyGs.party.push(
    createCharacterInstance(COMPANIONS.hu_fei),
    createCharacterInstance(COMPANIONS.linghu_chong),
    createCharacterInstance(COMPANIONS.guo_jing)
  );
  const fourBosses = resolveSummitEnemies(fourPartyGs, 'huashan_summit_righteous');
  assert.equal(fourBosses.length, 5);
  assert.equal(new Set(fourBosses).size, 5);

  const fivePartyGs = createNewGameState('五人侠');
  fivePartyGs.party.push(
    createCharacterInstance(COMPANIONS.hu_fei),
    createCharacterInstance(COMPANIONS.linghu_chong),
    createCharacterInstance(COMPANIONS.guo_jing),
    createCharacterInstance(COMPANIONS.huang_rong)
  );
  assert.equal(resolveSummitEnemies(fivePartyGs, 'huashan_summit_evil').length, 6);

  const sixPartyGs = createNewGameState('满编侠');
  sixPartyGs.party.push(
    createCharacterInstance(COMPANIONS.hu_fei),
    createCharacterInstance(COMPANIONS.linghu_chong),
    createCharacterInstance(COMPANIONS.guo_jing),
    createCharacterInstance(COMPANIONS.huang_rong),
    createCharacterInstance(COMPANIONS.duan_yu)
  );
  const sixBosses = resolveSummitEnemies(sixPartyGs, 'huashan_summit_evil');
  assert.equal(sixBosses.length, 6);
  assert.equal(new Set(sixBosses).size, 6);
  const sixBattle = createBattleState(sixPartyGs, BATTLES.huashan_summit_evil);
  const sixEnemies = sixBattle.units.filter((u) => u.team === 'enemy');
  assert.equal(sixEnemies.length, 6);
  assert.equal(new Set(sixEnemies.map((u) => `${u.x},${u.y}`)).size, 6);
});

test('skill damage scales steeply by level and tier, and T0 boss hits hard without one-shotting endgame hero', () => {
  const gs = createNewGameState('宗师侠', {
    level: 25,
    maxHp: 550,
    hp: 550,
    maxMp: 350,
    mp: 350,
    atk: 130,
    def: 110,
    spd: 75,
    fist: 90,
  });
  const battle = createBattleState(gs, BATTLES.huashan_summit_evil);
  const hero = battle.units.find((u) => u.id === 'xiao_xiami');
  const saodi = battle.units.find((u) => u.id === 'saodi_monk');
  assert.ok(hero && saodi);

  const origRandom = Math.random;
  Math.random = () => 0.5;
  try {
    // Non-linear jump: Lv.5→10 gain > Lv.1→5 gain
    const d1 = calculateSkillDamage(hero, saodi, SKILLS.dragon_palm, 1, [hero], [saodi]).dmg;
    const d5 = calculateSkillDamage(hero, saodi, SKILLS.dragon_palm, 5, [hero], [saodi]).dmg;
    const d10 = calculateSkillDamage(hero, saodi, SKILLS.dragon_palm, 10, [hero], [saodi]).dmg;
    assert.ok(d10 - d5 > d5 - d1, `expected steep late-level jump: ${d1} -> ${d5} -> ${d10}`);

    // Tier multipliers strictly ordered at Lv.10
    assert.ok(
      getSkillLevelDamageMultiplier(10, 'common') < getSkillLevelDamageMultiplier(10, 'elite') &&
        getSkillLevelDamageMultiplier(10, 'elite') < getSkillLevelDamageMultiplier(10, 'supreme')
    );

    // T0 boss non-crit hit vs endgame hero (def 110, maxHp 550): pressuring but not one-shot
    const bossHit = calculateSkillDamage(saodi, hero, SKILLS.jiuyang_gong, 6, [saodi], [hero]);
    assert.equal(bossHit.isCrit, false);
    assert.ok(
      bossHit.dmg >= 280 && bossHit.dmg <= 550,
      `expected T0 boss non-crit dmg in [280, 550], got ${bossHit.dmg}`
    );
  } finally {
    Math.random = origRandom;
  }
});

test('Huashan Summit drops sacred_key only on first clear and never duplicates key items', () => {
  const gs = createNewGameState('华山侠');
  const b1 = createBattleState(gs, BATTLES.huashan_summit_righteous);
  for (const u of b1.units) {
    if (u.team === 'enemy') u.hp = 0;
  }
  assert.equal(checkBattleOutcome(b1), 'victory');
  assert.equal(getItemQty(gs, 'sacred_key'), 1);

  // Repeat victory (same or different summit variant) must not grant a duplicate sacred_key
  const b2 = createBattleState(gs, BATTLES.huashan_summit_evil);
  for (const u of b2.units) {
    if (u.team === 'enemy') u.hp = 0;
  }
  assert.equal(checkBattleOutcome(b2), 'victory');
  assert.equal(getItemQty(gs, 'sacred_key'), 1);
});

test('poison battles and late-game sparring battles reliably drop jiedu_san', () => {
  for (const bid of ['leigu_zhenlong_battle', 'book_05_battle', 'book_07_battle', 'lingshe_persian_battle'] as const) {
    assert.ok(
      BATTLES[bid].drops?.some((d) => d.id === 'jiedu_san' && d.qty > 0),
      `${bid} should drop jiedu_san`
    );
  }

  for (const bid of ['taohua_duo_trial', 'saodi_spar', 'wudang_spar', 'huang_yaoshi_trial'] as const) {
    const gs = createNewGameState('备战侠');
    gs.sparringWins[bid] = 2; // 3rd+ win uses 0.25x consumable decay
    const before = getItemQty(gs, 'jiedu_san');
    const b = createBattleState(gs, BATTLES[bid]);
    for (const u of getLivingUnits(b, 'enemy')) u.hp = 0;
    assert.equal(checkBattleOutcome(b), 'victory');
    assert.ok(
      getItemQty(gs, 'jiedu_san') - before >= 1,
      `${bid} should still drop at least 1 jiedu_san on 3rd+ win`
    );
  }
});

test('getBattleHintLines orders newest-first logs chronologically, appends promptLine, and respects maxLines', () => {
  // Reverses newest-first logs and appends trailing prompt within maxLines
  assert.deepEqual(
    getBattleHintLines(['newest', 'middle', 'oldest', 'dropped'], 'choose action', 3),
    ['middle', 'newest', 'choose action']
  );

  // Without a promptLine, all maxLines slots go to recent logs
  assert.deepEqual(
    getBattleHintLines(['newest', 'middle', 'oldest', 'dropped'], null, 3),
    ['oldest', 'middle', 'newest']
  );

  // Filters blank entries and handles empty logs cleanly
  assert.deepEqual(getBattleHintLines(['', '   ', 'entry'], 'prompt', 5), ['entry', 'prompt']);
  assert.deepEqual(getBattleHintLines([], null, 3), []);
  assert.deepEqual(getBattleHintLines([], 'prompt', 3), ['prompt']);
});
