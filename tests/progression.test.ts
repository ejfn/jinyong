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
  recruitCompanion,
  dismissCompanion,
} from '../src/systems/progression.ts';
import { EventRunner } from '../src/systems/quest.ts';
import { EVENTS } from '../src/data/events.ts';
import type { DialogueShowOptions } from '../src/types.ts';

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

test('Huang Rong can be recruited even after full-party attempt, dismissal, or stale flag', () => {
  const gs = createNewGameState('小虾米');
  // Fill party to MAX_PARTY_SIZE (6) including Guo Jing
  for (const id of ['hu_fei', 'duan_yu', 'wang_yuyan', 'linghu_chong', 'guo_jing']) {
    assert.equal(recruitCompanion(gs, id).ok, true);
  }
  assert.equal(gs.party.length, 6);

  const runRecruitHuangRong = (): string[] => {
    const seenTexts: string[] = [];
    let currentDlg: DialogueShowOptions | null = null;
    const runner = new EventRunner({
      showDialogue: (opts) => {
        currentDlg = opts;
        seenTexts.push(opts.text);
      },
      showToast: () => {},
      startBattle: () => {},
      openEnding: () => {},
      onStateChange: () => {},
    });
    runner.run(EVENTS.recruit_huang_rong, gs);
    let guard = 0;
    while (currentDlg && guard++ < 10) {
      const dlg: DialogueShowOptions = currentDlg;
      currentDlg = null;
      if (dlg.choices && dlg.choices.length > 0) {
        dlg.choices[0].onSelect();
      } else if (dlg.onAdvance) {
        dlg.onAdvance();
      }
    }
    return seenTexts;
  };

  // Attempt while party is full: should fail cleanly and NOT set recruited_huang_rong
  const textsWhileFull = runRecruitHuangRong();
  assert.ok(textsWhileFull.some((t) => t.includes('靖哥哥也在队里')));
  assert.equal(gs.party.some((m) => m.id === 'huang_rong'), false);
  assert.equal(gs.flags.recruited_huang_rong, undefined);

  // Free a slot and even simulate a stale flag from an older save
  assert.equal(dismissCompanion(gs, 'duan_yu').ok, true);
  gs.flags.recruited_huang_rong = true;

  // Now Huang Rong MUST join!
  runRecruitHuangRong();
  assert.equal(gs.party.some((m) => m.id === 'huang_rong'), true);

  // Dismiss and re-recruit Huang Rong again
  assert.equal(dismissCompanion(gs, 'huang_rong').ok, true);
  assert.equal(gs.party.some((m) => m.id === 'huang_rong'), false);
  runRecruitHuangRong();
  assert.equal(gs.party.some((m) => m.id === 'huang_rong'), true);
});

test('deserializeState migrates legacy saves without sparringWins and preserves valid counts', () => {
  const gs = createNewGameState('老存档侠');
  const legacyObj: Record<string, unknown> = JSON.parse(serializeState(gs));
  delete legacyObj.sparringWins;

  const migrated = deserializeState(JSON.stringify(legacyObj));
  assert.deepEqual(migrated.sparringWins, {});

  gs.sparringWins = { sparring_heluo: 3, wudang_spar: 1 };
  const roundtrip = deserializeState(serializeState(gs));
  assert.deepEqual(roundtrip.sparringWins, { sparring_heluo: 3, wudang_spar: 1 });

  const noisyObj = JSON.parse(serializeState(gs)) as Record<string, unknown>;
  noisyObj.sparringWins = { valid: 2.9, neg: -1, bad: 'nope', nan: null };
  const cleaned = deserializeState(JSON.stringify(noisyObj));
  assert.deepEqual(cleaned.sparringWins, { valid: 2 });
});
