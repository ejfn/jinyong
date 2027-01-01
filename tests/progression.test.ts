import test from 'node:test';
import assert from 'node:assert/strict';
import { getLang, setLang, t } from '../src/i18n/index.ts';
import {
  rollStarterStats,
  createNewGameState,
  createCharacterInstance,
  serializeState,
  deserializeState,
} from '../src/core/state.ts';
import {
  applyMoralityChange,
  canEquipManual,
  changeMorality,
  equipManual,
  getCultivatingSkillId,
  getSkillCultivationStatus,
  getSortedGearEntries,
  getSortedLearnedSkills,
  getZuoyouHuboTriggerChance,
  hasZuoyouHubo,
  equipGear,
  unequipGear,
  calculateManualExpGain,
  applyExpAndCultivation,
  addItemToInventory,
  recruitCompanion,
  dismissCompanion,
  releaseLoneCondorCouple,
  useConsumableOutsideBattle,
} from '../src/systems/progression.ts';
import { EventRunner } from '../src/systems/quest.ts';
import { advanceTurn, createBattleState, executeSkill } from '../src/systems/battle.ts';
import { BATTLES, EVENTS } from '../src/data/events.ts';
import { COMPANIONS, ENEMIES } from '../src/data/characters.ts';
import { LOCATIONS } from '../src/data/overworld.ts';
import { getSceneNpcs } from '../src/systems/npcMigration.ts';
import {
  BALANCE,
  calculateLowLevelSkillExpMultiplier,
  calculateMultiBossExpMultiplier,
  calculateMultiBossSkillExpMultiplier,
  getSkillExpForNextLevel,
  getZuoyouHuboTriggerRateForLevel,
} from '../src/config/balance.ts';
import type { DialogueShowOptions, EventStep, GameState } from '../src/types.ts';

function runEvent(
  steps: EventStep[],
  gs: GameState,
  choiceIdx = 0
): { seenTexts: string[]; battlesStarted: string[] } {
  const seenTexts: string[] = [];
  const battlesStarted: string[] = [];
  let currentDlg: DialogueShowOptions | null = null;
  const runner = new EventRunner({
    showDialogue: (opts) => {
      currentDlg = opts;
      seenTexts.push(opts.text);
    },
    showToast: () => {},
    startBattle: (battleId) => {
      battlesStarted.push(battleId);
    },
    openEnding: () => {},
    onStateChange: () => {},
  });
  runner.run(steps, gs);
  let guard = 0;
  while (currentDlg && guard++ < 12) {
    const dlg: DialogueShowOptions = currentDlg;
    currentDlg = null;
    if (dlg.choices && dlg.choices.length > 0) {
      const idx = Math.min(choiceIdx, dlg.choices.length - 1);
      dlg.choices[idx].onSelect();
    } else if (dlg.onAdvance) {
      dlg.onAdvance();
    }
  }
  return { seenTexts, battlesStarted };
}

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
  for (let i = 0; i < 80; i++) {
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
  const learned = honest.skills.find((s) => s.id === 'zuoyou_hubo');
  assert.ok(learned);
  assert.equal(learned.level, 10);
  assert.equal(honest.equippedManual, null);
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

test('unequipGear returns weapon and armor to inventory and handles empty slots', () => {
  const gs = createNewGameState('卸甲侠');
  const hero = gs.party[0];
  hero.equippedWeapon = null;
  hero.equippedArmor = null;

  assert.equal(unequipGear(gs, hero, 'weapon').ok, false);
  assert.equal(unequipGear(gs, hero, 'armor').ok, false);

  addItemToInventory(gs, 'tulong_dao', 1);
  addItemToInventory(gs, 'ruanwei_armor', 1);
  assert.equal(equipGear(gs, hero, 'tulong_dao').ok, true);
  assert.equal(equipGear(gs, hero, 'ruanwei_armor').ok, true);
  assert.equal(hero.equippedWeapon, 'tulong_dao');
  assert.equal(hero.equippedArmor, 'ruanwei_armor');

  const unequipWeapon = unequipGear(gs, hero, 'weapon');
  assert.equal(unequipWeapon.ok, true);
  assert.equal(hero.equippedWeapon, null);
  assert.equal(gs.inventory.find((i) => i.id === 'tulong_dao')?.qty, 1);

  const unequipArmor = unequipGear(gs, hero, 'armor');
  assert.equal(unequipArmor.ok, true);
  assert.equal(hero.equippedArmor, null);
  assert.equal(gs.inventory.find((i) => i.id === 'ruanwei_armor')?.qty, 1);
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
  assert.ok(textsWhileFull.some((line) => line.includes(t('靖哥哥'))));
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

test('early companions are recruitable immediately while top-tier companions enforce gates', () => {
  // Early-game roster: hu_fei, tian_boguang, cheng_lingsu (duan_yu now requires wuliang_statue_seen)
  const early = createNewGameState('初入江湖');
  runEvent(EVENTS.recruit_hu_fei, early);
  runEvent(EVENTS.recruit_duan_yu, early);
  runEvent(EVENTS.recruit_tian_boguang, early);
  runEvent(EVENTS.recruit_cheng_lingsu, early);
  for (const id of ['hu_fei', 'tian_boguang', 'cheng_lingsu']) {
    assert.equal(early.party.some((m) => m.id === id), true, `${id} should join at start`);
  }
  assert.equal(early.party.some((m) => m.id === 'duan_yu'), false, 'duan_yu requires wuliang_statue_seen first');
  early.flags.wuliang_statue_seen = true;
  runEvent(EVENTS.recruit_duan_yu, early);
  assert.equal(early.party.some((m) => m.id === 'duan_yu'), true, 'duan_yu should join after visiting Wuliang Cave statue');

  // Wang Yuyan requires book_04_done OR duan_yu in party
  const wangFresh = createNewGameState('独行侠');
  const wangBlocked = runEvent(EVENTS.recruit_wang_yuyan, wangFresh);
  assert.equal(wangFresh.party.some((m) => m.id === 'wang_yuyan'), false);
  assert.ok(wangBlocked.seenTexts.some((t) => t.includes('段公子')));
  assert.equal(recruitCompanion(wangFresh, 'duan_yu').ok, true);
  runEvent(EVENTS.recruit_wang_yuyan, wangFresh);
  assert.equal(wangFresh.party.some((m) => m.id === 'wang_yuyan'), true);

  const wangByFlag = createNewGameState('破局侠');
  wangByFlag.flags.book_04_done = true;
  runEvent(EVENTS.recruit_wang_yuyan, wangByFlag);
  assert.equal(wangByFlag.party.some((m) => m.id === 'wang_yuyan'), true);

  // Linghu Chong requires linghuMinBooks
  const linghuGs = createNewGameState('酒友');
  linghuGs.collectedBooks = ['book_01'];
  runEvent(EVENTS.recruit_linghu, linghuGs);
  assert.equal(linghuGs.party.some((m) => m.id === 'linghu_chong'), false);
  linghuGs.collectedBooks = Array.from({ length: BALANCE.recruitment.linghuMinBooks }, (_, i) => `book_0${i + 1}`);
  runEvent(EVENTS.recruit_linghu, linghuGs);
  assert.equal(linghuGs.party.some((m) => m.id === 'linghu_chong'), true);

  // Xu Zhu requires xuZhuMinMorality
  const xuzhuGs = createNewGameState('善心侠');
  xuzhuGs.morality = BALANCE.recruitment.xuZhuMinMorality - 1;
  runEvent(EVENTS.recruit_xuzhu, xuzhuGs);
  assert.equal(xuzhuGs.party.some((m) => m.id === 'xu_zhu'), false);
  xuzhuGs.morality = BALANCE.recruitment.xuZhuMinMorality;
  runEvent(EVENTS.recruit_xuzhu, xuzhuGs);
  assert.equal(xuzhuGs.party.some((m) => m.id === 'xu_zhu'), true);

  // Guo Jing is NOT recruited pre-battle, then requires book_05_done + morality + books
  const guoGs = createNewGameState('北侠徒');
  const guoPre = runEvent(EVENTS.book_05_event, guoGs);
  assert.deepEqual(guoPre.battlesStarted, ['book_05_battle']);
  assert.equal(guoGs.party.some((m) => m.id === 'guo_jing'), false);

  guoGs.flags.book_05_done = true;
  guoGs.morality = BALANCE.recruitment.guoJingMinMorality - 1;
  guoGs.collectedBooks = ['book_01', 'book_02', 'book_05'];
  runEvent(EVENTS.book_05_event, guoGs);
  assert.equal(guoGs.party.some((m) => m.id === 'guo_jing'), false);

  guoGs.morality = BALANCE.recruitment.guoJingMinMorality;
  guoGs.collectedBooks = ['book_05'];
  runEvent(EVENTS.book_05_event, guoGs);
  assert.equal(guoGs.party.some((m) => m.id === 'guo_jing'), false);

  guoGs.collectedBooks = Array.from({ length: BALANCE.recruitment.guoJingMinBooks }, (_, i) => `book_0${i + 1}`);
  runEvent(EVENTS.book_05_event, guoGs);
  assert.equal(guoGs.party.some((m) => m.id === 'guo_jing'), true);

  // Huang Rong strictly requires Guo Jing in party (even after book_05_done)
  const rongGs = createNewGameState('机灵鬼');
  rongGs.flags.book_05_done = true;
  const rongRefused = runEvent(EVENTS.recruit_huang_rong, rongGs);
  assert.equal(rongGs.party.some((m) => m.id === 'huang_rong'), false);
  assert.ok(rongRefused.seenTexts.some((t) => t.includes('靖哥哥')));
  assert.equal(recruitCompanion(rongGs, 'guo_jing').ok, true);
  runEvent(EVENTS.recruit_huang_rong, rongGs);
  assert.equal(rongGs.party.some((m) => m.id === 'huang_rong'), true);

  // Zhang Wuji can join before the Bright Peak battle once morality and books are met
  const zhangGs = createNewGameState('明教客');
  zhangGs.morality = 80;
  zhangGs.collectedBooks = ['book_01', 'book_02', 'book_03', 'book_04'];
  runEvent(EVENTS.recruit_zhang_wuji, zhangGs);
  assert.equal(zhangGs.party.some((m) => m.id === 'zhang_wuji'), false);

  zhangGs.morality = BALANCE.recruitment.zhangWujiMinMorality - 1;
  zhangGs.collectedBooks = Array.from({ length: BALANCE.recruitment.zhangWujiMinBooks }, (_, i) => `book_0${i + 1}`);
  runEvent(EVENTS.recruit_zhang_wuji, zhangGs);
  assert.equal(zhangGs.party.some((m) => m.id === 'zhang_wuji'), false);

  zhangGs.morality = BALANCE.recruitment.zhangWujiMinMorality;
  runEvent(EVENTS.recruit_zhang_wuji, zhangGs);
  assert.equal(zhangGs.party.some((m) => m.id === 'zhang_wuji'), true);
  assert.equal(zhangGs.flags.book_12_done, undefined);

  const peakLocked = runEvent(EVENTS.book_12_event, zhangGs);
  assert.deepEqual(peakLocked.battlesStarted, []);
  zhangGs.flags.binghuo_reunion_done = true;
  const peakOpen = runEvent(EVENTS.book_12_event, zhangGs);
  assert.deepEqual(peakOpen.battlesStarted, ['book_12_battle']);

  const reunionGs = createNewGameState('歸山客');
  reunionGs.morality = BALANCE.recruitment.zhangWujiMinMorality;
  reunionGs.collectedBooks = Array.from({ length: BALANCE.recruitment.zhangWujiMinBooks }, (_, i) => `book_0${i + 1}`);
  runEvent(EVENTS.recruit_zhang_wuji, reunionGs);
  assert.equal(reunionGs.party.some((m) => m.id === 'zhang_wuji'), true);
  runEvent(EVENTS.binghuo_event, reunionGs);
  assert.equal(reunionGs.party.some((m) => m.id === 'zhang_wuji'), true);
  assert.equal(dismissCompanion(reunionGs, 'zhang_wuji').ok, true);
  assert.equal(getSceneNpcs('wudang_mountain', reunionGs).some((n) => n.id === 'npc_zhang_wuji'), false);
  assert.equal(getSceneNpcs('bright_peak', reunionGs).some((n) => n.id === 'npc_zhang_wuji'), true);
  const afterLeave = runEvent(EVENTS.recruit_zhang_wuji, reunionGs);
  assert.ok(afterLeave.seenTexts.some((text) => text.includes('思念')));
  assert.equal(afterLeave.seenTexts.some((text) => text.includes('仍在冰火島')), false);
  assert.equal(reunionGs.party.some((m) => m.id === 'zhang_wuji'), true);

  const lingsheLocked = runEvent(EVENTS.lingshe_persian_event, zhangGs);
  assert.deepEqual(lingsheLocked.battlesStarted, []);
  zhangGs.flags.book_12_done = true;
  const lingsheOpen = runEvent(EVENTS.lingshe_persian_event, zhangGs);
  assert.deepEqual(lingsheOpen.battlesStarted, ['lingshe_persian_battle']);

  // Yang Guo & Xiao Longnv are NOT pre-recruited and allow neutral/evil routes once books/flag are met
  const shendiaoGs = createNewGameState('邪派侠');
  shendiaoGs.morality = 25;
  const yangPre = runEvent(EVENTS.book_10_event, shendiaoGs);
  assert.deepEqual(yangPre.battlesStarted, ['book_10_battle']);
  assert.equal(shendiaoGs.party.some((m) => m.id === 'yang_guo'), false);

  shendiaoGs.flags.book_10_done = true;
  shendiaoGs.collectedBooks = ['book_01', 'book_02', 'book_10'];
  runEvent(EVENTS.book_10_event, shendiaoGs);
  runEvent(EVENTS.recruit_xiaolongnv, shendiaoGs);
  assert.equal(shendiaoGs.party.some((m) => m.id === 'yang_guo'), false);
  assert.equal(shendiaoGs.party.some((m) => m.id === 'xiao_longnv'), false);

  shendiaoGs.collectedBooks = Array.from({ length: BALANCE.recruitment.yangGuoMinBooks }, (_, i) => `book_0${i + 1}`);
  shendiaoGs.flags.yang_guo_cured = true;
  runEvent(EVENTS.book_10_event, shendiaoGs);
  runEvent(EVENTS.recruit_yang_guo, shendiaoGs);
  assert.equal(shendiaoGs.party.some((m) => m.id === 'yang_guo'), true);
  assert.equal(shendiaoGs.party.some((m) => m.id === 'xiao_longnv'), false);
  runEvent(EVENTS.book_10_event, shendiaoGs);
  assert.equal(shendiaoGs.party.some((m) => m.id === 'xiao_longnv'), true);
});

test('after Heartless Valley, Yang Guo and Xiaolongnu stay together', () => {
  const books = Array.from({ length: BALANCE.recruitment.yangGuoMinBooks }, (_, i) => `book_0${i + 1}`);

  const beforeBattle = createNewGameState('戰前俠');
  beforeBattle.flags.yang_guo_cured = true;
  assert.equal(recruitCompanion(beforeBattle, 'yang_guo').ok, true);
  assert.equal(recruitCompanion(beforeBattle, 'xiao_longnv').ok, true);
  const beforeDismiss = dismissCompanion(beforeBattle, 'yang_guo');
  assert.equal(beforeDismiss.ok, true);
  if (beforeDismiss.ok) assert.equal(beforeDismiss.followed, undefined);
  assert.equal(beforeBattle.party.some((m) => m.id === 'xiao_longnv'), true);
  assert.equal(releaseLoneCondorCouple(beforeBattle), null);

  const gated = createNewGameState('拒行俠');
  gated.flags.book_10_done = true;
  gated.flags.yang_guo_cured = true;
  gated.collectedBooks = books;
  const refused = recruitCompanion(gated, 'xiao_longnv');
  assert.equal(refused.ok, false);
  if (!refused.ok) assert.equal(refused.reason, t('ui.xiaolongnv_only_leaves_with_yang_guo'));
  const refusedTalk = runEvent(EVENTS.book_10_event, gated);
  assert.equal(gated.party.some((m) => m.id === 'xiao_longnv'), false);
  assert.ok(refusedTalk.seenTexts.some((text) => text.includes(t('ev.book_10_event.xl_need_yang'))));
  const refusedRecruit = runEvent(EVENTS.recruit_xiaolongnv, gated);
  assert.equal(gated.party.some((m) => m.id === 'xiao_longnv'), false);
  assert.ok(refusedRecruit.seenTexts.some((text) => text.includes(t('ev.book_10_event.xl_need_yang'))));

  const fewBooks = createNewGameState('少書俠');
  fewBooks.flags.book_10_done = true;
  fewBooks.collectedBooks = ['book_10'];
  assert.equal(recruitCompanion(fewBooks, 'yang_guo').ok, true);
  const joinedEarly = runEvent(EVENTS.book_10_event, fewBooks);
  assert.equal(fewBooks.party.some((m) => m.id === 'xiao_longnv'), true);
  assert.equal(joinedEarly.seenTexts.some((text) => text.includes('4')), false);

  assert.equal(recruitCompanion(gated, 'yang_guo').ok, true);
  const joined = runEvent(EVENTS.book_10_event, gated);
  assert.equal(gated.party.some((m) => m.id === 'xiao_longnv'), true);
  assert.ok(joined.seenTexts.some((text) => text.includes(t('ev.book_10_event.xl_reunited_join'))));
  assert.equal(releaseLoneCondorCouple(gated), null);
  assert.equal(gated.party.some((m) => m.id === 'yang_guo'), true);
  assert.equal(gated.party.some((m) => m.id === 'xiao_longnv'), true);

  const yangLeaves = dismissCompanion(gated, 'yang_guo');
  assert.equal(yangLeaves.ok, true);
  if (yangLeaves.ok) {
    assert.equal(yangLeaves.followed?.id, 'xiao_longnv');
    assert.equal(yangLeaves.followText, 'ui.xiaolongnv_leaves_with_yang_guo');
  }
  assert.equal(gated.party.some((m) => m.id === 'yang_guo'), false);
  assert.equal(gated.party.some((m) => m.id === 'xiao_longnv'), false);

  const longLeaves = createNewGameState('隨姑俠');
  longLeaves.flags.book_10_done = true;
  assert.equal(recruitCompanion(longLeaves, 'yang_guo').ok, true);
  assert.equal(recruitCompanion(longLeaves, 'xiao_longnv').ok, true);
  const dismissedLong = dismissCompanion(longLeaves, 'xiao_longnv');
  assert.equal(dismissedLong.ok, true);
  if (dismissedLong.ok) {
    assert.equal(dismissedLong.followed?.id, 'yang_guo');
    assert.equal(dismissedLong.followText, 'ui.yang_guo_leaves_with_xiaolongnv');
  }
  assert.equal(longLeaves.party.some((m) => m.id === 'yang_guo'), false);
  assert.equal(longLeaves.party.some((m) => m.id === 'xiao_longnv'), false);

  const soloYang = createNewGameState('獨過俠');
  soloYang.flags.book_10_done = true;
  assert.equal(recruitCompanion(soloYang, 'yang_guo').ok, true);
  const releasedYang = releaseLoneCondorCouple(soloYang);
  assert.equal(releasedYang?.member.id, 'yang_guo');
  assert.equal(releasedYang?.text, 'ui.yang_guo_will_not_leave_valley_alone');
  assert.equal(soloYang.party.some((m) => m.id === 'yang_guo'), false);

  const soloLong = createNewGameState('獨龍俠');
  soloLong.flags.book_10_done = true;
  soloLong.party.push(createCharacterInstance(COMPANIONS.xiao_longnv));
  const releasedLong = releaseLoneCondorCouple(soloLong);
  assert.equal(releasedLong?.member.id, 'xiao_longnv');
  assert.equal(releasedLong?.text, 'ui.xiaolongnv_will_not_leave_valley_alone');
  assert.equal(soloLong.party.some((m) => m.id === 'xiao_longnv'), false);

  const neither = createNewGameState('空手俠');
  neither.flags.book_10_done = true;
  assert.equal(releaseLoneCondorCouple(neither), null);

  // Pre-battle dialogue adapts when Yang Guo is already with you or Jinlun Fawang is already defeated
  const xlWithYang = createNewGameState('攜過俠');
  assert.equal(recruitCompanion(xlWithYang, 'yang_guo').ok, true);
  const xlIntroWithYang = runEvent(EVENTS.book_10_event, xlWithYang, 1);
  assert.ok(xlIntroWithYang.seenTexts.some((text) => text.includes(t('ev.book_10_event.xl_intro_with_yang'))));

  const herbAfterBattle = createNewGameState('後療俠');
  herbAfterBattle.flags.book_10_done = true;
  const needHerbAfter = runEvent(EVENTS.recruit_yang_guo, herbAfterBattle);
  assert.ok(needHerbAfter.seenTexts.some((text) => text.includes(t('ev.recruit_yang_guo.need_herb_after_battle'))));
});

test('applyExpAndCultivation clamps exp at MAX_LEVEL while still cultivating manuals', () => {
  const gs = createNewGameState('满级侠', { level: 30, exp: 2905, aptitude: 80 });
  const hero = gs.party[0];
  equipManual(hero, 'manual_baseball');
  const bfBefore = hero.skills.find((s) => s.id === 'baseball_fist')!.exp;

  applyExpAndCultivation(hero, 500);
  assert.equal(hero.level, 30);
  assert.equal(hero.exp, 0);
  const bfAfter = hero.skills.find((s) => s.id === 'baseball_fist')!;
  assert.ok(bfAfter.level > 1 || bfAfter.exp > bfBefore);
});

test('calculateManualExpGain respects manualExpMultiplier and new manuals cultivate cleanly', () => {
  const base1 = calculateManualExpGain(20, 100, 70, 1.0);
  const base15 = calculateManualExpGain(20, 100, 70, 1.5);
  const base2 = calculateManualExpGain(20, 100, 70, 2.0);
  assert.ok(Math.abs(base2 - base1 * 2) <= 1, `expected base2 (${base2}) ≈ 2 * base1 (${base1})`);
  assert.ok(base15 > base1 && base15 < base2);
  assert.equal(calculateManualExpGain(20, 100, 70, 0), 0);

  const pairs: [string, string][] = [
    ['manual_xuantie_sword', 'xuantie_sword'],
    ['manual_jiuyin', 'jiuyin_zhenjing'],
    ['manual_xixing', 'xixing_dafa'],
    ['manual_tianshan_liuyang', 'tianshan_liuyang'],
    ['manual_shenzhao', 'shenzhao_jing'],
  ];

  const gs = createNewGameState('博学侠', { aptitude: 85, maxHp: 120, hp: 120, maxMp: 100, mp: 100, atk: 40, def: 30 });
  const hero = gs.party[0];
  for (const [manualId, skillId] of pairs) {
    addItemToInventory(gs, manualId, 1);
    const res = equipManual(hero, manualId);
    assert.equal(res.ok, true, `Failed to equip ${manualId}`);
    assert.ok(hero.skills.some((s) => s.id === skillId), `${manualId} should teach ${skillId}`);
    const atkBefore = hero.atk;
    const defBefore = hero.def;
    const hpBefore = hero.maxHp;
    const mpBefore = hero.maxMp;
    for (let i = 0; i < 6; i++) applyExpAndCultivation(hero, 120);
    const sk = hero.skills.find((s) => s.id === skillId)!;
    assert.ok(sk.level >= 2, `${skillId} should level up after cultivation`);
    assert.ok(
      hero.atk > atkBefore || hero.def > defBefore || hero.maxHp > hpBefore || hero.maxMp > mpBefore,
      `${manualId} should grant stat growth on level-up`
    );
  }

  // Roundtrip save/load preserves new skills & manuals
  const restored = deserializeState(serializeState(gs));
  assert.equal(restored.party[0].equippedManual, 'manual_shenzhao');
  for (const [, skillId] of pairs) {
    assert.ok(restored.party[0].skills.some((s) => s.id === skillId));
  }

  // Legacy save without new skills still loads cleanly
  const legacy = JSON.parse(serializeState(createNewGameState('旧档侠'))) as Record<string, unknown>;
  const legacyRestored = deserializeState(JSON.stringify(legacy));
  assert.equal(legacyRestored.party[0].skills.some((s) => s.id === 'xuantie_sword'), false);
  assert.equal(getCultivatingSkillId(legacyRestored.party[0]), null);
  assert.equal(getCultivatingSkillId({ equippedManual: 'manual_shenzhao' }), 'shenzhao_jing');
  assert.equal(getCultivatingSkillId({ equippedManual: 'manual_jiuyin' }), 'jiuyin_zhenjing');
});

test('low-level enemies decay skill exp, tiered exp curve scales steeply, and legacy saves migrate seamlessly', () => {
  assert.equal(calculateLowLevelSkillExpMultiplier(10, 10), 1.0);
  assert.equal(calculateLowLevelSkillExpMultiplier(10, 7), 1.0);
  assert.ok(calculateLowLevelSkillExpMultiplier(10, 4) < 1.0);
  assert.equal(
    calculateLowLevelSkillExpMultiplier(30, 2),
    BALANCE.progression.lowLevelSkillExpDecay.normal.minMultiplier
  );
  assert.equal(calculateLowLevelSkillExpMultiplier(20, undefined), 1.0);

  // Equal-level enemy grants more manual exp than much weaker enemy
  const a = createNewGameState('高战侠', { level: 18, aptitude: 70 }).party[0];
  const b = createNewGameState('虐菜侠', { level: 18, aptitude: 70 }).party[0];
  equipManual(a, 'manual_baseball');
  equipManual(b, 'manual_baseball');
  applyExpAndCultivation(a, 200, [], 18);
  applyExpAndCultivation(b, 200, [], 2);
  const skEqual = a.skills.find((s) => s.id === 'baseball_fist')!;
  const skWeak = b.skills.find((s) => s.id === 'baseball_fist')!;
  assert.ok(
    skEqual.level > skWeak.level || (skEqual.level === skWeak.level && skEqual.exp > skWeak.exp),
    `expected equal-level progress (Lv.${skEqual.level} ${skEqual.exp}) > low-level progress (Lv.${skWeak.level} ${skWeak.exp})`
  );

  // Tiered exp curve: supreme requires more than elite, elite more than common
  assert.ok(getSkillExpForNextLevel(5, 'common') < getSkillExpForNextLevel(5, 'elite'));
  assert.ok(getSkillExpForNextLevel(5, 'elite') < getSkillExpForNextLevel(5, 'supreme'));
  // Average aptitude (60) finishes Lv.9->10 supreme in 8-9 fights; low aptitude (30) takes longer but <= 15
  const avgAptFights = Math.ceil(
    getSkillExpForNextLevel(9, 'supreme') / calculateManualExpGain(20, 285, 60)
  );
  const lowAptFights = Math.ceil(
    getSkillExpForNextLevel(9, 'supreme') / calculateManualExpGain(18, 285, 30)
  );
  assert.ok(avgAptFights >= 8 && avgAptFights <= 9, `expected avg apt Lv.9->10 in [8, 9], got ${avgAptFights}`);
  assert.ok(
    lowAptFights > avgAptFights && lowAptFights <= 15,
    `expected low apt Lv.9->10 in (${avgAptFights}, 15], got ${lowAptFights}`
  );

  // Legacy save with existing skill level/exp preserves them cleanly
  const legacyGs = createNewGameState('旧档传承侠');
  legacyGs.party[0].skills = [{ id: 'dragon_palm', level: 7, exp: 123 }];
  const restored = deserializeState(serializeState(legacyGs));
  assert.deepEqual(restored.party[0].skills, [{ id: 'dragon_palm', level: 7, exp: 123 }]);
});

test('low-level skill EXP decay differentiates normal, T1, and T0 tiers and logs progress', () => {
  // T0 grandmaster (e.g. Saodi Monk Lv.20): never decays even at Lv.30
  assert.equal(calculateLowLevelSkillExpMultiplier(30, 20, 'T0'), 1.0);
  // T1 grandmaster (e.g. Hong Qigong Lv.16): full within safeGap=10, -5%/level beyond (floor 0.70)
  assert.equal(calculateLowLevelSkillExpMultiplier(26, 16, 'T1'), 1.0);
  assert.equal(calculateLowLevelSkillExpMultiplier(28, 16, 'T1'), 0.9);
  assert.equal(calculateLowLevelSkillExpMultiplier(30, 16, 'T1'), 0.8);
  assert.equal(
    calculateLowLevelSkillExpMultiplier(30, 13, 'T1'),
    BALANCE.progression.lowLevelSkillExpDecay.T1.minMultiplier
  );
  // Normal non-boss foe: steep decay down to 0.15
  assert.equal(calculateLowLevelSkillExpMultiplier(30, 20), 0.15);

  // Lv.30 hero (apt=45, manual_taixuan) fighting repeated Saodi Monk (Lv.20 T0, victoryExp=360)
  // Full gain: (18 + 360 * 0.12) * (0.45 + 45 / 75) = 61.2 * 1.05 = 64.26 -> 64 EXP (not 10!)
  const gsBoss = createNewGameState('悟玄侠', { level: 30, aptitude: 45 });
  const bossHero = gsBoss.party[0];
  addItemToInventory(gsBoss, 'manual_taixuan', 1);
  assert.equal(equipManual(bossHero, 'manual_taixuan').ok, true);
  const taixuan = bossHero.skills.find((s) => s.id === 'taixuan_jing')!;
  taixuan.level = 6;
  taixuan.exp = 100;
  const bossLogs: string[] = [];
  applyExpAndCultivation(bossHero, 360, bossLogs, 20, 'T0');
  assert.equal(taixuan.level, 6);
  assert.equal(taixuan.exp, 100 + 64);
  assert.ok(bossLogs.some((line) => line.includes('+64') && line.includes('7')));
  assert.equal(
    bossLogs.some((line) => line.includes('经验 +') || line.includes('經驗 +') || line.includes('EXP (')),
    false,
    'Lv.30 hero should not log character EXP progress'
  );

  // Sub-Lv.30 hero does NOT log character EXP when not leveling up, and logs concise level-up without fluff
  const midHero = createNewGameState('成长侠', { level: 15, exp: 0, aptitude: 60 }).party[0];
  const noLevelLogs: string[] = [];
  applyExpAndCultivation(midHero, 100, noLevelLogs, 15);
  assert.equal(noLevelLogs.length, 0, 'sub-Lv.30 hero without level-up or manual should emit no logs');

  const levelUpLogs: string[] = [];
  applyExpAndCultivation(midHero, 5000, levelUpLogs, 15);
  assert.ok(midHero.level > 15);
  assert.ok(levelUpLogs.some((line) => line.includes(`Lv.${midHero.level}`)));
  assert.equal(
    levelUpLogs.some((line) => line.includes('气血内力大增') || line.includes('氣血內力大增') || line.includes('surged')),
    false,
    'character level-up log should not include filler fluff'
  );

  // Skill Lv.10 breakthrough logs concisely without mastery fluff
  const maxSkillGs = createNewGameState('大成侠', { level: 30, aptitude: 60 });
  const maxSkillHero = maxSkillGs.party[0];
  addItemToInventory(maxSkillGs, 'manual_taixuan', 1);
  assert.equal(equipManual(maxSkillHero, 'manual_taixuan').ok, true);
  const maxTaixuan = maxSkillHero.skills.find((s) => s.id === 'taixuan_jing')!;
  maxTaixuan.level = 9;
  maxTaixuan.exp = getSkillExpForNextLevel(9, 'supreme') - 1;
  const breakthroughLogs: string[] = [];
  applyExpAndCultivation(maxSkillHero, 360, breakthroughLogs, 20, 'T0');
  assert.equal(maxTaixuan.level, 10);
  assert.ok(breakthroughLogs.some((line) => line.includes('10')));
  assert.equal(
    breakthroughLogs.some(
      (line) => line.includes('神功大成') || line.includes('威力暴涨') || line.includes('威力暴漲') || line.includes('Mastery')
    ),
    false,
    'Lv.10 skill breakthrough log should not include filler fluff'
  );

  // T1 grandmaster at Lv.30 vs Lv.16 gives 0.8x (0.8 * 64.26 -> 51), strictly between normal and T0
  const gsT1 = createNewGameState('问招侠', { level: 30, aptitude: 45 });
  const t1Hero = gsT1.party[0];
  addItemToInventory(gsT1, 'manual_taixuan', 1);
  assert.equal(equipManual(t1Hero, 'manual_taixuan').ok, true);
  const t1Skill = t1Hero.skills.find((s) => s.id === 'taixuan_jing')!;
  t1Skill.level = 6;
  t1Skill.exp = 100;
  applyExpAndCultivation(t1Hero, 360, [], 16, 'T1');
  const t1Gain = t1Skill.exp - 100;
  assert.ok(t1Gain > 10 && t1Gain < 64, `expected T1 gain in (10, 64), got ${t1Gain}`);

  // Non-boss weak foe still decays steeply without verbose weak-foe copy
  const gsWeak = createNewGameState('闲游侠', { level: 30, aptitude: 45 });
  const weakHero = gsWeak.party[0];
  addItemToInventory(gsWeak, 'manual_taixuan', 1);
  assert.equal(equipManual(weakHero, 'manual_taixuan').ok, true);
  const weakSkill = weakHero.skills.find((s) => s.id === 'taixuan_jing')!;
  weakSkill.level = 6;
  weakSkill.exp = 100;
  const weakLogs: string[] = [];
  applyExpAndCultivation(weakHero, 360, weakLogs, 20);
  const weakGain = weakSkill.exp - 100;
  assert.ok(weakGain < t1Gain);
  assert.ok(weakLogs.some((line) => line.includes(`+${weakGain}`)));
});

test('audioMuted persists across serialize/deserialize and defaults false for legacy saves', () => {
  const gs = createNewGameState('静音测试侠');
  assert.equal(gs.audioMuted, false);

  gs.audioMuted = true;
  const restored = deserializeState(serializeState(gs));
  assert.equal(restored.audioMuted, true);

  const legacy = JSON.parse(serializeState(gs)) as Record<string, unknown>;
  delete legacy.audioMuted;
  const legacyRestored = deserializeState(JSON.stringify(legacy));
  assert.equal(legacyRestored.audioMuted, false);
});

test('yunv_heart and companion starting skill cultivation closure, legacy backfill, and statuses', () => {
  const gs = createNewGameState('古墓传人测试', { aptitude: 40 });
  assert.equal(recruitCompanion(gs, 'xiao_longnv').ok, true);
  assert.equal(recruitCompanion(gs, 'xu_zhu').ok, true);
  assert.equal(recruitCompanion(gs, 'cheng_lingsu').ok, true);
  assert.equal(recruitCompanion(gs, 'tian_boguang').ok, true);

  const xln = gs.party.find((m) => m.id === 'xiao_longnv')!;
  const xuzhu = gs.party.find((m) => m.id === 'xu_zhu')!;
  const cheng = gs.party.find((m) => m.id === 'cheng_lingsu')!;
  const tian = gs.party.find((m) => m.id === 'tian_boguang')!;

  // Without manuals in bag, all companion starting skills clearly report missing_manual with target manual name
  assert.deepEqual(getSkillCultivationStatus(gs, xln, 'yunv_heart'), {
    status: 'missing_manual',
    manualId: 'manual_yunv_heart',
    manualName: 'item.manual_yunv_heart.name',
  });
  assert.deepEqual(getSkillCultivationStatus(gs, xln, 'yunv_sword'), {
    status: 'missing_manual',
    manualId: 'manual_yunv_sword',
    manualName: 'item.manual_yunv_sword.name',
  });
  assert.deepEqual(getSkillCultivationStatus(gs, xuzhu, 'tianshan_zhemei'), {
    status: 'missing_manual',
    manualId: 'manual_tianshan_zhemei',
    manualName: 'item.manual_tianshan_zhemei.name',
  });
  assert.deepEqual(getSkillCultivationStatus(gs, cheng, 'detox_art'), {
    status: 'missing_manual',
    manualId: 'manual_detox_art',
    manualName: 'item.manual_detox_art.name',
  });
  assert.deepEqual(getSkillCultivationStatus(gs, tian, 'kuangfeng_blade'), {
    status: 'missing_manual',
    manualId: 'manual_kuangfeng_blade',
    manualName: 'item.manual_kuangfeng_blade.name',
  });

  // Pure innate-only skills report innate_only
  assert.deepEqual(getSkillCultivationStatus(gs, gs.party[0], 'toad_gong'), {
    status: 'innate_only',
    scope: 'enemy',
  });

  // Aptitude gate applies ONLY to first-time learning; already-learned skills remain cultivable
  addItemToInventory(gs, 'manual_dugu', 1);
  gs.party[0].aptitude = 40;
  assert.equal(canEquipManual(gs.party[0], 'manual_dugu').ok, false);
  assert.equal(getSkillCultivationStatus(gs, gs.party[0], 'dugu_nine_swords').status, 'aptitude_blocked');
  gs.party[0].skills.push({ id: 'dugu_nine_swords', level: 1, exp: 0 });
  assert.equal(getSkillCultivationStatus(gs, gs.party[0], 'dugu_nine_swords').status, 'ready');

  // Legacy JSON save that already opened chests / cleared boss trials / recruited Tian Boguang backfills all missing manuals (including #60 manuals like manual_jiuyin)
  gs.openedChests.push(
    'chest_jueqing_swords',
    'chest_wudang',
    'chest_wuliang',
    'chest_yaowang',
    'chest_leigu',
    'chest_miao',
    'chest_tangshi',
    'chest_xueshan'
  );
  gs.flags.huang_yaoshi_trial_won = true;
  gs.flags.shaolin_spar_won = true;
  gs.flags.book_03_done = true;
  gs.flags.book_08_done = true;
  gs.flags.book_10_done = true;
  gs.flags.leigu_done = true;
  gs.sparringWins.zhou_botong_spar = 1;
  const migrated = deserializeState(serializeState(gs));
  for (const mid of [
    'manual_yunv_heart',
    'manual_yunv_sword',
    'manual_anran_palm',
    'manual_wudang_sword',
    'manual_tianshan_zhemei',
    'manual_tianshan_liuyang',
    'manual_tanzhi_finger',
    'manual_detox_art',
    'manual_yinyang_palm',
    'manual_kuangfeng_blade',
    'manual_jiuyin',
    'manual_blood_blade',
    'manual_xixing',
    'manual_xuantie_sword',
    'manual_miaojia_sword',
    'manual_shenzhao',
    'manual_six_meridian',
    'manual_flame_blade',
  ]) {
    assert.equal(
      migrated.inventory.filter((i) => i.id === mid).length,
      1,
      `expected backfilled manual ${mid}`
    );
  }

  // Re-importing does not duplicate backfilled manuals
  const reimported = deserializeState(serializeState(migrated));
  assert.equal(reimported.inventory.filter((i) => i.id === 'manual_yunv_heart').length, 1);
  assert.equal(reimported.inventory.filter((i) => i.id === 'manual_kuangfeng_blade').length, 1);
  assert.equal(reimported.inventory.filter((i) => i.id === 'manual_six_meridian').length, 1);
  assert.equal(reimported.inventory.filter((i) => i.id === 'manual_flame_blade').length, 1);

  // Equip and cultivate yunv_heart independently from yunv_sword, and verify JSON roundtrip
  const xlnMigrated = reimported.party.find((m) => m.id === 'xiao_longnv')!;
  assert.deepEqual(getSkillCultivationStatus(reimported, xlnMigrated, 'yunv_heart'), {
    status: 'ready',
    manualId: 'manual_yunv_heart',
    manualName: 'item.manual_yunv_heart.name',
  });
  assert.equal(equipManual(xlnMigrated, 'manual_yunv_heart').ok, true);
  assert.deepEqual(getSkillCultivationStatus(reimported, xlnMigrated, 'yunv_heart'), {
    status: 'cultivating',
    manualId: 'manual_yunv_heart',
    manualName: 'item.manual_yunv_heart.name',
  });

  const beforeHeart = xlnMigrated.skills.find((s) => s.id === 'yunv_heart')!;
  const beforeSword = xlnMigrated.skills.find((s) => s.id === 'yunv_sword')!;
  const startHeartLv = beforeHeart.level;
  const startSwordLv = beforeSword.level;
  applyExpAndCultivation(xlnMigrated, 260, [], 15, 'T1');
  assert.ok(beforeHeart.exp > 0 || beforeHeart.level > startHeartLv);
  assert.equal(beforeSword.level, startSwordLv);
  assert.equal(beforeSword.exp, 0);

  const afterSave = deserializeState(serializeState(reimported));
  const xlnAfter = afterSave.party.find((m) => m.id === 'xiao_longnv')!;
  assert.equal(xlnAfter.equippedManual, 'manual_yunv_heart');
  assert.deepEqual(
    xlnAfter.skills.find((s) => s.id === 'yunv_heart'),
    beforeHeart
  );
  assert.deepEqual(
    xlnAfter.skills.find((s) => s.id === 'yunv_sword'),
    beforeSword
  );

  // Reaching Lv.10 automatically stops cultivating the manual and blocks re-equipping it
  const heartEntry = xlnAfter.skills.find((s) => s.id === 'yunv_heart')!;
  heartEntry.level = 9;
  heartEntry.exp = getSkillExpForNextLevel(9, 'elite') - 1;
  applyExpAndCultivation(xlnAfter, 260, [], 15, 'T1');
  assert.equal(heartEntry.level, 10);
  assert.equal(heartEntry.exp, 0);
  assert.equal(xlnAfter.equippedManual, null, 'maxed skill should stop cultivating automatically');
  assert.equal(getSkillCultivationStatus(afterSave, xlnAfter, 'yunv_heart').status, 'maxed');
  assert.equal(equipManual(xlnAfter, 'manual_yunv_heart').ok, false, 'cannot re-equip a maxed manual');

  // Legacy save with a maxed manual still equipped clears equippedManual on deserialize
  xlnAfter.equippedManual = 'manual_yunv_heart';
  const cleanedSave = deserializeState(serializeState(afterSave));
  const xlnCleaned = cleanedSave.party.find((m) => m.id === 'xiao_longnv')!;
  assert.equal(xlnCleaned.equippedManual, null);

  // Saves strip character name/title display text (IDs only) and migrate legacy Simplified Chinese saves once
  const rawSerialized = JSON.parse(serializeState(cleanedSave)) as {
    playerName: string;
    party: Record<string, unknown>[];
    roster: Record<string, Record<string, unknown>>;
  };
  for (const m of rawSerialized.party) {
    assert.equal('name' in m, false, 'serialized party member must not store display name');
    assert.equal('title' in m, false, 'serialized party member must not store display title');
  }
  for (const m of Object.values(rawSerialized.roster)) {
    assert.equal('name' in m, false, 'serialized roster member must not store display name');
    assert.equal('title' in m, false, 'serialized roster member must not store display title');
  }

  const legacySave = createNewGameState('小虾米');
  assert.equal(recruitCompanion(legacySave, 'linghu_chong').ok, true);
  const legacyRaw = JSON.parse(serializeState(legacySave)) as {
    playerName: string;
    party: Record<string, unknown>[];
  };
  legacyRaw.playerName = '小虾米';
  legacyRaw.party[0].name = '小虾米';
  legacyRaw.party[0].title = '初入江湖';
  legacyRaw.party[1].name = '令狐冲';
  legacyRaw.party[1].title = '逍遥剑仙';
  const migratedLegacy = deserializeState(JSON.stringify(legacyRaw));
  assert.equal(migratedLegacy.playerName, 'char.xiao_xiami.name');
  assert.equal(migratedLegacy.party[0].name, 'char.xiao_xiami.name');
  assert.equal(migratedLegacy.party[0].title, 'char.xiao_xiami.title');
  assert.equal(migratedLegacy.party[1].name, 'char.linghu_chong.name');
  assert.equal(migratedLegacy.party[1].title, 'char.linghu_chong.title');
});

test('multi-boss T0/T1 battles award diminishing bonus EXP and skill cultivation from highest to lowest', () => {
  // Normal mobs never stack: take highest-level normal enemy just like before
  assert.equal(calculateMultiBossExpMultiplier([{ level: 5 }, { level: 12 }]), 1.0);
  assert.equal(
    calculateMultiBossSkillExpMultiplier(20, [{ level: 5 }, { level: 12 }]),
    calculateLowLevelSkillExpMultiplier(20, 12, undefined)
  );

  // Single T1 + normal minion does NOT trigger multi-boss bonus
  assert.equal(calculateMultiBossExpMultiplier([{ level: 15, bossTier: 'T1' }, { level: 6 }]), 1.0);
  assert.equal(
    calculateMultiBossSkillExpMultiplier(30, [{ level: 15, bossTier: 'T1' }, { level: 6 }]),
    calculateLowLevelSkillExpMultiplier(30, 15, 'T1')
  );

  // Dual T1 (e.g. Huang Yaoshi Lv.16 + Zhou Botong Lv.15):
  // Lv.30 decay is 0.80 (Lv.16) and 0.75 (Lv.15) -> 0.80 * 1.0 + 0.75 * 0.35 = 1.0625 (> solo T0 1.0)
  const duoT1 = [
    { level: 16, bossTier: 'T1' as const },
    { level: 15, bossTier: 'T1' as const },
  ];
  assert.equal(calculateMultiBossExpMultiplier(duoT1), 1.35);
  assert.equal(calculateMultiBossSkillExpMultiplier(30, duoT1), 1.0625);

  // T0 + T1 sorted highest-first regardless of input order: 1.0 * 1.0 + 0.75 * 0.35 = 1.2625 at Lv.30
  const mixedAsc = [
    { level: 15, bossTier: 'T1' as const },
    { level: 18, bossTier: 'T0' as const },
  ];
  const mixedDesc = [mixedAsc[1], mixedAsc[0]];
  assert.equal(calculateMultiBossExpMultiplier(mixedAsc), 1.35);
  assert.equal(calculateMultiBossSkillExpMultiplier(30, mixedAsc), 1.2625);
  assert.equal(calculateMultiBossSkillExpMultiplier(30, mixedDesc), 1.2625);

  // 3x T0 -> 1 + 0.35 + 0.1225 = 1.4725; 8x T0 capped at <= 1.6x
  const trioT0 = [
    { level: 19, bossTier: 'T0' as const },
    { level: 19, bossTier: 'T0' as const },
    { level: 20, bossTier: 'T0' as const },
  ];
  assert.equal(calculateMultiBossExpMultiplier(trioT0), 1.4725);
  assert.equal(calculateMultiBossSkillExpMultiplier(30, trioT0), 1.4725);
  const eightT0 = Array.from({ length: 8 }, () => ({ level: 20, bossTier: 'T0' as const }));
  assert.ok(calculateMultiBossExpMultiplier(eightT0) <= BALANCE.progression.multiBossExpBonus.maxMultiplier);
  assert.ok(calculateMultiBossExpMultiplier(eightT0) > 1.5);
  assert.ok(calculateMultiBossSkillExpMultiplier(30, eightT0) <= BALANCE.progression.multiBossExpBonus.maxMultiplier);

  // End-to-end battle victory: taohua_duo_trial (2x T1) gives 1.35x expReward and more skill EXP than solo huang_yaoshi_trial
  const gsDuo = createNewGameState('雙絕俠', { level: 30, aptitude: 70, maxHp: 900, hp: 900, maxMp: 500, mp: 500, atk: 300 });
  const gsSolo = createNewGameState('單挑俠', { level: 30, aptitude: 70, maxHp: 900, hp: 900, maxMp: 500, mp: 500, atk: 300 });
  addItemToInventory(gsDuo, 'manual_jiuyin', 1);
  addItemToInventory(gsSolo, 'manual_jiuyin', 1);
  equipManual(gsDuo.party[0], 'manual_jiuyin');
  equipManual(gsSolo.party[0], 'manual_jiuyin');

  const winBattle = (gs: GameState, battleId: 'taohua_duo_trial' | 'huang_yaoshi_trial') => {
    const b = createBattleState(gs, BATTLES[battleId]);
    const heroUnit = b.units.find((u) => u.team === 'ally')!;
    const foes = b.units.filter((u) => u.team === 'enemy');
    for (let i = 0; i < foes.length; i++) {
      foes[i].hp = 1;
      if (i > 0) foes[i].hp = 0;
    }
    heroUnit.x = foes[0].x;
    heroUnit.y = Math.max(0, foes[0].y - 1);
    executeSkill(b, heroUnit, 'baseball_fist', foes[0].x, foes[0].y);
    advanceTurn(b);
    return b;
  };

  const bDuo = winBattle(gsDuo, 'taohua_duo_trial');
  const bSolo = winBattle(gsSolo, 'huang_yaoshi_trial');
  assert.equal(bDuo.result?.outcome, 'victory');
  assert.equal(bSolo.result?.outcome, 'victory');
  assert.equal(bDuo.result?.exp, Math.round(680 * 1.35));
  assert.equal(bSolo.result?.exp, 460);
  const skDuo = gsDuo.party[0].skills.find((s) => s.id === 'jiuyin_zhenjing')!;
  const skSolo = gsSolo.party[0].skills.find((s) => s.id === 'jiuyin_zhenjing')!;
  const duoProgress = skDuo.level * 1000 + skDuo.exp;
  const soloProgress = skSolo.level * 1000 + skSolo.exp;
  assert.ok(duoProgress > soloProgress, `expected duo skill gain (${duoProgress}) > solo (${soloProgress})`);
});

test('issue #143: Xiaolongnv keeps aptitude 68, zuoyou_hubo triggers and remains cultivable, fallen_to_evil still marks the evil path', () => {
  const gs = createNewGameState('验证侠');
  assert.equal(COMPANIONS.xiao_longnv.aptitude, 68);
  assert.equal(recruitCompanion(gs, 'xiao_longnv').ok, true);
  const xl = gs.party.find((m) => m.id === 'xiao_longnv')!;
  assert.equal(hasZuoyouHubo(xl), true);
  addItemToInventory(gs, 'manual_zuoyou', 1);
  assert.equal(xl.skills.find((s) => s.id === 'zuoyou_hubo')?.level, 10);
  assert.equal(canEquipManual(xl, 'manual_zuoyou').ok, false);

  // High-aptitude hero who has NOT learned zuoyou_hubo is still blocked on first-time learning
  gs.party[0].aptitude = 68;
  assert.equal(canEquipManual(gs.party[0], 'manual_zuoyou').ok, false);

  // Falling below evilThreshold sets fallen_to_evil; later gains are not halved
  gs.morality = 42;
  changeMorality(gs, -5);
  assert.equal(gs.morality, 37);
  assert.equal(gs.flags.fallen_to_evil, true);
  changeMorality(gs, 2);
  assert.equal(gs.morality, 39);
  changeMorality(gs, 1);
  assert.equal(gs.morality, 40);
});

test('using pills reports current HP/MP and refuses when already full', () => {
  const gs = createNewGameState('小蝦米');
  const hero = gs.party[0];
  const qtyOf = (id: string): number => gs.inventory.find((entry) => entry.id === id)?.qty ?? 0;

  const fullHpQty = qtyOf('zhixue_cao');
  const fullHp = useConsumableOutsideBattle(gs, hero, 'zhixue_cao');
  assert.equal(fullHp.ok, false);
  if (!fullHp.ok) {
    assert.match(fullHp.reason, new RegExp(`${hero.hp}/${hero.maxHp}`));
    assert.match(fullHp.reason, new RegExp(`${hero.mp}/${hero.maxMp}`));
  }
  assert.equal(qtyOf('zhixue_cao'), fullHpQty);
  assert.equal(hero.hp, hero.maxHp);

  hero.hp = Math.max(1, hero.maxHp - 40);
  const hpBefore = hero.hp;
  const usedHp = useConsumableOutsideBattle(gs, hero, 'zhixue_cao');
  assert.equal(usedHp.ok, true);
  if (usedHp.ok) {
    assert.match(usedHp.message || '', new RegExp(`${hero.hp}/${hero.maxHp}`));
    assert.match(usedHp.message || '', new RegExp(`${hero.mp}/${hero.maxMp}`));
  }
  assert.equal(hero.hp, Math.min(hero.maxHp, hpBefore + 60));
  assert.equal(qtyOf('zhixue_cao'), fullHpQty - 1);

  const fullMpQty = qtyOf('xiaohuan_dan');
  const fullMp = useConsumableOutsideBattle(gs, hero, 'xiaohuan_dan');
  assert.equal(fullMp.ok, false);
  assert.equal(qtyOf('xiaohuan_dan'), fullMpQty);

  hero.mp = Math.max(0, hero.maxMp - 20);
  const mpBefore = hero.mp;
  const usedMp = useConsumableOutsideBattle(gs, hero, 'xiaohuan_dan');
  assert.equal(usedMp.ok, true);
  assert.equal(hero.mp, Math.min(hero.maxMp, mpBefore + 65));
  assert.equal(qtyOf('xiaohuan_dan'), fullMpQty - 1);

  hero.hp = hero.maxHp;
  hero.poisonLevel = 0;
  const fullDetoxQty = qtyOf('jiedu_san');
  const fullDetox = useConsumableOutsideBattle(gs, hero, 'jiedu_san');
  assert.equal(fullDetox.ok, false);
  assert.equal(qtyOf('jiedu_san'), fullDetoxQty);

  hero.poisonLevel = 2;
  const usedDetox = useConsumableOutsideBattle(gs, hero, 'jiedu_san');
  assert.equal(usedDetox.ok, true);
  assert.match(usedDetox.message || '', /餘毒已解/);
  assert.equal(hero.poisonLevel, 0);
  assert.equal(qtyOf('jiedu_san'), fullDetoxQty - 1);

  const afterCuredDetox = useConsumableOutsideBattle(gs, hero, 'jiedu_san');
  assert.equal(afterCuredDetox.ok, false);
  assert.equal(qtyOf('jiedu_san'), fullDetoxQty - 1);
});

test('getSortedLearnedSkills orders cultivating, maxed, ready, and remaining skills stably without mutating char.skills', () => {
  const gs = createNewGameState('測試少俠');
  const hero = gs.party[0];
  gs.inventory = [];
  addItemToInventory(gs, 'manual_baseball', 1);
  addItemToInventory(gs, 'manual_lingbo', 1);
  addItemToInventory(gs, 'manual_flame_blade', 1);

  hero.skills = [
    { id: 'toad_gong', level: 1, exp: 0 }, // innate_only
    { id: 'hujia_blade', level: 10, exp: 0 }, // maxed (1st)
    { id: 'yunv_heart', level: 1, exp: 0 }, // missing_manual
    { id: 'baseball_fist', level: 1, exp: 0 }, // ready (1st)
    { id: 'jiuyang_gong', level: 10, exp: 0 }, // maxed (2nd)
    { id: 'lingbo_steps', level: 4, exp: 69 }, // ready (2nd)
    { id: 'flame_blade', level: 7, exp: 252 }, // cultivating
  ];
  hero.equippedManual = 'manual_flame_blade';

  const originalIds = hero.skills.map((s) => s.id);
  const sorted = getSortedLearnedSkills(gs, hero);

  assert.deepEqual(
    sorted.map((s) => s.entry.id),
    [
      'flame_blade',
      'hujia_blade',
      'jiuyang_gong',
      'baseball_fist',
      'lingbo_steps',
      'yunv_heart',
      'toad_gong',
    ]
  );
  assert.deepEqual(
    sorted.map((s) => s.status.status),
    [
      'cultivating',
      'maxed',
      'maxed',
      'ready',
      'ready',
      'missing_manual',
      'innate_only',
    ]
  );
  assert.deepEqual(
    hero.skills.map((s) => s.id),
    originalIds,
    'char.skills must not be mutated in place'
  );
});

test('getSortedGearEntries pins equipped weapon and armor above backpack gear without mutating inventory', () => {
  const gs = createNewGameState('測試少俠');
  const hero = gs.party[0];
  gs.inventory = [];
  addItemToInventory(gs, 'zhixue_cao', 2);
  addItemToInventory(gs, 'manual_baseball', 1);
  addItemToInventory(gs, 'jiachuan_jian', 1);
  addItemToInventory(gs, 'wucan_cloth', 1);

  hero.equippedWeapon = 'tulong_dao';
  hero.equippedArmor = 'ruanwei_armor';

  const originalInv = gs.inventory.map((i) => ({ ...i }));
  const sorted = getSortedGearEntries(gs, hero);

  assert.deepEqual(
    sorted.map((e) => (e.kind === 'equipped' ? `equipped:${e.slot}:${e.id}` : `backpack:${e.id}:${e.qty}`)),
    [
      'equipped:weapon:tulong_dao',
      'equipped:armor:ruanwei_armor',
      'backpack:jiachuan_jian:1',
      'backpack:wucan_cloth:1',
    ]
  );
  assert.deepEqual(gs.inventory, originalInv, 'inventory must not be mutated');

  // After unequipping weapon, only armor stays pinned and tulong_dao moves to backpack
  const res = unequipGear(gs, hero, 'weapon');
  assert.equal(res.ok, true);
  assert.deepEqual(
    getSortedGearEntries(gs, hero).map((e) => (e.kind === 'equipped' ? `equipped:${e.slot}:${e.id}` : `backpack:${e.id}:${e.qty}`)),
    [
      'equipped:armor:ruanwei_armor',
      'backpack:jiachuan_jian:1',
      'backpack:wucan_cloth:1',
      'backpack:tulong_dao:1',
    ]
  );

  // With nothing equipped, only backpack gear entries are returned (no empty placeholders)
  assert.equal(unequipGear(gs, hero, 'armor').ok, true);
  assert.deepEqual(
    getSortedGearEntries(gs, hero).map((e) => (e.kind === 'equipped' ? `equipped:${e.slot}:${e.id}` : `backpack:${e.id}:${e.qty}`)),
    [
      'backpack:jiachuan_jian:1',
      'backpack:wucan_cloth:1',
      'backpack:tulong_dao:1',
      'backpack:ruanwei_armor:1',
    ]
  );
});

test('righteous companions auto-leave on morality drops, block low-morality re-recruit, and Guide copy matches mechanics', () => {
  const runSteps = (
    steps: Parameters<EventRunner['run']>[0],
    state: ReturnType<typeof createNewGameState>,
    choiceMatcher?: (label: string) => boolean
  ) => {
    const dialogues: { speaker: string; text: string }[] = [];
    const toasts: string[] = [];
    let dlg: import('../src/types.ts').DialogueShowOptions | null = null;
    const runner = new EventRunner({
      showDialogue: (opts) => {
        dlg = opts;
      },
      showToast: (msg) => {
        toasts.push(msg);
      },
      startBattle: () => {},
      openEnding: () => {},
      onStateChange: () => {},
    });
    runner.run(steps, state);
    let guard = 0;
    while (dlg && guard++ < 12) {
      const cur: import('../src/types.ts').DialogueShowOptions = dlg;
      dlg = null;
      if (cur.choices && cur.choices.length > 0) {
        const picked = choiceMatcher ? cur.choices.find((c) => choiceMatcher(c.label)) : cur.choices[0];
        if (!picked) break;
        picked.onSelect();
      } else {
        dialogues.push({ speaker: cur.speaker, text: cur.text });
        if (cur.onAdvance) cur.onAdvance();
      }
    }
    return { dialogues, toasts };
  };

  // 1. Tiered auto-leave on negative morality drops (55 -> 48 -> 44 -> 38)
  const makeState = (ids: string[], morality: number) => {
    const gs = createNewGameState('檢驗俠');
    gs.morality = morality;
    for (const id of ids) {
      assert.equal(recruitCompanion(gs, id).ok, true);
    }
    return gs;
  };

  // Batch A: the 4 morality-gated companions with uniform delta=5 (guo_jing: 60, zhang_wuji/xu_zhu: 55, di_yun: 50) + huang_rong (non-gated)
  const batchA = makeState(['guo_jing', 'zhang_wuji', 'xu_zhu', 'di_yun', 'huang_rong'], 65);
  batchA.flags.recruited_guo_jing = true;
  batchA.flags.recruited_zhang_wuji = true;
  batchA.flags.recruited_xuzhu = true;
  batchA.flags.recruited_di_yun = true;
  batchA.flags.book_03_done = true;
  batchA.flags.book_05_done = true;
  batchA.flags.book_12_done = true;
  batchA.collectedBooks = ['book_01', 'book_02', 'book_03', 'book_04', 'book_05'];
  const guo = batchA.party.find((m) => m.id === 'guo_jing')!;
  guo.level = 19;
  guo.maxHp = 888;
  const xuzhu = batchA.party.find((m) => m.id === 'xu_zhu')!;
  xuzhu.level = 15;
  xuzhu.maxHp = 666;

  // Drop 65 -> 59: only guo_jing (< 60) leaves
  const drop59 = applyMoralityChange(batchA, -6);
  assert.equal(drop59.morality, 59);
  assert.deepEqual(
    drop59.departed.map((m) => m.id),
    ['guo_jing']
  );
  assert.deepEqual(
    batchA.party.map((m) => m.id),
    ['xiao_xiami', 'zhang_wuji', 'xu_zhu', 'di_yun', 'huang_rong']
  );

  // Drop 59 -> 54: zhang_wuji and xu_zhu (< 55) leave
  const drop54 = applyMoralityChange(batchA, -5);
  assert.equal(drop54.morality, 54);
  assert.deepEqual(
    drop54.departed.map((m) => m.id),
    ['zhang_wuji', 'xu_zhu']
  );
  assert.equal(batchA.roster.guo_jing.level, 19);
  assert.equal(batchA.roster.guo_jing.maxHp, 888);
  assert.equal(batchA.roster.xu_zhu.level, 15);
  assert.equal(batchA.roster.xu_zhu.maxHp, 666);
  assert.deepEqual(
    batchA.party.map((m) => m.id),
    ['xiao_xiami', 'di_yun', 'huang_rong']
  );

  // Drop 54 -> 49: di_yun (< 50) leaves; huang_rong stays
  const drop49 = applyMoralityChange(batchA, -5);
  assert.equal(drop49.morality, 49);
  assert.deepEqual(
    drop49.departed.map((m) => m.id),
    ['di_yun']
  );
  assert.deepEqual(
    batchA.party.map((m) => m.id),
    ['xiao_xiami', 'huang_rong']
  );

  // Batch B & C: all 11 non-morality-gated companions NEVER auto-leave even at morality 10
  const batchB = makeState(['hu_fei', 'duan_yu', 'yuan_chengzhi', 'shi_potian', 'huang_rong'], 45);
  const dropB10 = applyMoralityChange(batchB, -35);
  assert.equal(dropB10.morality, 10);
  assert.deepEqual(dropB10.departed, []);
  assert.equal(batchB.party.length, 6);

  const batchC = makeState(
    ['yang_guo', 'xiao_longnv', 'linghu_chong', 'cheng_lingsu', 'wang_yuyan'],
    45
  );
  const drop10 = applyMoralityChange(batchC, -35);
  assert.equal(drop10.morality, 10);
  assert.deepEqual(drop10.departed, []);
  assert.equal(batchC.party.length, 6);

  // Tian Boguang also stays at low morality
  const rogue = makeState(['tian_boguang'], 20);
  const drop15 = applyMoralityChange(rogue, -5);
  assert.equal(drop15.morality, 15);
  assert.deepEqual(drop15.departed, []);
  assert.equal(rogue.party.some((m) => m.id === 'tian_boguang'), true);

  // 2. Positive morality change never triggers auto-leave even if below threshold
  const contrived = makeState(['guo_jing'], 30);
  const gain = applyMoralityChange(contrived, 2);
  assert.deepEqual(gain.departed, []);
  assert.equal(contrived.party.some((m) => m.id === 'guo_jing'), true);

  // 3. Original recruitment morality gates remain strictly enforced on re-recruitment (even with recruited_* = true & saved in roster)
  batchA.morality = BALANCE.recruitment.diYunMinMorality - 1;
  runSteps(EVENTS.recruit_di_yun, batchA);
  assert.equal(batchA.party.some((m) => m.id === 'di_yun'), false);
  batchA.morality = BALANCE.recruitment.diYunMinMorality;
  runSteps(EVENTS.recruit_di_yun, batchA);
  assert.equal(batchA.party.some((m) => m.id === 'di_yun'), true);

  assert.ok(getSceneNpcs('shaolin_temple', batchA).some((n) => n.id === 'npc_xuzhu'));
  batchA.morality = BALANCE.recruitment.xuZhuMinMorality - 1;
  const xuzhuRefused = runSteps(EVENTS.recruit_xuzhu, batchA);
  assert.equal(batchA.party.some((m) => m.id === 'xu_zhu'), false);
  assert.ok(xuzhuRefused.dialogues.some((d) => d.text === t('ev.recruit_xuzhu.line_8')));
  batchA.morality = BALANCE.recruitment.xuZhuMinMorality;
  runSteps(EVENTS.recruit_xuzhu, batchA);
  const rejoinedXu = batchA.party.find((m) => m.id === 'xu_zhu');
  assert.ok(rejoinedXu && rejoinedXu.level === 15 && rejoinedXu.maxHp === 666);

  batchA.morality = BALANCE.recruitment.zhangWujiMinMorality - 1;
  runSteps(EVENTS.recruit_zhang_wuji, batchA);
  assert.equal(batchA.party.some((m) => m.id === 'zhang_wuji'), false);
  batchA.morality = BALANCE.recruitment.zhangWujiMinMorality;
  runSteps(EVENTS.recruit_zhang_wuji, batchA);
  assert.equal(batchA.party.some((m) => m.id === 'zhang_wuji'), true);

  batchA.morality = BALANCE.recruitment.guoJingMinMorality - 1;
  runSteps(EVENTS.book_05_event, batchA);
  assert.equal(batchA.party.some((m) => m.id === 'guo_jing'), false);
  batchA.morality = BALANCE.recruitment.guoJingMinMorality;
  runSteps(EVENTS.book_05_event, batchA);
  const rejoinedGuo = batchA.party.find((m) => m.id === 'guo_jing');
  assert.ok(rejoinedGuo && rejoinedGuo.level === 19 && rejoinedGuo.maxHp === 888);

  // Non-gated companions (Hu Fei, Duan Yu, Yuan Chengzhi, Shi Potian) still recruit freely at morality 35
  const lowMoralGs = createNewGameState('無門檻俠');
  lowMoralGs.morality = 35;
  lowMoralGs.flags.wuliang_statue_seen = true;
  lowMoralGs.flags.book_13_done = true;
  lowMoralGs.collectedBooks = ['book_01', 'book_02', 'book_03'];

  runSteps(EVENTS.recruit_hu_fei, lowMoralGs);
  assert.equal(lowMoralGs.party.some((m) => m.id === 'hu_fei'), true);
  runSteps(EVENTS.recruit_duan_yu, lowMoralGs);
  assert.equal(lowMoralGs.party.some((m) => m.id === 'duan_yu'), true);
  runSteps(EVENTS.book_13_event, lowMoralGs);
  assert.equal(lowMoralGs.party.some((m) => m.id === 'yuan_chengzhi'), true);
  runSteps(EVENTS.recruit_shi_potian, lowMoralGs);
  assert.equal(lowMoralGs.party.some((m) => m.id === 'shi_potian'), true);

  // 4. Event with negative changeMorality emits departure toast and farewell dialogue
  const evGs = makeState(['xu_zhu'], 60);
  const innRes = runSteps(
    EVENTS.inn_rest_heluo,
    evGs,
    (label) => label === 'ev.inn_rest_heluo.opt_12'
  );
  assert.equal(evGs.morality, 52);
  assert.equal(evGs.party.some((m) => m.id === 'xu_zhu'), false);
  assert.ok(
    innRes.toasts.some((msg) => msg.includes(t('char.xu_zhu.name')) && msg.includes('離隊')),
    `expected departure toast, got: ${JSON.stringify(innRes.toasts)}`
  );
  assert.ok(
    innRes.dialogues.some(
      (d) => d.speaker === 'char.xu_zhu.name' && d.text === t('ui.righteous_companion_farewell')
    ),
    `expected farewell dialogue from Xuzhu, got: ${JSON.stringify(innRes.dialogues)}`
  );

  // 5. Guide copy matches actual mechanics and LOCATIONS.length (34) in both locales
  const prevLang = getLang();
  try {
    setLang('zh-Hant');
    const zhMoral = t('ui.morality_chivalrous_deeds_raise_morality_unl');
    assert.equal(zhMoral.includes('胡斐'), false);
    assert.ok(
      zhMoral.includes('郭靖') &&
        zhMoral.includes('虛竹') &&
        zhMoral.includes('張無忌') &&
        zhMoral.includes('狄雲') &&
        zhMoral.includes('自動離隊')
    );
    assert.ok(t('ui.main_goal_journey_across_28_famed_sects_and').includes(String(LOCATIONS.length)));

    setLang('en');
    const enMoral = t('ui.morality_chivalrous_deeds_raise_morality_unl');
    assert.equal(enMoral.includes('Hu Fei'), false);
    assert.ok(
      enMoral.includes('Guo Jing') &&
        enMoral.includes('Xuzhu') &&
        enMoral.includes('Zhang Wuji') &&
        enMoral.includes('Di Yun') &&
        enMoral.includes('leave automatically')
    );
    assert.ok(t('ui.main_goal_journey_across_28_famed_sects_and').includes(String(LOCATIONS.length)));
  } finally {
    setLang(prevLang);
  }
});

test('zuoyou_hubo trigger rate helpers and starting master levels match design', () => {
  assert.equal(getZuoyouHuboTriggerRateForLevel(0), 1.0);
  assert.equal(getZuoyouHuboTriggerRateForLevel(1), 1.0);
  assert.equal(getZuoyouHuboTriggerRateForLevel(5), 1.0);
  assert.equal(getZuoyouHuboTriggerRateForLevel(10), 1.0);

  const hero = createNewGameState('驗證俠').party[0];
  assert.equal(getZuoyouHuboTriggerChance(hero), 0);
  assert.equal(getZuoyouHuboTriggerChance(null), 0);

  assert.equal(getZuoyouHuboTriggerChance(COMPANIONS.guo_jing), 1.0);
  assert.equal(getZuoyouHuboTriggerChance(COMPANIONS.xiao_longnv), 1.0);
  assert.equal(getZuoyouHuboTriggerChance(ENEMIES.zhou_botong), 1.0);
});

