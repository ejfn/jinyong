import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import module from 'node:module';
import path from 'node:path';
import { OVERWORLD_SIZE, TILES, WALKABLE_LAND, WALKABLE_WATER } from '../src/core/constants.ts';
import { BALANCE } from '../src/config/balance.ts';
import { LOCATIONS, LOCATION_MAP, MAINLAND_HARBORS, OVERWORLD_GRID, getLocationInFootprint, isLocationRevealed } from '../src/data/overworld.ts';
import { SCENES } from '../src/data/scenes.ts';
import { BATTLES, EVENTS } from '../src/data/events.ts';
import { FLAGS, SAVE_MIGRATION_FLAGS, SYSTEM_PRODUCED_FLAGS } from '../src/data/flags.ts';
import { ITEMS, BOOKS } from '../src/data/items.ts';
import { SKILLS } from '../src/data/skills.ts';
import { COMPANIONS, ENEMIES, NPC_PROFILES } from '../src/data/characters.ts';
import { createNewGameState, createCharacterInstance, deserializeState, serializeState } from '../src/core/state.ts';
import { createBattleState } from '../src/systems/battle.ts';
import { addItemToInventory, getItemQty } from '../src/systems/progression.ts';
import { dismissCompanion, recruitCompanion, releaseLoneCondorCouple } from '../src/systems/progression.ts';
import {
  EventRunner,
  evaluateChestMorality,
  evaluateSparringGate,
  getBookIntelPrice,
  getBookJournalEntries,
  getMoralityRoute,
  getNextBookRumor,
  purchaseBookIntel,
} from '../src/systems/quest.ts';
import {
  NPC_MIGRATION_RULES,
  getAllCharacterWhereabouts,
  getMigratedWhereaboutsSummary,
  getNpcCurrentLocation,
  getSceneNpcs,
} from '../src/systems/npcMigration.ts';
import { LANDMARK_SPRITE_METRICS, resolveLandmarkSpriteKey } from '../src/render/landmarkMeta.ts';
import { getLang, setLang, t } from '../src/i18n/index.ts';
import { ZH_HANT } from '../src/i18n/zh-hant.ts';
import { EN } from '../src/i18n/en.ts';
import { renderBooksTab } from '../src/ui/menus/books.ts';
import type { MenuTabHost } from '../src/ui/menus/context.ts';
import type { BattleDef, BookTier, CharacterTemplate, ChestOwner, DialogueChoice, DialogueShowOptions, EventStep, GameState, ItemDef, SkillDef } from '../src/types.ts';

const BATTLES_RECORD: Record<string, BattleDef> = BATTLES;
const EVENTS_RECORD: Record<string, EventStep[]> = EVENTS;
const ITEMS_RECORD: Record<string, ItemDef> = ITEMS;
const SKILLS_RECORD: Record<string, SkillDef> = SKILLS;
const COMPANIONS_RECORD: Record<string, CharacterTemplate> = COMPANIONS;
const ENEMIES_RECORD: Record<string, CharacterTemplate> = ENEMIES;

const VALID_CHEST_OWNERS = new Set<ChestOwner>(['unowned', 'villain', 'cave', 'sect', 'civilian']);

function visitEventSteps(steps: EventStep[] | undefined, onStep: (step: EventStep) => void): void {
  if (!steps) return;
  for (const step of steps) {
    onStep(step);
    switch (step.type) {
      case 'choice':
        for (const opt of step.options) visitEventSteps(opt.actions, onStep);
        break;
      case 'checkFlag':
      case 'checkBooks':
      case 'checkMorality':
      case 'checkItem':
      case 'checkParty':
        visitEventSteps(step.onTrue, onStep);
        visitEventSteps(step.onFalse, onStep);
        break;
      case 'checkSparringGate':
        visitEventSteps(step.onAllowed, onStep);
        visitEventSteps(step.onTooWeak, onStep);
        visitEventSteps(step.onTooStrong, onStep);
        break;
      case 'spendSilver':
      case 'recruit':
        visitEventSteps(step.onSuccess, onStep);
        visitEventSteps(step.onFail, onStep);
        break;
      case 'dialogue':
      case 'giveItem':
      case 'removeItem':
      case 'giveBook':
      case 'changeMorality':
      case 'setFlag':
      case 'healParty':
      case 'giveBoat':
      case 'unlockLocation':
      case 'toast':
      case 'startBattle':
      case 'showRumor':
      case 'buyBookIntel':
      case 'showWhereabouts':
      case 'announceSummit':
      case 'openEnding':
        break;
      default: {
        const _never: never = step;
        void _never;
      }
    }
  }
}

function collectProducedFlags(): Set<string> {
  const flags = new Set<string>();
  for (const steps of Object.values(EVENTS_RECORD)) {
    visitEventSteps(steps, (step) => {
      if (step.type === 'setFlag') flags.add(step.flag);
    });
  }
  for (const b of Object.values(BATTLES_RECORD)) {
    for (const f of b.onVictoryFlags || []) flags.add(f);
  }
  return flags;
}

function collectConsumedFlags(): Set<string> {
  const flags = new Set<string>();
  for (const steps of Object.values(EVENTS_RECORD)) {
    visitEventSteps(steps, (step) => {
      if (step.type === 'checkFlag') flags.add(step.flag);
    });
  }
  for (const sc of Object.values(SCENES)) {
    for (const ch of sc.chests || []) {
      if (ch.unlockFlag) flags.add(ch.unlockFlag);
    }
  }
  for (const rule of NPC_MIGRATION_RULES) {
    for (const stage of rule.stages) {
      if (stage.when.flagTrue) flags.add(stage.when.flagTrue);
      if (stage.when.flagFalse) flags.add(stage.when.flagFalse);
    }
  }
  for (const gate of Object.values(BALANCE.sparring.gates)) {
    if ('requireFlag' in gate && gate.requireFlag) flags.add(gate.requireFlag);
    if ('requireFlagForTooStrong' in gate && gate.requireFlagForTooStrong) flags.add(gate.requireFlagForTooStrong);
    if ('bypassFlag' in gate && gate.bypassFlag) flags.add(gate.bypassFlag);
  }
  return flags;
}

test('flag catalog covers every produced and consumed flag', () => {
  const produced = collectProducedFlags();
  const consumed = collectConsumedFlags();
  const catalog = new Set<string>(FLAGS);
  const allow = new Set<string>([...SAVE_MIGRATION_FLAGS, ...SYSTEM_PRODUCED_FLAGS]);
  for (const flag of produced) {
    assert.ok(catalog.has(flag), `produced flag ${flag} missing from FLAGS`);
  }
  for (const flag of consumed) {
    assert.ok(catalog.has(flag), `consumed flag ${flag} missing from FLAGS`);
  }
  for (const flag of FLAGS) {
    assert.ok(produced.has(flag) || allow.has(flag), `FLAGS entry ${flag} is never produced`);
  }
});

test('all overworld landmarks are within bounds and linked to valid scenes', () => {
  assert.ok(LOCATIONS.length >= 34);
  assert.equal(LOCATION_MAP.beichou_house?.fastTravelHub, true);
  assert.equal(LOCATION_MAP.xueshan_sect?.fastTravelHub, true);
  assert.equal(LOCATION_MAP.miaorenfeng_home?.fastTravelHub, true);
  assert.equal(LOCATION_MAP.jueqing_valley?.fastTravelHub, true);
  assert.equal(LOCATION_MAP.lingshe_island?.requiresBoat, true);
  for (const id of ['beichou_house', 'xueshan_sect', 'motian_cliff', 'shendiao_cave', 'wuliang_cave', 'lingshe_island']) {
    assert.ok(LOCATION_MAP[id], `missing new landmark ${id}`);
  }
  for (const loc of LOCATIONS) {
    assert.ok(loc.x >= 0 && loc.x < OVERWORLD_SIZE, `${loc.id} x out of bounds`);
    assert.ok(loc.y >= 0 && loc.y < OVERWORLD_SIZE, `${loc.id} y out of bounds`);
    assert.equal(OVERWORLD_GRID[loc.y][loc.x], TILES.LANDMARK, `${loc.id} missing LANDMARK tile`);
    assert.ok(SCENES[loc.sceneId], `${loc.id} references missing scene ${loc.sceneId}`);
    for (const dx of [0, -1]) {
      for (const dy of [0, -1]) {
        assert.equal(
          getLocationInFootprint(loc.x + dx, loc.y + dy)?.id,
          loc.id,
          `${loc.id} 2x2 footprint tile (${loc.x + dx},${loc.y + dy}) mismatch`
        );
      }
    }
  }
});

test('all scenes have valid walkable spawn and exit portals', () => {
  const producedFlags = collectProducedFlags();
  for (const sc of Object.values(SCENES)) {
    assert.ok(sc.spawn, `${sc.id} missing spawn`);
    assert.ok(WALKABLE_LAND.has(sc.grid[sc.spawn.y][sc.spawn.x]), `${sc.id} spawn not walkable`);
    assert.equal(sc.grid[sc.exit.y][sc.exit.x], TILES.PORTAL, `${sc.id} exit not a portal`);
    for (const npc of sc.npcs || []) {
      assert.ok(EVENTS_RECORD[npc.eventId], `NPC ${npc.id} in ${sc.id} missing event ${npc.eventId}`);
    }
    assert.ok((sc.chests || []).length <= 2, `Scene ${sc.id} has ${(sc.chests || []).length} chests (max 2)`);
    for (const ch of sc.chests || []) {
      assert.ok(VALID_CHEST_OWNERS.has(ch.owner), `Chest ${ch.id} invalid owner ${ch.owner}`);
      if (ch.owner === 'unowned' || ch.owner === 'villain' || ch.owner === 'cave') {
        assert.notEqual(ch.stealing, true, `Chest ${ch.id} (${ch.owner}) must not be stealing`);
        assert.equal(ch.moralityDelta, 0, `Chest ${ch.id} (${ch.owner}) must have 0 moralityDelta`);
      }
      if (ch.unlockCompanionId) {
        assert.ok(ch.unlockCompanionId in COMPANIONS, `Chest ${ch.id} unknown unlockCompanionId ${ch.unlockCompanionId}`);
      }
      if (ch.unlockFlag) {
        assert.ok(producedFlags.has(ch.unlockFlag), `Chest ${ch.id} unlockFlag ${ch.unlockFlag} is never set`);
      }
      for (const it of ch.items || []) {
        assert.ok(ITEMS_RECORD[it.id], `Chest ${ch.id} references unknown item ${it.id}`);
      }
    }
  }
});

test('evaluateChestMorality enforces owner rules, unlock flags, and companion exemptions', () => {
  const findChest = (sceneId: string, chestId: string) => {
    const ch = SCENES[sceneId].chests.find((c) => c.id === chestId);
    assert.ok(ch, `Missing chest ${chestId} in ${sceneId}`);
    return ch;
  };

  const gs = createNewGameState('正气侠');

  // Hard-locked cave/villain chests stay locked until their unlockFlag is set
  for (const [sceneId, chestId] of [
    ['tangshi_cave', 'chest_tangshi'],
    ['heimu_cliff', 'chest_heimu'],
    ['xiake_island', 'chest_xiake'],
  ] as const) {
    assert.deepEqual(evaluateChestMorality(gs, findChest(sceneId, chestId)), {
      isStealing: false,
      isLocked: true,
      moralityDelta: 0,
      unlockedByOwner: false,
    });
  }

  // Unlocked unowned / cave / villain chests never deduct morality
  for (const [sceneId, chestId] of [
    ['shenlong_island', 'chest_shenlong'],
    ['xiaoxiami_home', 'chest_home_starter'],
  ] as const) {
    assert.deepEqual(evaluateChestMorality(gs, findChest(sceneId, chestId)), {
      isStealing: false,
      isLocked: false,
      moralityDelta: 0,
      unlockedByOwner: false,
    });
  }

  // Hard-locked civilian chest: locked before unlockFlag, exempt after
  const fuweiChest = findChest('fuwei_agency', 'chest_fuwei_bixie');
  assert.deepEqual(evaluateChestMorality(gs, fuweiChest), {
    isStealing: false,
    isLocked: true,
    moralityDelta: 0,
    unlockedByOwner: false,
  });
  gs.flags.fuwei_done = true;
  assert.deepEqual(evaluateChestMorality(gs, fuweiChest), {
    isStealing: false,
    isLocked: false,
    moralityDelta: 0,
    unlockedByOwner: true,
  });

  // Sect chest: stealing initially, exempt via companion (party or roster) or victory flag
  const shaolinChest = findChest('shaolin_temple', 'chest_shaolin');
  assert.deepEqual(evaluateChestMorality(gs, shaolinChest), {
    isStealing: true,
    isLocked: false,
    moralityDelta: -3,
    unlockedByOwner: false,
  });
  assert.equal(recruitCompanion(gs, 'xu_zhu').ok, true);
  assert.deepEqual(evaluateChestMorality(gs, shaolinChest), {
    isStealing: false,
    isLocked: false,
    moralityDelta: 0,
    unlockedByOwner: true,
  });
  assert.equal(dismissCompanion(gs, 'xu_zhu').ok, true);
  assert.deepEqual(evaluateChestMorality(gs, shaolinChest), {
    isStealing: false,
    isLocked: false,
    moralityDelta: 0,
    unlockedByOwner: true,
  });

  const gsFlagOnly = createNewGameState('闯阵侠');
  gsFlagOnly.flags.shaolin_spar_won = true;
  assert.deepEqual(evaluateChestMorality(gsFlagOnly, shaolinChest), {
    isStealing: false,
    isLocked: false,
    moralityDelta: 0,
    unlockedByOwner: true,
  });

  // Inn counter hidden stash: always stealing
  const heluoChest = findChest('heluo_inn', 'chest_heluo');
  assert.deepEqual(evaluateChestMorality(gs, heluoChest), {
    isStealing: true,
    isLocked: false,
    moralityDelta: -2,
    unlockedByOwner: false,
  });
});

test('all battles, skills, manuals, and companions cross-reference cleanly', () => {
  for (const b of Object.values(BATTLES_RECORD)) {
    for (const eid of b.enemies) {
      assert.ok(ENEMIES_RECORD[eid], `Battle ${b.id} unknown enemy ${eid}`);
    }
    for (const d of b.drops || []) {
      assert.ok(ITEMS_RECORD[d.id], `Battle ${b.id} unknown drop ${d.id}`);
    }
    for (const d of b.firstClearDrops || []) {
      assert.ok(ITEMS_RECORD[d.id], `Battle ${b.id} unknown firstClearDrop ${d.id}`);
    }
  }
  for (const item of Object.values(ITEMS_RECORD)) {
    if (item.type === 'manual') {
      assert.ok(SKILLS_RECORD[item.skillId], `Manual ${item.id} unknown skill ${item.skillId}`);
    }
  }
  for (const c of Object.values(COMPANIONS)) {
    for (const sk of c.skills) {
      assert.ok(SKILLS_RECORD[sk.id], `Companion ${c.id} unknown skill ${sk.id}`);
    }
  }
  for (const e of Object.values(ENEMIES)) {
    for (const sk of e.skills) {
      assert.ok(SKILLS_RECORD[sk.id], `Enemy ${e.id} unknown skill ${sk.id}`);
    }
  }
  assert.ok(ENEMIES.ren_woxing.skills.some((s) => s.id === 'xixing_dafa'));
  assert.equal(ENEMIES.ren_woxing.skills.some((s) => s.id === 'beiming_gong'), false);
  assert.ok(ITEMS.xuantie_jian.synergySkillIds?.includes('xuantie_sword'));
});

test('all weapons and armors have valid synergy/reflect specs and obtainable sources', () => {
  const obtainable = new Set<string>();
  const startGs = createNewGameState('核验侠');
  for (const inv of startGs.inventory) obtainable.add(inv.id);
  for (const c of Object.values(COMPANIONS_RECORD)) {
    if (c.equippedWeapon) obtainable.add(c.equippedWeapon);
    if (c.equippedArmor) obtainable.add(c.equippedArmor);
  }
  for (const sc of Object.values(SCENES)) {
    for (const ch of sc.chests || []) {
      for (const it of ch.items || []) obtainable.add(it.id);
    }
  }
  for (const b of Object.values(BATTLES_RECORD)) {
    for (const d of [...(b.drops || []), ...(b.firstClearDrops || [])]) {
      obtainable.add(d.id);
    }
  }
  const visitEvent = (steps: EventStep[] | undefined): void => {
    for (const s of steps || []) {
      if (s.type === 'giveItem') obtainable.add(s.itemId);
      else if (s.type === 'choice') s.options.forEach((o) => visitEvent(o.actions));
      if ('onTrue' in s) visitEvent(s.onTrue);
      if ('onFalse' in s) visitEvent(s.onFalse);
      if ('onSuccess' in s) visitEvent(s.onSuccess);
      if ('onFail' in s) visitEvent(s.onFail);
      if ('onAllowed' in s) visitEvent(s.onAllowed);
      if ('onTooWeak' in s) visitEvent(s.onTooWeak);
      if ('onTooStrong' in s) visitEvent(s.onTooStrong);
    }
  };
  for (const steps of Object.values(EVENTS_RECORD)) visitEvent(steps);

  for (const item of Object.values(ITEMS_RECORD)) {
    if (item.type === 'weapon') {
      assert.ok(obtainable.has(item.id), `Weapon ${item.id} (${item.name}) has no obtainable source`);
      if (item.synergySkillIds) {
        for (const skId of item.synergySkillIds) {
          assert.ok(SKILLS_RECORD[skId], `Weapon ${item.id} references unknown synergy skill ${skId}`);
        }
      }
      if (item.synergyMultiplier !== undefined) {
        assert.ok(item.synergyMultiplier >= 1 && item.synergyMultiplier <= 1.5, `Weapon ${item.id} bad synergyMultiplier`);
      }
    } else if (item.type === 'armor') {
      assert.ok(obtainable.has(item.id), `Armor ${item.id} (${item.name}) has no obtainable source`);
      if (item.reflectRatio !== undefined) {
        assert.ok(item.reflectRatio > 0 && item.reflectRatio <= 0.5, `Armor ${item.id} bad reflectRatio`);
      }
    } else if (item.type === 'manual') {
      assert.ok(obtainable.has(item.id), `Manual ${item.id} (${item.name}) has no obtainable source`);
    }
  }

  const jueqingSwordsChest = SCENES.jueqing_valley.chests.find((c) => c.id === 'chest_jueqing_swords');
  assert.ok(jueqingSwordsChest, 'Missing chest_jueqing_swords in jueqing_valley');
  assert.ok(WALKABLE_LAND.has(SCENES.jueqing_valley.grid[jueqingSwordsChest.y][jueqingSwordsChest.x]));
  assert.ok(jueqingSwordsChest.items.some((i) => i.id === 'manual_yunv_sword'));
  assert.ok(jueqingSwordsChest.items.some((i) => i.id === 'manual_yunv_heart'));
  assert.equal(evaluateChestMorality(startGs, jueqingSwordsChest).isLocked, true);
  startGs.flags.book_10_done = true;
  assert.equal(evaluateChestMorality(startGs, jueqingSwordsChest).isLocked, false);
  assert.equal(evaluateChestMorality(startGs, jueqingSwordsChest).isStealing, false);

  // Static audit: every skill in SKILLS must either map 1:1 to an obtainable manual
  // OR explicitly declare innateOnly + innateScope with an active companion/enemy carrier (zero orphan skill IDs)
  const companionSkills = new Set<string>();
  for (const c of Object.values(COMPANIONS_RECORD)) {
    for (const sk of c.skills || []) companionSkills.add(typeof sk === 'string' ? sk : sk.id);
  }
  const enemySkills = new Set<string>();
  for (const e of Object.values(ENEMIES_RECORD)) {
    for (const sk of e.skills || []) enemySkills.add(typeof sk === 'string' ? sk : sk.id);
  }
  const manualsBySkill = new Map<string, string[]>();
  for (const item of Object.values(ITEMS_RECORD)) {
    if (item.type === 'manual') {
      const list = manualsBySkill.get(item.skillId) || [];
      list.push(item.id);
      manualsBySkill.set(item.skillId, list);
    }
  }
  const validInnateScopes = new Set(['character', 'sect', 'enemy']);
  for (const sk of Object.values(SKILLS_RECORD)) {
    const linkedManuals = manualsBySkill.get(sk.id) || [];
    if (sk.manualId) {
      assert.notEqual(sk.innateOnly, true, `Skill ${sk.id} cannot declare both manualId and innateOnly`);
      assert.equal(sk.innateScope, undefined, `Skill ${sk.id} with manualId should not declare innateScope`);
      const manual = ITEMS_RECORD[sk.manualId];
      assert.ok(manual && manual.type === 'manual', `Skill ${sk.id} manualId ${sk.manualId} is not a valid manual`);
      assert.equal(manual.skillId, sk.id, `Manual ${manual.id} skillId mismatch for ${sk.id}`);
      assert.deepEqual(linkedManuals, [sk.manualId], `Skill ${sk.id} must have a 1:1 manual mapping`);
      assert.ok(obtainable.has(sk.manualId), `Skill ${sk.id} manual ${sk.manualId} has no obtainable source`);
    } else {
      assert.equal(
        sk.innateOnly,
        true,
        `Orphan skill ${sk.id} (${sk.name}) has no manualId and is not declared innateOnly`
      );
      assert.ok(
        sk.innateScope && validInnateScopes.has(sk.innateScope),
        `Innate skill ${sk.id} (${sk.name}) must specify a valid innateScope`
      );
      assert.equal(
        linkedManuals.length,
        0,
        `Innate skill ${sk.id} unexpectedly has manual(s): ${linkedManuals.join(', ')}`
      );
      if (sk.innateScope === 'enemy') {
        assert.ok(enemySkills.has(sk.id), `Enemy innate skill ${sk.id} is not used by any enemy`);
      } else {
        assert.ok(
          companionSkills.has(sk.id),
          `Companion/sect innate skill ${sk.id} is not carried by any companion`
        );
      }
    }
  }

  // Every skill carried by any recruitable companion must have an obtainable manual so it can be trained to Lv.10
  for (const skillId of companionSkills) {
    const sk = SKILLS_RECORD[skillId];
    assert.ok(
      sk?.manualId && obtainable.has(sk.manualId),
      `Companion starting skill ${skillId} (${sk?.name ?? ''}) is missing an obtainable manual`
    );
  }
});

test('all 14 Heavenly Books (book_01..book_14) are obtainable from battles', () => {
  assert.equal(BOOKS.length, 14);
  const droppedBooks = new Set<string>();
  for (const b of Object.values(BATTLES_RECORD)) {
    for (const d of b.drops || []) {
      if (ITEMS_RECORD[d.id]?.type === 'book') {
        droppedBooks.add(d.id);
      }
    }
  }
  for (const book of BOOKS) {
    assert.ok(droppedBooks.has(book.id), `Heavenly Book ${book.id} (${book.name}) is not obtainable!`);
  }
});

test('all 14 books have valid tier, rumor, and rumorSource across early/mid/late tiers', () => {
  const validTiers = new Set<BookTier>(['early', 'mid', 'late']);
  const seenTiers = new Set<BookTier>();
  for (const book of BOOKS) {
    assert.ok(validTiers.has(book.tier), `Book ${book.id} invalid tier ${book.tier}`);
    seenTiers.add(book.tier);
    assert.ok(book.rumor.trim().length > 0, `Book ${book.id} missing rumor`);
    assert.ok(book.rumorSource.trim().length > 0, `Book ${book.id} missing rumorSource`);
    assert.ok(book.intel.trim().length > 0, `Book ${book.id} missing intel`);
  }
  assert.deepEqual(Array.from(seenTiers).sort(), ['early', 'late', 'mid']);
});

test('Beichou paid intel links to Book Journal, blocks duplicates, and migrates legacy saves', () => {
  const gs = createNewGameState('买报侠');
  gs.silver = 50;
  const earlyPrice = getBookIntelPrice('early');

  // Insufficient silver does not deduct or unlock
  const poorRes = purchaseBookIntel(gs, 'early');
  assert.equal(poorRes.ok, false);
  if (!poorRes.ok) {
    assert.equal(poorRes.reason, 'insufficient_silver');
    assert.equal(poorRes.shortfall, earlyPrice - 50);
  }
  assert.equal(gs.silver, 50);
  assert.deepEqual(gs.unlockedIntel, []);

  // Purchase unlocks next early book and syncs to getBookJournalEntries
  gs.silver = earlyPrice * 2;
  const buy1 = purchaseBookIntel(gs, 'early');
  assert.equal(buy1.ok, true);
  assert.ok(buy1.ok && buy1.coord);
  assert.equal(gs.silver, earlyPrice);
  assert.equal(gs.unlockedIntel.length, 1);
  const journal1 = getBookJournalEntries(gs).find((b) => b.id === buy1.book.id);
  assert.ok(journal1 && journal1.intelUnlocked && journal1.locationCoord);

  // Buying remaining early books works; once exhausted returns all_unlocked without charging
  const earlyCount = BOOKS.filter((b) => b.tier === 'early').length;
  gs.silver = earlyPrice * (earlyCount + 2);
  for (let i = 1; i < earlyCount; i++) {
    assert.equal(purchaseBookIntel(gs, 'early').ok, true);
  }
  const silverBeforeExtra = gs.silver;
  const exhausted = purchaseBookIntel(gs, 'early');
  assert.equal(exhausted.ok, false);
  if (!exhausted.ok) assert.equal(exhausted.reason, 'all_unlocked');
  assert.equal(gs.silver, silverBeforeExtra);

  // Legacy save without unlockedIntel defaults safely to []
  const legacyObj = JSON.parse(serializeState(gs)) as Record<string, unknown>;
  delete legacyObj.unlockedIntel;
  const migrated = deserializeState(JSON.stringify(legacyObj));
  assert.deepEqual(migrated.unlockedIntel, []);

  // Beichou rare goods have no purchase limit and stay open until Back is selected
  const shopGs = createNewGameState('采办侠');
  shopGs.silver = 1000;
  let currentDlg: DialogueShowOptions | null = null;
  const shopToasts: string[] = [];
  const shopRunner = new EventRunner({
    showDialogue: (opts) => {
      currentDlg = opts;
    },
    showToast: (text) => {
      shopToasts.push(text);
    },
    startBattle: () => {},
    openEnding: () => {},
    onStateChange: () => {},
  });
  shopRunner.run(EVENTS.beichou_talk, shopGs);
  const advanceToChoice = (): DialogueShowOptions => {
    let guard = 0;
    while (currentDlg && !currentDlg.choices && currentDlg.onAdvance && guard++ < 5) {
      const next = currentDlg.onAdvance;
      currentDlg = null;
      next();
    }
    assert.ok(currentDlg && currentDlg.choices && currentDlg.choices.length > 0);
    return currentDlg;
  };
  const getCurrentDlg = (): DialogueShowOptions | null => currentDlg;
  let menu = advanceToChoice();
  const enterShop = menu.choices!.find((c) => t(c.label).includes('選購北醜稀貨'));
  assert.ok(enterShop);
  currentDlg = null;
  enterShop.onSelect();
  menu = advanceToChoice();
  assert.ok(menu.text.includes('1000'));

  const unitPrice = BALANCE.intel.rareGoods.tianwangPillPrice;
  const buyOnce = menu.choices!.find((c) => t(c.label).includes('天王保命丹'))!;
  currentDlg = null;
  buyOnce.onSelect();
  assert.equal(shopGs.silver, 1000 - unitPrice);
  assert.ok(shopGs.inventory.some((i) => i.id === 'tianwang_pill' && i.qty === 2));
  assert.ok(shopToasts.some((msg) => msg.includes('天王保命丹')));
  // Still inside shop menu with updated silver
  const afterFirst = getCurrentDlg();
  assert.ok(afterFirst && afterFirst.choices && afterFirst.choices.length > 0);
  assert.ok(afterFirst.text.includes(String(1000 - unitPrice)));

  const buyTwice = afterFirst.choices.find((c) => t(c.label).includes('天王保命丹'))!;
  currentDlg = null;
  buyTwice.onSelect();
  assert.equal(shopGs.silver, 1000 - unitPrice * 2);
  assert.ok(shopGs.inventory.some((i) => i.id === 'tianwang_pill' && i.qty === 4));
  const afterSecond = getCurrentDlg();
  assert.ok(afterSecond && afterSecond.choices && afterSecond.choices.length > 0);
  assert.ok(afterSecond.text.includes(String(1000 - unitPrice * 2)));

  const backOpt = afterSecond.choices.find((c) => t(c.label) === '返回')!;
  currentDlg = null;
  backOpt.onSelect();
  assert.equal(getCurrentDlg(), null);
});

test('Beichou shows a single dynamic book intel option, Gaochang clues omit coords, and Yang Guo joins before book_10_done', () => {
  const collectChoices = (steps: EventStep[], state: ReturnType<typeof createNewGameState>): DialogueChoice[] => {
    let dlg: DialogueShowOptions | null = null;
    const runner = new EventRunner({
      showDialogue: (opts) => {
        dlg = opts;
      },
      showToast: () => {},
      startBattle: () => {},
      openEnding: () => {},
      onStateChange: () => {},
    });
    runner.run(steps, state);
    let guard = 0;
    while (dlg && !(dlg as DialogueShowOptions).choices && (dlg as DialogueShowOptions).onAdvance && guard++ < 5) {
      const next = (dlg as DialogueShowOptions).onAdvance!;
      dlg = null;
      next();
    }
    return (dlg as DialogueShowOptions | null)?.choices || [];
  };

  // Single dynamic intel option with no tier wording and no separate Gaochang option
  const intelGs = createNewGameState('打探侠');
  intelGs.silver = 500;
  const freshChoices = collectChoices(EVENTS.beichou_talk, intelGs);
  const intelOptions = freshChoices.filter((c) => c.label.includes('打探天書精準情報'));
  assert.equal(intelOptions.length, 1);
  assert.ok(intelOptions[0].label.includes('80'));
  assert.equal(/前期|中期|後期/.test(intelOptions[0].label), false);
  assert.equal(freshChoices.some((c) => t(c.label).includes('高昌迷宮')), false);

  // Hides intel option completely once all remaining books' intel are unlocked
  intelGs.unlockedIntel = BOOKS.map((b) => b.id);
  const exhaustedChoices = collectChoices(EVENTS.beichou_talk, intelGs);
  assert.equal(exhaustedChoices.filter((c) => c.label.includes('打探天書精準情報')).length, 0);

  // Gaochang whereabouts are folded into book_06 intel and omit numeric coordinates
  assert.ok(t('book.book_06.intel').includes('回族部落') && t('book.book_06.intel').includes('山崖'));
  assert.equal(/\d/.test(t('book.book_06.intel')), false);
  assert.equal(/\d/.test(t('ev.book_09_event.gaochang_clue')), false);

  // Menu -> Books omits free rumors/banner when unpaid, but displays paid Beichou intel
  const booksTabGs = createNewGameState('天書俠');
  const fakeBody = { innerHTML: '' };
  const fakeHost = { body: fakeBody } as unknown as MenuTabHost;
  renderBooksTab(fakeHost, booksTabGs);
  assert.equal(fakeBody.innerHTML.includes('book-rumor-banner'), false);
  assert.equal(fakeBody.innerHTML.includes(t('book.book_01.rumor')), false);
  assert.equal(fakeBody.innerHTML.includes(t('book.book_01.intel')), false);
  assert.ok(fakeBody.innerHTML.includes(t('ui.book_intel_locked')));

  booksTabGs.unlockedIntel.push('book_06');
  renderBooksTab(fakeHost, booksTabGs);
  assert.ok(fakeBody.innerHTML.includes(t('book.book_06.intel')));
  assert.equal(fakeBody.innerHTML.includes(t('book.book_01.rumor')), false);

  // Yang Guo can be cured and recruited BEFORE book_10_done (to go help Gugu)
  const ygGs = createNewGameState('神鵰俠');
  ygGs.collectedBooks = BOOKS.slice(0, BALANCE.recruitment.yangGuoMinBooks).map((b) => b.id);
  addItemToInventory(ygGs, 'duanchang_herb', 1);
  assert.equal(Boolean(ygGs.flags.book_10_done), false);

  let dlg: DialogueShowOptions | null = null;
  const ygRunner = new EventRunner({
    showDialogue: (opts) => {
      dlg = opts;
    },
    showToast: () => {},
    startBattle: () => {},
    openEnding: () => {},
    onStateChange: () => {},
  });
  ygRunner.run(EVENTS.recruit_yang_guo, ygGs);
  let guard = 0;
  while (dlg && guard++ < 8) {
    const cur: DialogueShowOptions = dlg;
    dlg = null;
    if (cur.choices && cur.choices.length > 0) cur.choices[0].onSelect();
    else if (cur.onAdvance) cur.onAdvance();
  }
  assert.equal(ygGs.flags.yang_guo_cured, true);
  assert.equal(ygGs.party.some((m) => m.id === 'yang_guo'), true);
});

test('NPC dynamic migration rules stay valid, collision-free, and sync with rumors and Book Journal', () => {
  // Validate static rule targets and collision freedom
  for (const rule of NPC_MIGRATION_RULES) {
    const homeScene = SCENES[rule.homeSceneId];
    assert.ok(homeScene, `Migration rule ${rule.npcId} missing homeScene ${rule.homeSceneId}`);
    const baseNpc = homeScene.npcs.find((n) => n.id === rule.npcId);
    assert.ok(baseNpc, `Migration rule ${rule.npcId} not found in ${rule.homeSceneId}`);

    for (const st of rule.stages) {
      if (!st.sceneId) continue;
      const targetScene = SCENES[st.sceneId];
      assert.ok(targetScene, `Migration rule ${rule.npcId} missing target scene ${st.sceneId}`);
      assert.ok(
        WALKABLE_LAND.has(targetScene.grid[st.y]?.[st.x]),
        `Migrated NPC ${rule.npcId} target (${st.x},${st.y}) in ${st.sceneId} not walkable`
      );
      assert.equal(
        targetScene.chests.some((c) => c.x === st.x && c.y === st.y),
        false,
        `Migrated NPC ${rule.npcId} overlaps chest in ${st.sceneId}`
      );
      assert.equal(
        targetScene.spawn.x === st.x && targetScene.spawn.y === st.y,
        false,
        `Migrated NPC ${rule.npcId} overlaps spawn in ${st.sceneId}`
      );
      assert.equal(
        targetScene.exit.x === st.x && targetScene.exit.y === st.y,
        false,
        `Migrated NPC ${rule.npcId} overlaps exit in ${st.sceneId}`
      );
      assert.equal(
        targetScene.npcs.some((n) => n.id !== rule.npcId && n.x === st.x && n.y === st.y),
        false,
        `Migrated NPC ${rule.npcId} overlaps another NPC in ${st.sceneId}`
      );
      const evId: string = st.eventId || baseNpc.eventId;
      assert.ok(EVENTS_RECORD[evId], `Migrated NPC ${rule.npcId} missing event ${evId}`);
    }
  }

  // Fresh state: Yang Guo starts at shendiao_cave; Huang Yaoshi hidden until both flags; Duan Yu at yuelai_inn
  const gs = createNewGameState('寻人侠');
  assert.equal(getSceneNpcs('jueqing_valley', gs).some((n) => n.id === 'npc_yang_guo'), false);
  assert.ok(getSceneNpcs('shendiao_cave', gs).some((n) => n.id === 'npc_yang_guo'));
  assert.equal(getSceneNpcs('taohua_island', gs).some((n) => n.id === 'npc_huang_yaoshi'), false);
  assert.ok(getSceneNpcs('taohua_island', gs).some((n) => n.id === 'npc_zhou_botong'));

  // Taohua Island dual-flag order independence: only one flag keeps Huang Yaoshi hidden
  gs.flags.zhou_botong_spar_won = true;
  assert.equal(getSceneNpcs('taohua_island', gs).some((n) => n.id === 'npc_huang_yaoshi'), false);
  gs.flags.book_05_done = true;
  assert.ok(getSceneNpcs('taohua_island', gs).some((n) => n.id === 'npc_huang_yaoshi'));
  assert.equal(getSceneNpcs('taohua_island', gs).some((n) => n.id === 'npc_zhou_botong'), false);

  // After book_04_done, Duan Yu migrates from yuelai_inn -> wuliang_cave
  gs.flags.book_04_done = true;
  assert.equal(getSceneNpcs('yuelai_inn', gs).some((n) => n.id === 'npc_duan_yu'), false);
  assert.ok(getSceneNpcs('wuliang_cave', gs).some((n) => n.id === 'npc_duan_yu'));

  // getNpcCurrentLocation, summary, and Book Journal stay synced
  const duanLoc = getNpcCurrentLocation('npc_duan_yu', gs);
  assert.ok(duanLoc && duanLoc.migrated && !duanLoc.inParty && duanLoc.sceneId === 'wuliang_cave');
  assert.ok(getMigratedWhereaboutsSummary(gs).some((info) => info.npcId === 'npc_duan_yu'));

  // showWhereabouts event displays a single unpaginated sample of up to 4 absent heroes
  const whereaboutsPages: string[] = [];
  const runner = new EventRunner({
    showDialogue: (opts) => {
      whereaboutsPages.push(opts.text);
    },
    showToast: () => {},
    startBattle: () => {},
    openEnding: () => {},
    onStateChange: () => {},
  });
  runner.run([{ type: 'showWhereabouts', speaker: '南贤', profile: 'nanxian' }], gs);
  assert.equal(whereaboutsPages.length, 1);
  const wbLines = whereaboutsPages[0].split('\n').filter(Boolean);
  assert.ok(wbLines.length >= 1 && wbLines.length <= 4);
  const availableEntries = getAllCharacterWhereabouts(gs);
  for (const line of wbLines) {
    assert.ok(
      availableEntries.some((info) => line.includes(t(info.name)) && line.includes(t(info.sceneName))),
      `unexpected whereabouts line: ${line}`
    );
  }

  // Recruiting Yang Guo hides him from shendiao_cave and marks him inParty
  assert.equal(recruitCompanion(gs, 'yang_guo').ok, true);
  assert.equal(getSceneNpcs('shendiao_cave', gs).some((n) => n.id === 'npc_yang_guo'), false);
  assert.equal(getNpcCurrentLocation('npc_yang_guo', gs)?.inParty, true);

  // Hidden Gaochang Maze stays unrevealed until discovered
  const freshMap = createNewGameState('迷宫侠');
  assert.equal(isLocationRevealed(LOCATION_MAP.gaochang_maze, freshMap), false);
  freshMap.flags.gaochang_discovered = true;
  assert.equal(isLocationRevealed(LOCATION_MAP.gaochang_maze, freshMap), true);
});

test('key items duanchang_herb and goat_scroll close loops, new protagonists recruit cleanly, and Five Greats trials work', () => {
  const runFirst = (steps: EventStep[], gs: ReturnType<typeof createNewGameState>) => {
    let currentDlg: DialogueShowOptions | null = null;
    const runner = new EventRunner({
      showDialogue: (opts) => {
        currentDlg = opts;
      },
      showToast: () => {},
      startBattle: () => {},
      openEnding: () => {},
      onStateChange: () => {},
    });
    runner.run(steps, gs);
    let guard = 0;
    while (currentDlg && guard++ < 12) {
      const dlg: DialogueShowOptions = currentDlg;
      currentDlg = null;
      if (dlg.choices && dlg.choices.length > 0) dlg.choices[0].onSelect();
      else if (dlg.onAdvance) dlg.onAdvance();
    }
  };

  // duanchang_herb cure loop on recruit_yang_guo (at Sword Tomb)
  const herbGs = createNewGameState('药师侠');
  herbGs.flags.book_10_done = true;
  addItemToInventory(herbGs, 'duanchang_herb', 1);
  const moralBefore = herbGs.morality;
  runFirst(EVENTS.recruit_yang_guo, herbGs);
  assert.equal(herbGs.flags.yang_guo_cured, true);
  assert.equal(getItemQty(herbGs, 'duanchang_herb'), 0);
  assert.equal(herbGs.morality, moralBefore + 2);
  assert.ok(getItemQty(herbGs, 'tianwang_pill') >= 1);

  // goat_scroll vault loop on book_06_event
  const scrollGs = createNewGameState('探秘侠');
  scrollGs.flags.book_06_done = true;
  addItemToInventory(scrollGs, 'goat_scroll', 1);
  runFirst(EVENTS.book_06_event, scrollGs);
  assert.equal(scrollGs.flags.gaochang_secret_opened, true);
  assert.equal(getItemQty(scrollGs, 'goat_scroll'), 0);
  assert.ok(getItemQty(scrollGs, 'heiyu_ointment') >= 2);

  // Recruit, dismiss, and re-recruit all 3 new protagonists
  const crewGs = createNewGameState('群侠盟主');
  for (const id of ['yuan_chengzhi', 'di_yun', 'shi_potian'] as const) {
    assert.equal(recruitCompanion(crewGs, id).ok, true, `Failed to recruit ${id}`);
    assert.equal(crewGs.party.some((m) => m.id === id), true);
    assert.equal(dismissCompanion(crewGs, id).ok, true, `Failed to dismiss ${id}`);
    assert.equal(recruitCompanion(crewGs, id).ok, true, `Failed to re-recruit ${id}`);
  }

  // Hong Qigong migrates from heluo_inn to yuelai_inn after trial win
  const trialGs = createNewGameState('试招侠');
  assert.ok(getSceneNpcs('heluo_inn', trialGs).some((n) => n.id === 'npc_hong_qigong'));
  trialGs.flags.hong_qigong_trial_won = true;
  assert.equal(getSceneNpcs('heluo_inn', trialGs).some((n) => n.id === 'npc_hong_qigong'), false);
  assert.ok(getSceneNpcs('yuelai_inn', trialGs).some((n) => n.id === 'npc_hong_qigong'));
});

test('defeated bosses leave scenes, legacy cleared saves receive backfilled gear/treasures, and Yang Guo cures in party', () => {
  // 1. Defeated villain bosses exit their home scenes and stay out of active whereabouts summary
  const bossRules = [
    ['chuangwang_cave', 'npc_tian_guinong', 'book_02_done'],
    ['tangshi_cave', 'npc_xuedao', 'book_03_done'],
    ['shenlong_island', 'npc_hong_antong', 'book_07_done'],
    ['heimu_cliff', 'npc_dongfang', 'book_08_done'],
    ['bright_peak', 'npc_cheng_kun', 'book_12_done'],
  ] as const;
  const gsAfter = createNewGameState('清场侠');
  for (const [sceneId, npcId, flag] of bossRules) {
    assert.ok(getSceneNpcs(sceneId, gsAfter).some((n) => n.id === npcId), `${npcId} should appear before defeat`);
    gsAfter.flags[flag] = true;
    assert.equal(getSceneNpcs(sceneId, gsAfter).some((n) => n.id === npcId), false, `${npcId} should vanish after ${flag}`);
  }
  const summaryIds = new Set(getMigratedWhereaboutsSummary(gsAfter).map((i) => i.npcId));
  for (const [, npcId] of bossRules) {
    assert.equal(summaryIds.has(npcId), false, `defeated ${npcId} must not appear in whereabouts summary`);
  }

  // 2. Legacy v1 cleared save backfill: signature gear, lingshe_island discovery, and 5 new unopened chests
  const legacy = createNewGameState('老侠客');
  legacy.version = 1;
  legacy.endingReached = true;
  legacy.party[0].level = 30;
  legacy.collectedBooks = BOOKS.map((b) => b.id);
  legacy.flags = { nanxian_met: true, book_01_done: true, book_03_done: true, book_08_done: true, book_10_done: true };
  legacy.discoveredLocations = ['xiaoxiami_home', 'nanxian_house', 'heluo_inn', 'taohua_island'];
  legacy.openedChests = ['chest_yanziwu', 'chest_leigu', 'chest_tangshi', 'chest_miao', 'chest_heimu'];
  const hr = createCharacterInstance(COMPANIONS.huang_rong);
  hr.equippedWeapon = null;
  hr.equippedArmor = null;
  const yg = createCharacterInstance(COMPANIONS.yang_guo);
  yg.equippedWeapon = null;
  const hf = createCharacterInstance(COMPANIONS.hu_fei);
  hf.equippedWeapon = null;
  legacy.party.push(hr, yg, hf);

  const migrated = deserializeState(serializeState(legacy));
  const rawLegacyJson = JSON.stringify({ ...legacy, version: 1 });
  const migratedFromV1 = deserializeState(rawLegacyJson);
  for (const s of [migrated, migratedFromV1]) {
    assert.equal(s.party.find((m) => m.id === 'huang_rong')?.equippedWeapon, 'dagou_stick');
    assert.equal(s.party.find((m) => m.id === 'huang_rong')?.equippedArmor, 'ruanwei_armor');
    assert.equal(s.party.find((m) => m.id === 'yang_guo')?.equippedWeapon, 'xuantie_jian');
    assert.equal(s.party.find((m) => m.id === 'hu_fei')?.equippedWeapon, 'lengyue_dao');
    assert.ok(s.discoveredLocations.includes('lingshe_island'));
  }

  const newChestTargets: [string, string, string[]][] = [
    ['shendiao_cave', 'chest_shendiao', ['manual_xuantie_sword']],
    ['xueshan_sect', 'chest_xueshan', ['manual_blood_blade']],
    ['wuliang_cave', 'chest_wuliang', ['manual_tianshan_liuyang', 'ezui_jian']],
    ['motian_cliff', 'chest_motian', ['manual_shenzhao', 'manual_miaojia_sword']],
    ['lingshe_island', 'chest_lingshe', ['tianwang_pill', 'heiyu_ointment']],
  ];
  for (const [sceneId, chestId, expectedItems] of newChestTargets) {
    const sc = SCENES[sceneId];
    const ch = sc.chests.find((c) => c.id === chestId);
    assert.ok(ch, `missing chest ${chestId} in ${sceneId}`);
    assert.equal(migrated.openedChests.includes(chestId), false, `${chestId} must be unopened in legacy save`);
    assert.ok(WALKABLE_LAND.has(sc.grid[ch.y][ch.x]), `${chestId} tile (${ch.x},${ch.y}) not walkable`);
    assert.equal(sc.npcs.some((n) => n.x === ch.x && n.y === ch.y), false, `${chestId} overlaps NPC`);
    for (const itemId of expectedItems) {
      assert.ok(ch.items.some((i) => i.id === itemId), `${chestId} missing ${itemId}`);
    }
  }

  // Merged Heimuya chest holds both manuals and 610 silver at (2, 3), and legacy saves backfill both manuals
  const heimuScene = SCENES.heimu_cliff;
  assert.equal(heimuScene.chests.length, 1);
  const heimuChest = heimuScene.chests[0];
  assert.equal(heimuChest.id, 'chest_heimu');
  assert.equal(heimuChest.x, 2);
  assert.equal(heimuChest.y, 3);
  assert.equal(heimuChest.silver, 610);
  assert.ok(WALKABLE_LAND.has(heimuScene.grid[heimuChest.y][heimuChest.x]), 'chest_heimu tile not walkable');
  assert.equal(heimuScene.npcs.some((n) => n.x === heimuChest.x && n.y === heimuChest.y), false, 'chest_heimu overlaps NPC');
  assert.ok(heimuChest.items.some((i) => i.id === 'manual_sunflower'));
  assert.ok(heimuChest.items.some((i) => i.id === 'manual_xixing'));
  assert.ok(migrated.inventory.some((i) => i.id === 'manual_sunflower'));
  assert.ok(migrated.inventory.some((i) => i.id === 'manual_xixing'));

  // 3. Yang Guo already in party can still be cured at Condor Sword Tomb stele
  const cureGs = createNewGameState('解毒侠');
  cureGs.party.push(createCharacterInstance(COMPANIONS.yang_guo));
  addItemToInventory(cureGs, 'duanchang_herb', 1);
  const moralBefore = cureGs.morality;
  let currentDlg: DialogueShowOptions | null = null;
  const runner = new EventRunner({
    showDialogue: (opts) => {
      currentDlg = opts;
    },
    showToast: () => {},
    startBattle: () => {},
    openEnding: () => {},
    onStateChange: () => {},
  });
  runner.run(EVENTS.recruit_yang_guo, cureGs);
  let guard = 0;
  while (currentDlg && guard++ < 8) {
    const dlg: DialogueShowOptions = currentDlg;
    currentDlg = null;
    if (dlg.choices && dlg.choices.length > 0) dlg.choices[0].onSelect();
    else if (dlg.onAdvance) dlg.onAdvance();
  }
  assert.equal(Boolean(cureGs.flags.yang_guo_cured), false);
  assert.equal(getItemQty(cureGs, 'duanchang_herb'), 1);
  assert.equal(cureGs.morality, moralBefore);
});

test('Jiumozhi does not overlap between Yanziwu and Xueshan Sect, and Taohua duo trial unlocks mid-late game', () => {
  const runChoices = (steps: EventStep[], gs: ReturnType<typeof createNewGameState>) => {
    const battles: string[] = [];
    const labels: string[] = [];
    let currentDlg: DialogueShowOptions | null = null;
    const runner = new EventRunner({
      showDialogue: (opts) => {
        currentDlg = opts;
      },
      showToast: () => {},
      startBattle: (bid) => battles.push(bid),
      openEnding: () => {},
      onStateChange: () => {},
    });
    runner.run(steps, gs);
    let guard = 0;
    while (currentDlg && guard++ < 8) {
      const dlg: DialogueShowOptions = currentDlg;
      currentDlg = null;
      if (dlg.choices && dlg.choices.length > 0) {
        for (const c of dlg.choices) labels.push(t(c.label));
        const preferred = dlg.choices.find((c) => t(c.label).includes('聯手')) || dlg.choices[0];
        preferred.onSelect();
      } else if (dlg.onAdvance) {
        dlg.onAdvance();
      }
    }
    return { battles, labels };
  };

  // Before book_04_done: Great Wheel Monastery still offers repeatable guardian-monk sparring
  const beforeGs = createNewGameState('雪山侠');
  const beforeRes = runChoices(EVENTS.xueshan_sect_event, beforeGs);
  assert.deepEqual(beforeRes.battles, ['xueshan_monk_spar']);
  assert.equal(BATTLES.xueshan_monk_spar.isSparring, true);
  assert.equal(beforeRes.labels.some((l) => l.includes('明王') || l.includes('鳩摩智')), false);

  // Even a late-game party cannot spar Jiumozhi until he returns from Yanziwu
  const earlyLateGs = createNewGameState('雪山侠');
  earlyLateGs.party[0].level = 22;
  earlyLateGs.collectedBooks = BOOKS.slice(0, 12).map((b) => b.id);
  const earlyLateRes = runChoices(EVENTS.xueshan_sect_event, earlyLateGs);
  assert.deepEqual(earlyLateRes.battles, ['xueshan_monk_spar']);
  assert.equal(earlyLateRes.labels.some((l) => l.includes('明王') || l.includes('鳩摩智')), false);

  // A stale xueshan_spar_won flag still cannot unlock Jiumozhi before Yanziwu is settled
  const staleWinGs = createNewGameState('雪山侠');
  staleWinGs.flags.xueshan_spar_won = true;
  staleWinGs.party[0].level = 22;
  staleWinGs.collectedBooks = BOOKS.slice(0, 12).map((b) => b.id);
  const staleWinRes = runChoices(EVENTS.xueshan_sect_event, staleWinGs);
  assert.deepEqual(staleWinRes.battles, ['xueshan_monk_spar']);
  assert.equal(staleWinRes.labels.some((l) => l.includes('明王') || l.includes('鳩摩智')), false);

  // After book_04_done: Jiumozhi has returned; always offer the same xueshan_spar (Jiumozhi + 2 Guardian Lamas)
  const afterGs = createNewGameState('雪山侠');
  afterGs.flags.book_04_done = true;
  const afterRes = runChoices(EVENTS.xueshan_sect_event, afterGs);
  assert.deepEqual(afterRes.battles, ['xueshan_spar']);
  assert.equal(BATTLES.xueshan_spar.isSparring, true);
  assert.deepEqual(BATTLES.xueshan_spar.enemies, ['jiumozhi', 'dalun_lama', 'dalun_lama']);
  assert.equal(afterRes.labels.some((l) => l.includes('護法番僧')), false);

  // After winning once: repeat sparring is still xueshan_spar (Jiumozhi + 2 Guardian Lamas)
  const wonGs = createNewGameState('雪山侠');
  wonGs.flags.book_04_done = true;
  wonGs.flags.xueshan_spar_won = true;
  const wonRes = runChoices(EVENTS.xueshan_sect_event, wonGs);
  assert.deepEqual(wonRes.battles, ['xueshan_spar']);
  assert.equal(wonRes.labels.some((l) => l.includes('護法番僧')), false);
  assert.ok(wonRes.labels.some((l) => l.includes('明王')));

  // Late game after beating Jiumozhi: still xueshan_spar (Jiumozhi + 2 Guardian Lamas)
  const lateXueshanGs = createNewGameState('雪山侠');
  lateXueshanGs.flags.book_04_done = true;
  lateXueshanGs.flags.xueshan_spar_won = true;
  lateXueshanGs.party[0].level = 22;
  lateXueshanGs.collectedBooks = BOOKS.slice(0, 12).map((b) => b.id);
  const lateXueshanRes = runChoices(EVENTS.xueshan_sect_event, lateXueshanGs);
  assert.deepEqual(lateXueshanRes.battles, ['xueshan_spar']);
  assert.equal(BATTLES.xueshan_spar.isSparring, true);
  assert.deepEqual(BATTLES.xueshan_spar.enemies, ['jiumozhi', 'dalun_lama', 'dalun_lama']);
  assert.ok(lateXueshanRes.labels.some((l) => l.includes('明王')));

  // After book_10_done as well: Jinlun Fawang joins for the duo trial (no lamas)
  const duoXueshanGs = createNewGameState('雪山侠');
  duoXueshanGs.flags.book_04_done = true;
  duoXueshanGs.flags.book_10_done = true;
  const duoXueshanRes = runChoices(EVENTS.xueshan_sect_event, duoXueshanGs);
  assert.deepEqual(duoXueshanRes.battles, ['xueshan_duo_trial']);
  assert.equal(duoXueshanRes.labels.some((l) => l.includes('請大輪明王賜教')), false);
  assert.ok(duoXueshanRes.labels.some((l) => l.includes('金輪法王')));
  assert.equal(BATTLES.xueshan_duo_trial.isSparring, true);
  assert.deepEqual(BATTLES.xueshan_duo_trial.enemies, ['jiumozhi', 'jinlun_fawang']);
  assert.equal(NPC_PROFILES.xueshan_guide.title, 'loc.xueshan_sect.name');
  assert.equal(
    SCENES.xueshan_sect.npcs.some((n) => n.id === 'npc_xueshan_guide' && n.profile === 'xueshan_guide'),
    true,
    'Dalun host monk should show the Great Wheel Monastery title'
  );
  assert.equal(/護法番僧/.test(ZH_HANT['ev.xueshan_sect_event.done']), false);
  assert.equal(/大輪明王/.test(ZH_HANT['ev.xueshan_sect_event.done']), true);
  assert.equal(/武當山/.test(ZH_HANT['ev.book_12_event.need_chain']), true);
  assert.equal(/武當山/.test(ZH_HANT['ev.recruit_zhang_wuji.line_8']), true);
  assert.equal(/光明頂局勢/.test(ZH_HANT['ev.recruit_zhang_wuji.line_8']), false);
  assert.equal(/有恩於明教/.test(ZH_HANT['ev.recruit_zhang_wuji.line_10']), false);
  assert.equal(ZH_HANT['ev.book_04_event.line_2'], '罷了……天意如此。');

  // Taohua Island solo trials remain available (once matched); too weak politely declines; duo trial unlocks mid-late game
  const weakTaohua = createNewGameState('初入侠');
  const weakRes = runChoices(EVENTS.huang_yaoshi_trial, weakTaohua);
  assert.deepEqual(weakRes.battles, []);

  const earlyTaohua = createNewGameState('桃花侠');
  earlyTaohua.flags.book_05_done = true;
  earlyTaohua.party[0].level = 11;
  const earlyRes = runChoices(EVENTS.huang_yaoshi_trial, earlyTaohua);
  assert.deepEqual(earlyRes.battles, ['huang_yaoshi_trial']);

  const lateTaohua = createNewGameState('绝顶侠');
  lateTaohua.flags.book_05_done = true;
  lateTaohua.flags.huang_yaoshi_trial_won = true;
  lateTaohua.collectedBooks = BOOKS.slice(0, 6).map((b) => b.id);
  const lateRes = runChoices(EVENTS.huang_yaoshi_trial, lateTaohua);
  assert.deepEqual(lateRes.battles, ['taohua_duo_trial']);
  assert.ok(lateRes.labels.some((l) => l.includes('東邪') && l.includes('賜教')));
  assert.ok(lateRes.labels.some((l) => l.includes('聯手')));
  assert.equal(lateRes.labels.some((l) => l.includes('喚出周伯通')), false);
  assert.deepEqual(BATTLES.taohua_duo_trial.enemies, ['huang_yaoshi', 'zhou_botong']);
});

test('sparring tier gates politely decline mismatched levels and allow bond companion bypasses', () => {
  const fresh = createNewGameState('新丁侠');
  assert.deepEqual(BATTLES.shaolin_spar.enemies, ['shaolin_monk', 'shaolin_monk']);
  assert.equal(evaluateSparringGate(fresh, 'sparring_heluo'), 'allowed');
  assert.equal(evaluateSparringGate(fresh, 'shaolin_spar'), 'allowed');
  assert.equal(evaluateSparringGate(fresh, 'hong_qigong_trial'), 'too_weak');
  assert.equal(evaluateSparringGate(fresh, 'feng_qingyang_spar'), 'too_weak');
  assert.equal(evaluateSparringGate(fresh, 'huang_yaoshi_trial'), 'too_weak');
  assert.equal(evaluateSparringGate(fresh, 'wudang_spar'), 'too_weak');
  assert.equal(evaluateSparringGate(fresh, 'saodi_spar'), 'too_weak');

  // Mixed visibility: reclusive masters hide until ready, novice sparrer retires later,
  // while inn/sect hosts & island master stay visible and politely decline.
  assert.equal(getSceneNpcs('heluo_inn', fresh).some((n) => n.id === 'npc_heluo_sparrer'), true);
  assert.equal(getSceneNpcs('heluo_inn', fresh).some((n) => n.id === 'npc_hong_qigong'), true);
  assert.equal(getSceneNpcs('taohua_island', fresh).some((n) => n.id === 'npc_huang_yaoshi'), false);
  assert.equal(getSceneNpcs('wudang_mountain', fresh).some((n) => n.id === 'npc_zhang_sanfeng'), true);
  assert.equal(getSceneNpcs('shaolin_temple', fresh).some((n) => n.id === 'npc_saodi_monk'), false);
  assert.equal(getSceneNpcs('siguo_cliff', fresh).some((n) => n.id === 'npc_feng_qingyang'), false);

  // Shaolin Luohan Array stays open until avg level >= 20 AND >= 9 books after first win,
  // and Sweeper Monk seamlessly replaces it once both conditions are met
  const midShaolin = createNewGameState('少林侠');
  midShaolin.flags.shaolin_spar_won = true;
  midShaolin.party[0].level = 19;
  midShaolin.collectedBooks = BOOKS.slice(0, 9).map((b) => b.id);
  assert.equal(evaluateSparringGate(midShaolin, 'shaolin_spar'), 'allowed');
  assert.equal(evaluateSparringGate(midShaolin, 'saodi_spar'), 'too_weak');
  assert.equal(getSceneNpcs('shaolin_temple', midShaolin).some((n) => n.id === 'npc_saodi_monk'), false);
  midShaolin.party[0].level = 20;
  midShaolin.collectedBooks = BOOKS.slice(0, 8).map((b) => b.id);
  assert.equal(evaluateSparringGate(midShaolin, 'shaolin_spar'), 'allowed');
  assert.equal(evaluateSparringGate(midShaolin, 'saodi_spar'), 'too_weak');
  assert.equal(getSceneNpcs('shaolin_temple', midShaolin).some((n) => n.id === 'npc_saodi_monk'), false);
  midShaolin.collectedBooks = BOOKS.slice(0, 9).map((b) => b.id);
  assert.equal(evaluateSparringGate(midShaolin, 'shaolin_spar'), 'too_strong');
  assert.equal(evaluateSparringGate(midShaolin, 'saodi_spar'), 'allowed');
  assert.equal(getSceneNpcs('shaolin_temple', midShaolin).some((n) => n.id === 'npc_saodi_monk'), true);

  // Bond companions unlock grandmaster spars early & reveal reclusive masters (Xuzhu no longer unlocks Sweeper Monk early)
  const bondGs = createNewGameState('羁绊侠');
  bondGs.flags.book_05_done = true;
  bondGs.party.push(
    createCharacterInstance(COMPANIONS.guo_jing),
    createCharacterInstance(COMPANIONS.linghu_chong),
    createCharacterInstance(COMPANIONS.xu_zhu)
  );
  assert.equal(evaluateSparringGate(bondGs, 'hong_qigong_trial'), 'allowed');
  assert.equal(evaluateSparringGate(bondGs, 'feng_qingyang_spar'), 'allowed');
  assert.equal(evaluateSparringGate(bondGs, 'huang_yaoshi_trial'), 'allowed');
  assert.equal(evaluateSparringGate(bondGs, 'saodi_spar'), 'too_weak');
  assert.equal(getSceneNpcs('shaolin_temple', bondGs).some((n) => n.id === 'npc_saodi_monk'), false);
  assert.equal(getSceneNpcs('siguo_cliff', bondGs).some((n) => n.id === 'npc_feng_qingyang'), true);

  // High-level cleared save: low-tier spars return too_strong & novice sparrer retires, all grandmasters visible & allowed
  const masterGs = createNewGameState('绝顶宗师');
  masterGs.party[0].level = 30;
  masterGs.collectedBooks = BOOKS.map((b) => b.id);
  masterGs.flags = { shaolin_spar_won: true, book_05_done: true };
  assert.equal(evaluateSparringGate(masterGs, 'sparring_heluo'), 'too_strong');
  assert.equal(evaluateSparringGate(masterGs, 'shaolin_spar'), 'too_strong');
  assert.equal(getSceneNpcs('heluo_inn', masterGs).some((n) => n.id === 'npc_heluo_sparrer'), false);
  assert.equal(getSceneNpcs('shaolin_temple', masterGs).some((n) => n.id === 'npc_saodi_monk'), true);
  assert.equal(getSceneNpcs('siguo_cliff', masterGs).some((n) => n.id === 'npc_feng_qingyang'), true);
  assert.equal(evaluateSparringGate(masterGs, 'hong_qigong_trial'), 'allowed');
  assert.equal(evaluateSparringGate(masterGs, 'feng_qingyang_spar'), 'allowed');
  assert.equal(evaluateSparringGate(masterGs, 'huang_yaoshi_trial'), 'allowed');
  assert.equal(evaluateSparringGate(masterGs, 'wudang_spar'), 'allowed');
  assert.equal(evaluateSparringGate(masterGs, 'saodi_spar'), 'allowed');

  // Shaolin donation is removed when Arhat Formation is gated as too_strong
  masterGs.silver = 200;
  const moralBefore = masterGs.morality;
  let currentDlg: DialogueShowOptions | null = null;
  const runner = new EventRunner({
    showDialogue: (opts) => {
      currentDlg = opts;
    },
    showToast: () => {},
    startBattle: () => {
      assert.fail('too_strong shaolin_spar must not offer Arhat battle');
    },
    openEnding: () => {},
    onStateChange: () => {},
  });
  runner.run(EVENTS.shaolin_event, masterGs);
  let guard = 0;
  while (currentDlg && guard++ < 8) {
    const dlg: DialogueShowOptions = currentDlg;
    currentDlg = null;
    if (dlg.choices && dlg.choices.length > 0) dlg.choices[0].onSelect();
    else if (dlg.onAdvance) dlg.onAdvance();
  }
  assert.equal(masterGs.morality, moralBefore);
  assert.equal(masterGs.silver, 200);
});

test('morality routes branch Huashan Summit endgame and book rumors follow tier order', () => {
  assert.equal(getMoralityRoute(75), 'righteous');
  assert.equal(getMoralityRoute(50), 'neutral');
  assert.equal(getMoralityRoute(25), 'evil');

  const runSummit = (morality: number, withInvite = true): string[] => {
    const gs = createNewGameState('终局侠');
    gs.morality = morality;
    gs.collectedBooks = BOOKS.map((b) => b.id);
    if (withInvite) addItemToInventory(gs, 'hero_invite', 1);
    const battles: string[] = [];
    let currentDlg: DialogueShowOptions | null = null;
    const runner = new EventRunner({
      showDialogue: (opts) => {
        currentDlg = opts;
      },
      showToast: () => {},
      startBattle: (id) => battles.push(id),
      openEnding: () => {},
      onStateChange: () => {},
    });
    runner.run(EVENTS.sacred_hall_event, gs);
    let guard = 0;
    while (currentDlg && guard++ < 8) {
      const dlg: DialogueShowOptions = currentDlg;
      currentDlg = null;
      if (dlg.choices && dlg.choices.length > 0) dlg.choices[0].onSelect();
      else if (dlg.onAdvance) dlg.onAdvance();
    }
    return battles;
  };

  assert.deepEqual(runSummit(75, false), []);
  assert.deepEqual(runSummit(75), ['huashan_summit_righteous']);
  assert.deepEqual(runSummit(50), ['huashan_summit_battle']);
  assert.deepEqual(runSummit(25), ['huashan_summit_evil']);

  // Verify stele announcement text matches exact spawned bosses (with Qiao Feng in party)
  const checkAnnouncement = (morality: number, withQiaoFeng: boolean): void => {
    const gs = createNewGameState('核验侠');
    gs.morality = morality;
    gs.collectedBooks = BOOKS.map((b) => b.id);
    addItemToInventory(gs, 'hero_invite', 1);
    if (withQiaoFeng) {
      gs.party.push(createCharacterInstance({ id: 'qiao_feng', name: '乔峰' }));
    }
    let steleText = '';
    let battleId = '';
    let currentDlg: DialogueShowOptions | null = null;
    const runner = new EventRunner({
      showDialogue: (opts) => {
        currentDlg = opts;
        if (!opts.choices) {
          steleText = opts.text;
        }
      },
      showToast: () => {},
      startBattle: (id) => {
        battleId = id;
      },
      openEnding: () => {},
      onStateChange: () => {},
    });
    runner.run(EVENTS.sacred_hall_event, gs);
    let guard = 0;
    while (currentDlg && guard++ < 8) {
      const dlg: DialogueShowOptions = currentDlg;
      currentDlg = null;
      if (dlg.choices && dlg.choices.length > 0) dlg.choices[0].onSelect();
      else if (dlg.onAdvance) dlg.onAdvance();
    }
    const battleState = createBattleState(gs, BATTLES_RECORD[battleId]);
    const spawnedEnemies = battleState.units.filter((u) => u.team === 'enemy');
    assert.equal(spawnedEnemies.length, 3);
    for (const enemy of spawnedEnemies) {
      assert.ok(
        steleText.includes(t(enemy.name)),
        `Stele text "${steleText}" missing spawned boss "${t(enemy.name)}"`
      );
    }
    if (withQiaoFeng) {
      assert.equal(spawnedEnemies.some((e) => e.id === 'qiao_feng'), false);
    }
  };
  checkAnnouncement(75, false);
  checkAnnouncement(50, false);
  checkAnnouncement(25, false);
  checkAnnouncement(50, true);
  checkAnnouncement(25, true);

  // Rumor ordering prioritizes early -> mid -> late, and showRumor runs cleanly
  const gs = createNewGameState('打听侠');
  const first = getNextBookRumor(gs);
  assert.ok(first && first.book.tier === 'early');
  gs.collectedBooks = BOOKS.filter((b) => b.tier === 'early').map((b) => b.id);
  const second = getNextBookRumor(gs);
  assert.ok(second && second.book.tier === 'mid');

  let shownText = '';
  const rumorRunner = new EventRunner({
    showDialogue: (opts) => {
      shownText = opts.text;
    },
    showToast: () => {},
    startBattle: () => {},
    openEnding: () => {},
    onStateChange: () => {},
  });
  rumorRunner.run([{ type: 'showRumor', speaker: '店小二', profile: 'innkeeper' }], gs);
  assert.ok(shownText.includes(t(second.text)));
  assert.ok(shownText.includes(t(second.book.rumorSource)));
  assert.equal(shownText.includes(t(second.book.name)), false);

  gs.collectedBooks = BOOKS.map((b) => b.id);
  assert.equal(getNextBookRumor(gs), null);
});

test('repeatable Shaolin and Heluo inn donations are removed', () => {
  const gs = createNewGameState('行善侠');
  gs.morality = 45;
  gs.silver = 200;

  const runChoiceByLabel = (steps: EventStep[], labelMatch: string) => {
    let found = false;
    let currentDlg: DialogueShowOptions | null = null;
    const runner = new EventRunner({
      showDialogue: (opts) => {
        currentDlg = opts;
      },
      showToast: () => {},
      startBattle: () => {},
      openEnding: () => {},
      onStateChange: () => {},
    });
    runner.run(steps, gs);
    let guard = 0;
    while (currentDlg && guard++ < 8) {
      const dlg: DialogueShowOptions = currentDlg;
      currentDlg = null;
      if (dlg.choices && dlg.choices.length > 0) {
        const hit = dlg.choices.find((c) => t(c.label).includes(labelMatch));
        if (hit) found = true;
        const picked = hit || dlg.choices[dlg.choices.length - 1];
        picked.onSelect();
      } else if (dlg.onAdvance) {
        dlg.onAdvance();
      }
    }
    return found;
  };

  assert.equal(runChoiceByLabel(EVENTS.inn_rest_heluo, '周濟'), false);
  assert.equal(gs.morality, 45);
  assert.equal(gs.silver, 200);

  assert.equal(runChoiceByLabel(EVENTS.shaolin_event, '添香油'), false);
  assert.equal(gs.morality, 45);
  assert.equal(gs.silver, 200);
});

test('overworld connectivity, docks, 2x2 footprints, and exit tiles are all valid', () => {
  const home = LOCATION_MAP.xiaoxiami_home;
  const bfs = (allowWater: boolean): Set<string> => {
    const visited = new Set<string>([`${home.x},${home.y}`]);
    const queue: { x: number; y: number }[] = [{ x: home.x, y: home.y }];
    while (queue.length > 0) {
      const p = queue.shift()!;
      for (const [dx, dy] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ]) {
        const nx = p.x + dx;
        const ny = p.y + dy;
        if (nx < 0 || ny < 0 || nx >= OVERWORLD_SIZE || ny >= OVERWORLD_SIZE) continue;
        const key = `${nx},${ny}`;
        if (visited.has(key)) continue;
        const t = OVERWORLD_GRID[ny][nx];
        if (WALKABLE_LAND.has(t) || (allowWater && WALKABLE_WATER.has(t))) {
          visited.add(key);
          queue.push({ x: nx, y: ny });
        }
      }
    }
    return visited;
  };

  const landReach = bfs(false);
  const boatReach = bfs(true);
  const docks: { x: number; y: number }[] = [];
  for (let y = 0; y < OVERWORLD_SIZE; y++) {
    for (let x = 0; x < OVERWORLD_SIZE; x++) {
      if (OVERWORLD_GRID[y][x] === TILES.DOCK) docks.push({ x, y });
    }
  }
  const mainlandDocks = docks.filter((d) => landReach.has(`${d.x},${d.y}`));
  assert.equal(mainlandDocks.length, 4, 'expected 4 land-reachable mainland docks (3 East Sea + 1 Taihu Lake)');
  assert.equal(docks.length, 10, 'expected 10 total docks (4 mainland + 6 East Sea islands)');

  for (const d of docks) {
    assert.ok(boatReach.has(`${d.x},${d.y}`), `dock (${d.x},${d.y}) unreachable by boat`);
    const adjWater = [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ].some(([dx, dy]) => WALKABLE_WATER.has(OVERWORLD_GRID[d.y + dy]?.[d.x + dx]));
    assert.ok(adjWater, `dock (${d.x},${d.y}) is not adjacent to walkable water`);
  }

  const ownedTiles = new Map<string, string>();
  for (const loc of LOCATIONS) {
    if (loc.requiresBoat) {
      assert.ok(boatReach.has(`${loc.x},${loc.y}`), `island ${loc.id} unreachable with boat`);
    } else {
      assert.ok(landReach.has(`${loc.x},${loc.y}`), `mainland ${loc.id} unreachable on foot`);
    }

    for (const dx of [0, -1]) {
      for (const dy of [0, -1]) {
        const fx = loc.x + dx;
        const fy = loc.y + dy;
        const key = `${fx},${fy}`;
        assert.ok(WALKABLE_LAND.has(OVERWORLD_GRID[fy][fx]), `${loc.id} footprint (${key}) not walkable land`);
        assert.notEqual(
          OVERWORLD_GRID[fy][fx],
          TILES.ROAD,
          `${loc.id} footprint (${key}) must not contain TILES.ROAD`
        );
        assert.equal(ownedTiles.has(key), false, `footprint tile (${key}) overlaps ${ownedTiles.get(key)} and ${loc.id}`);
        ownedTiles.set(key, loc.id);
      }
    }

    const exitCandidates = [
      { x: loc.x, y: loc.y + 1 },
      { x: loc.x + 1, y: loc.y },
      { x: loc.x + 1, y: loc.y + 1 },
      { x: loc.x - 1, y: loc.y + 1 },
      { x: loc.x + 1, y: loc.y - 1 },
      { x: loc.x - 2, y: loc.y },
      { x: loc.x, y: loc.y - 2 },
    ];
    const validExit = exitCandidates.find((c) => {
      if (c.x < 0 || c.y < 0 || c.x >= OVERWORLD_SIZE || c.y >= OVERWORLD_SIZE) return false;
      if (!WALKABLE_LAND.has(OVERWORLD_GRID[c.y][c.x])) return false;
      const owner = getLocationInFootprint(c.x, c.y);
      return !owner || owner.id === loc.id;
    });
    assert.ok(validExit, `${loc.id} has no valid walkable non-overlapping exit tile`);
  }

  // Prevent adjacent parallel road "ladder" artifacts (2x2 blocks of road/bridge/dock; excludes landmark sitting in an L-bend corner)
  const isRoadLike = (tile: number): boolean =>
    tile === TILES.ROAD || tile === TILES.BRIDGE || tile === TILES.DOCK || tile === TILES.LANDMARK;
  const isRoadSurface = (tile: number): boolean =>
    tile === TILES.ROAD || tile === TILES.BRIDGE || tile === TILES.DOCK;
  for (let y = 0; y < OVERWORLD_SIZE - 1; y++) {
    for (let x = 0; x < OVERWORLD_SIZE - 1; x++) {
      assert.equal(
        isRoadSurface(OVERWORLD_GRID[y][x]) &&
          isRoadSurface(OVERWORLD_GRID[y][x + 1]) &&
          isRoadSurface(OVERWORLD_GRID[y + 1][x]) &&
          isRoadSurface(OVERWORLD_GRID[y + 1][x + 1]),
        false,
        `2x2 road-like block (parallel road ladder) at (${x},${y})`
      );
    }
  }

  // Prevent L-shaped bent bridge corners and overly long contiguous bridge runs (>= 3 tiles)
  for (let y = 1; y < OVERWORLD_SIZE - 1; y++) {
    for (let x = 1; x < OVERWORLD_SIZE - 1; x++) {
      if (OVERWORLD_GRID[y][x] !== TILES.BRIDGE) continue;
      const hasH = OVERWORLD_GRID[y][x - 1] === TILES.BRIDGE || OVERWORLD_GRID[y][x + 1] === TILES.BRIDGE;
      const hasV = OVERWORLD_GRID[y - 1][x] === TILES.BRIDGE || OVERWORLD_GRID[y + 1][x] === TILES.BRIDGE;
      assert.equal(hasH && hasV, false, `Bent L-shaped bridge corner at (${x},${y})`);
    }
  }
  for (let y = 0; y < OVERWORLD_SIZE; y++) {
    let run = 0;
    for (let x = 0; x < OVERWORLD_SIZE; x++) {
      if (OVERWORLD_GRID[y][x] === TILES.BRIDGE) {
        run++;
        assert.ok(run < 3, `Horizontal bridge run >= 3 ending at (${x},${y})`);
      } else {
        run = 0;
      }
    }
  }
  for (let x = 0; x < OVERWORLD_SIZE; x++) {
    let run = 0;
    for (let y = 0; y < OVERWORLD_SIZE; y++) {
      if (OVERWORLD_GRID[y][x] === TILES.BRIDGE) {
        run++;
        assert.ok(run < 3, `Vertical bridge run >= 3 ending at (${x},${y})`);
      } else {
        run = 0;
      }
    }
  }

  // Ensure Yellow River and Yangtze River are never broken by landmark footprints
  const isRiverTile = (tile: number): boolean =>
    tile === TILES.WATER || tile === TILES.DEEP_WATER || tile === TILES.BRIDGE || tile === TILES.DOCK;
  for (let x = Math.round(OVERWORLD_SIZE * 0.275); x < Math.round(OVERWORLD_SIZE * 0.75); x++) {
    const ry = Math.round(OVERWORLD_SIZE * 0.375 + Math.sin(x / (OVERWORLD_SIZE * 0.075)) * (OVERWORLD_SIZE * 0.025));
    assert.ok(isRiverTile(OVERWORLD_GRID[ry][x]), `Yellow River broken at (${x},${ry})`);
    const yz = Math.round(OVERWORLD_SIZE * 0.575 + Math.cos(x / (OVERWORLD_SIZE * 0.0875)) * (OVERWORLD_SIZE * 0.025));
    assert.ok(isRiverTile(OVERWORLD_GRID[yz][x]), `Yangtze River broken at (${x},${yz})`);
  }

  // Every bridge tile must connect road-like tiles cleanly on opposite sides (straight N-S or E-W)
  for (let y = 1; y < OVERWORLD_SIZE - 1; y++) {
    for (let x = 1; x < OVERWORLD_SIZE - 1; x++) {
      if (OVERWORLD_GRID[y][x] !== TILES.BRIDGE) continue;
      const n = isRoadLike(OVERWORLD_GRID[y - 1][x]);
      const s = isRoadLike(OVERWORLD_GRID[y + 1][x]);
      const e = isRoadLike(OVERWORLD_GRID[y][x + 1]);
      const w = isRoadLike(OVERWORLD_GRID[y][x - 1]);
      assert.ok((n && s && !e && !w) || (e && w && !n && !s), `Malformed non-straight bridge at (${x},${y})`);
    }
  }

  // Prevent abrupt 90° turns directly adjacent to bridgeheads without a straight lead-in tile
  for (let y = 1; y < OVERWORLD_SIZE - 1; y++) {
    for (let x = 1; x < OVERWORLD_SIZE - 1; x++) {
      if (OVERWORLD_GRID[y][x] !== TILES.ROAD) continue;
      const nBridge = OVERWORLD_GRID[y - 1][x] === TILES.BRIDGE;
      const sBridge = OVERWORLD_GRID[y + 1][x] === TILES.BRIDGE;
      const eBridge = OVERWORLD_GRID[y][x + 1] === TILES.BRIDGE;
      const wBridge = OVERWORLD_GRID[y][x - 1] === TILES.BRIDGE;
      const hasN = isRoadLike(OVERWORLD_GRID[y - 1][x]);
      const hasS = isRoadLike(OVERWORLD_GRID[y + 1][x]);
      const hasE = isRoadLike(OVERWORLD_GRID[y][x + 1]);
      const hasW = isRoadLike(OVERWORLD_GRID[y][x - 1]);
      if (nBridge || sBridge) {
        assert.equal(
          (hasE || hasW) && !(hasN && hasS),
          false,
          `Sharp 90° turn directly at vertical bridgehead (${x},${y})`
        );
      }
      if (eBridge || wBridge) {
        assert.equal(
          (hasN || hasS) && !(hasE && hasW),
          false,
          `Sharp 90° turn directly at horizontal bridgehead (${x},${y})`
        );
      }
    }
  }

  // Prevent narrow parallel roads separated by 1 tile running >= 4 tiles
  for (let x = 0; x < OVERWORLD_SIZE - 2; x++) {
    let run = 0;
    for (let y = 0; y < OVERWORLD_SIZE; y++) {
      if (OVERWORLD_GRID[y][x] === TILES.ROAD && OVERWORLD_GRID[y][x + 1] !== TILES.ROAD && OVERWORLD_GRID[y][x + 2] === TILES.ROAD) {
        run++;
        assert.ok(run < 4, `Narrow parallel vertical roads at x=${x},${x + 2} ending y=${y}`);
      } else run = 0;
    }
  }
  for (let y = 0; y < OVERWORLD_SIZE - 2; y++) {
    let run = 0;
    for (let x = 0; x < OVERWORLD_SIZE; x++) {
      if (OVERWORLD_GRID[y][x] === TILES.ROAD && OVERWORLD_GRID[y + 1][x] !== TILES.ROAD && OVERWORLD_GRID[y + 2][x] === TILES.ROAD) {
        run++;
        assert.ok(run < 4, `Narrow parallel horizontal roads at y=${y},${y + 2} ending x=${x}`);
      } else run = 0;
    }
  }

  // Prevent unintended dead-end road stubs (every ROAD tile must connect to >= 2 road-like neighbors)
  for (let y = 1; y < OVERWORLD_SIZE - 1; y++) {
    for (let x = 1; x < OVERWORLD_SIZE - 1; x++) {
      if (OVERWORLD_GRID[y][x] !== TILES.ROAD) continue;
      const deg = [
        [0, -1],
        [0, 1],
        [-1, 0],
        [1, 0],
      ].filter(([dx, dy]) => isRoadLike(OVERWORLD_GRID[y + dy][x + dx])).length;
      assert.ok(deg >= 2, `Dead-end road stub at (${x},${y})`);
    }
  }

  // Anti-serpentine checks: no 2x2 solid road blobs and no tight S-bends (dist <= 3)
  const isRoadOrBridge = (x: number, y: number): boolean =>
    OVERWORLD_GRID[y]?.[x] === TILES.ROAD || OVERWORLD_GRID[y]?.[x] === TILES.BRIDGE;
  const roadBends: [number, number][] = [];
  for (let y = 1; y < OVERWORLD_SIZE - 1; y++) {
    for (let x = 1; x < OVERWORLD_SIZE - 1; x++) {
      assert.equal(
        isRoadOrBridge(x, y) && isRoadOrBridge(x + 1, y) && isRoadOrBridge(x, y + 1) && isRoadOrBridge(x + 1, y + 1),
        false,
        `2x2 road blob at (${x},${y})`
      );
      if (!isRoadOrBridge(x, y)) continue;
      const n = isRoadOrBridge(x, y - 1);
      const s = isRoadOrBridge(x, y + 1);
      const w = isRoadOrBridge(x - 1, y);
      const e = isRoadOrBridge(x + 1, y);
      const deg = (n ? 1 : 0) + (s ? 1 : 0) + (w ? 1 : 0) + (e ? 1 : 0);
      if (deg === 2 && (n || s) && (w || e)) roadBends.push([x, y]);
    }
  }
  for (let i = 0; i < roadBends.length; i++) {
    for (let j = i + 1; j < roadBends.length; j++) {
      const dist = Math.abs(roadBends[i][0] - roadBends[j][0]) + Math.abs(roadBends[i][1] - roadBends[j][1]);
      assert.ok(dist > 3, `Tight serpentine road bend (dist ${dist}) between (${roadBends[i]}) and (${roadBends[j]})`);
    }
  }

  assert.equal(
    OVERWORLD_GRID[79][73],
    TILES.ROAD,
    'Taihu Lake south ferry dock (73,78) must connect directly to the y=80 Jiangnan avenue'
  );
  assert.equal(
    MAINLAND_HARBORS[1][1],
    64,
    'Mainland Harbor 1 must align with y=64 to form a clean T-junction at (68,64)'
  );
  assert.equal(
    OVERWORLD_GRID[64][69],
    TILES.ROAD,
    'Mainland Harbor 1 road must run east from (68,64) along y=64'
  );
  assert.notEqual(
    OVERWORLD_GRID[63][69],
    TILES.ROAD,
    'Old y=63 Harbor 1 spur east of heluo_inn must be removed'
  );
  assert.equal(
    LOCATION_MAP.beichou_house.x,
    68,
    'beichou_house must align with the straight x=68 northern highway (no dogleg bend)'
  );
  assert.equal(
    OVERWORLD_GRID[22][68],
    TILES.ROAD,
    'Straight northern highway must reach beichou_house south gate (68,22)'
  );
  assert.notEqual(
    OVERWORLD_GRID[22][69],
    TILES.ROAD,
    'Old dogleg tile (69,22) in front of beichou_house must be removed'
  );

  assert.equal(
    LOCATION_MAP.bright_peak.x,
    18,
    'bright_peak must sit on the west side of the x=21 highway'
  );
  assert.notEqual(
    OVERWORLD_GRID[58][54],
    TILES.ROAD,
    'Duplicate x=54 parallel road east of nanxian_house must be removed'
  );
  assert.notEqual(
    OVERWORLD_GRID[62][54],
    TILES.ROAD,
    'Duplicate x=54 parallel road south of nanxian_house must be removed'
  );

  // Every road-connected mainland landmark opens straight onto TILES.ROAD at its front gate
  const eastFacingInns = new Set(['heluo_inn', 'yuelai_inn']);
  for (const id of [
    'xiaoxiami_home',
    'nanxian_house',
    'heluo_inn',
    'yuelai_inn',
    'wudang_mountain',
    'huashan_sect',
    'hui_tribe',
    'yaowang_valley',
    'pili_hall',
    'shaolin_temple',
    'fuwei_agency',
    'beichou_house',
    'bright_peak',
    'xueshan_sect',
    'miaorenfeng_home',
    'jueqing_valley',
  ]) {
    const loc = LOCATION_MAP[id];
    assert.ok(loc, `Missing landmark ${id}`);
    const frontX = eastFacingInns.has(id) ? loc.x + 1 : loc.x;
    const frontY = eastFacingInns.has(id) ? loc.y : loc.y + 1;
    assert.equal(
      OVERWORLD_GRID[frontY][frontX],
      TILES.ROAD,
      `${id} front gate (${frontX},${frontY}) must face directly onto TILES.ROAD`
    );
  }

  // East Sea islands have a shoreline dock flush against island land with zero roads or bridges
  for (const id of [
    'taohua_island',
    'shenlong_island',
    'lingshe_island',
    'xiake_island',
    'binghuo_island',
    'yuanyang_island',
  ]) {
    const loc = LOCATION_MAP[id];
    assert.ok(loc, `Missing island landmark ${id}`);
    assert.equal(
      OVERWORLD_GRID[loc.y + 1][loc.x - 4],
      TILES.DOCK,
      `${id} dock must sit flush at (${loc.x - 4},${loc.y + 1})`
    );
    for (let dy = -5; dy <= 5; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        const tile = OVERWORLD_GRID[loc.y + dy]?.[loc.x + dx];
        assert.notEqual(tile, TILES.ROAD, `${id} must not have road tile at (${loc.x + dx},${loc.y + dy})`);
        assert.notEqual(tile, TILES.BRIDGE, `${id} must not have bridge tile at (${loc.x + dx},${loc.y + dy})`);
      }
    }
  }

  // Ensure landmarks have generous isometric screen-space separation (no overlapping buildings/plaques)
  for (let i = 0; i < LOCATIONS.length; i++) {
    for (let j = i + 1; j < LOCATIONS.length; j++) {
      const a = LOCATIONS[i];
      const b = LOCATIONS[j];
      const dx = Math.abs((a.x - a.y) * 32 - (b.x - b.y) * 32);
      const dy = Math.abs((a.x + a.y) * 16 - (b.x + b.y) * 16);
      assert.ok(dx >= 115 || dy >= 115, `Landmarks ${a.id} and ${b.id} too close in screen space (dx=${dx}, dy=${dy})`);
    }
  }

  // Ensure no isolated 1-tile land specks sit in the East Sea
  const isWater = (tile: number): boolean => tile === TILES.WATER || tile === TILES.DEEP_WATER;
  for (let y = 1; y < OVERWORLD_SIZE - 1; y++) {
    for (let x = Math.round(OVERWORLD_SIZE * 0.68); x < OVERWORLD_SIZE - 1; x++) {
      if (isWater(OVERWORLD_GRID[y][x])) continue;
      const isolated =
        isWater(OVERWORLD_GRID[y - 1][x]) &&
        isWater(OVERWORLD_GRID[y + 1][x]) &&
        isWater(OVERWORLD_GRID[y][x - 1]) &&
        isWater(OVERWORLD_GRID[y][x + 1]);
      assert.equal(isolated, false, `Isolated 1-tile land speck in East Sea at (${x},${y})`);
    }
  }
});

test('all landmark sprites are valid RGBA PNGs with calibrated plaque clearance', () => {
  const dir = path.resolve('src/assets/landmarks');
  assert.equal(resolveLandmarkSpriteKey(LOCATION_MAP.xueshan_sect), 'xueshan_sect');
  assert.equal(resolveLandmarkSpriteKey(LOCATION_MAP.yuanyang_island), 'yuanyang_island');
  assert.equal(resolveLandmarkSpriteKey(LOCATION_MAP.hui_tribe), 'hui_tribe');
  assert.equal(resolveLandmarkSpriteKey(LOCATION_MAP.gaochang_maze), 'gaochang_maze');
  const seenKeys = new Map<string, string>();
  for (const loc of LOCATIONS) {
    const key = resolveLandmarkSpriteKey(loc);
    assert.ok(key in LANDMARK_SPRITE_METRICS, `${loc.id} resolved to unknown sprite key ${key}`);
    assert.equal(
      seenKeys.has(key),
      false,
      `duplicate landmark sprite key ${key} shared by ${seenKeys.get(key)} and ${loc.id}`
    );
    seenKeys.set(key, loc.id);
  }
  assert.equal(seenKeys.size, LOCATIONS.length);

  for (const [key, metrics] of Object.entries(LANDMARK_SPRITE_METRICS)) {
    const pngPath = path.join(dir, `${key}.png`);
    assert.ok(fs.existsSync(pngPath), `missing landmark PNG ${pngPath}`);
    const buf = fs.readFileSync(pngPath);
    // PNG signature + IHDR check
    assert.deepEqual(Array.from(buf.subarray(0, 8)), [137, 80, 78, 71, 13, 10, 26, 10], `${key} invalid PNG signature`);
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    const bitDepth = buf[24];
    const colorType = buf[25];
    assert.equal(bitDepth, 8, `${key} expected 8-bit PNG`);
    assert.equal(colorType, 6, `${key} expected RGBA PNG (colorType=6)`);

    const drawH = (height / width) * metrics.drawWidth;
    const minLabelOffset = drawH - metrics.baseOffsetY + 12;
    assert.ok(
      metrics.labelOffsetY >= minLabelOffset,
      `${key} plaque overlaps sprite (labelOffsetY=${metrics.labelOffsetY}, min=${minLabelOffset.toFixed(1)})`
    );
  }
});

test('new named character portraits, sprites, and stele fallback rules are valid', () => {
  const portraitsDir = path.resolve('src/assets/portraits');
  for (const id of ['beichou', 'di_yun', 'shi_potian', 'huang_yaoshi', 'hong_qigong', 'persian_envoy']) {
    const jpgPath = path.join(portraitsDir, `${id}.jpg`);
    assert.ok(fs.existsSync(jpgPath), `missing portrait ${jpgPath}`);
    const buf = fs.readFileSync(jpgPath);
    assert.deepEqual(Array.from(buf.subarray(0, 3)), [0xff, 0xd8, 0xff], `${id}.jpg invalid JPEG signature`);
  }

  const charsDir = path.resolve('src/assets/characters');
  for (const id of ['beichou', 'di_yun', 'shi_potian', 'huang_yaoshi', 'hong_qigong', 'persian_envoy']) {
    const pngPath = path.join(charsDir, `${id}.png`);
    assert.ok(fs.existsSync(pngPath), `missing character sprite ${pngPath}`);
    const buf = fs.readFileSync(pngPath);
    assert.deepEqual(Array.from(buf.subarray(0, 8)), [137, 80, 78, 71, 13, 10, 26, 10], `${id}.png invalid PNG`);
    assert.equal(buf[24], 8, `${id}.png expected 8-bit PNG`);
    assert.equal(buf[25], 6, `${id}.png expected RGBA PNG`);
  }

  const portraitSrc = fs.readFileSync(path.resolve('src/render/portraitSprites.ts'), 'utf8');
  const charSrc = fs.readFileSync(path.resolve('src/render/characterSprites.ts'), 'utf8');
  for (const id of ['beichou', 'di_yun', 'shi_potian', 'huang_yaoshi', 'hong_qigong', 'persian_envoy']) {
    assert.ok(portraitSrc.includes(`return '${id}';`), `portraitSprites missing route for ${id}`);
  }
  for (const id of ['beichou', 'di_yun', 'shi_potian', 'huang_yaoshi', 'hong_qigong', 'persian_envoy']) {
    assert.ok(charSrc.includes(`return '${id}';`), `characterSprites missing route for ${id}`);
  }
  assert.ok(portraitSrc.includes("n.includes('inscription')"), 'portraitSprites must route inscription steles to stele');
  assert.ok(charSrc.includes("n.includes('wall')"), 'characterSprites must route wall steles to stele');
  assert.ok(charSrc.includes("n.includes('inscription')"), 'characterSprites must route inscription steles to stele');
});

test('shenghuo_ling is unique to Spirit Snake Island first clear', () => {
  const brightChest = SCENES.bright_peak.chests.find((c) => c.id === 'chest_bright_peak');
  assert.ok(brightChest);
  assert.equal(
    brightChest.items.some((i) => i.id === 'shenghuo_ling'),
    false,
    'chest_bright_peak should not duplicate shenghuo_ling'
  );
  assert.equal(brightChest.items.some((i) => i.id === 'manual_qiankun'), true);
  assert.equal(brightChest.unlockFlag, 'book_12_done');
  assert.equal(brightChest.unlockCompanionId, undefined);
  assert.equal(
    SCENES.bright_peak.npcs.some((n) => n.id === 'npc_zhang_wuji'),
    false,
    'Zhang Wuji should not start on Bright Peak'
  );
  assert.equal(
    SCENES.wudang_mountain.npcs.some((n) => n.id === 'npc_zhang_wuji' && n.eventId === 'recruit_zhang_wuji'),
    true,
    'Zhang Wuji should be recruitable on Mount Wudang'
  );
  const reunionWhereabouts = createNewGameState('尋峰俠');
  reunionWhereabouts.flags.binghuo_reunion_done = true;
  assert.equal(getSceneNpcs('wudang_mountain', reunionWhereabouts).some((n) => n.id === 'npc_zhang_wuji'), false);
  assert.equal(getSceneNpcs('bright_peak', reunionWhereabouts).some((n) => n.id === 'npc_zhang_wuji'), true);
  const brightLock = EVENTS.book_12_event[0];
  assert.equal(brightLock.type, 'checkFlag');
  if (brightLock.type === 'checkFlag') {
    const reunionGate = brightLock.onFalse?.[0];
    assert.equal(reunionGate?.type, 'checkFlag');
    if (reunionGate?.type === 'checkFlag') {
      const partyGate = reunionGate.onFalse?.[0];
      assert.equal(partyGate?.type, 'checkParty');
      if (partyGate?.type === 'checkParty') {
        const lockLine = partyGate.onFalse?.[0];
        assert.equal(lockLine?.type, 'dialogue');
        if (lockLine?.type === 'dialogue') {
          assert.equal(lockLine.speaker, 'loc.bright_peak.name');
          assert.equal(lockLine.text, 'ev.book_12_event.need_chain');
        }
      }
    }
  }

  const binghuoChest = SCENES.binghuo_island.chests.find((c) => c.id === 'chest_binghuo');
  assert.ok(binghuoChest);
  assert.equal(binghuoChest.items.some((i) => i.id === 'manual_jiuyang'), true);
  assert.equal(binghuoChest.unlockFlag, 'binghuo_reunion_done');

  const runBinghuo = (gs: ReturnType<typeof createNewGameState>) => {
    const toasts: string[] = [];
    let currentDlg: DialogueShowOptions | null = null;
    const runner = new EventRunner({
      showDialogue: (opts) => {
        currentDlg = opts;
      },
      showToast: (text) => {
        toasts.push(text);
      },
      startBattle: () => {},
      openEnding: () => {},
      onStateChange: () => {},
    });
    runner.run(EVENTS.binghuo_event, gs);
    let guard = 0;
    while (currentDlg && guard++ < 8) {
      const dlg: DialogueShowOptions = currentDlg;
      currentDlg = null;
      dlg.onAdvance?.();
    }
    return toasts.filter((text) => text.includes('道德'));
  };

  const firstMeetWithWuji = createNewGameState('重逢俠');
  assert.equal(recruitCompanion(firstMeetWithWuji, 'zhang_wuji').ok, true);
  const moralityBeforeReunion = firstMeetWithWuji.morality;
  const firstMeetToasts = runBinghuo(firstMeetWithWuji);
  assert.deepEqual(firstMeetToasts, [t('ui.morality_delta', { delta: '+2' })]);
  assert.equal(firstMeetWithWuji.morality, moralityBeforeReunion + 2);
  assert.equal(firstMeetWithWuji.flags.binghuo_done, true);
  assert.equal(firstMeetWithWuji.flags.binghuo_reunion_done, true);
  assert.equal(firstMeetWithWuji.party.some((m) => m.id === 'zhang_wuji'), true);

  const laterReunion = createNewGameState('後會俠');
  const moralityBeforeSolo = laterReunion.morality;
  const firstVisitToasts = runBinghuo(laterReunion);
  assert.deepEqual(firstVisitToasts, []);
  assert.equal(laterReunion.morality, moralityBeforeSolo);
  assert.equal(laterReunion.flags.binghuo_done, true);
  assert.equal(recruitCompanion(laterReunion, 'zhang_wuji').ok, true);
  const moralityBeforeLater = laterReunion.morality;
  const laterToasts = runBinghuo(laterReunion);
  assert.deepEqual(laterToasts, [t('ui.morality_delta', { delta: '+2' })]);
  assert.equal(laterReunion.morality, moralityBeforeLater + 2);
  assert.equal(laterReunion.flags.binghuo_reunion_done, true);
  assert.equal(laterReunion.party.some((m) => m.id === 'zhang_wuji'), true);

  const meetingMoralityEvents = [
    EVENTS.recruit_hu_fei,
    EVENTS.recruit_duan_yu,
    EVENTS.recruit_cheng_lingsu,
    EVENTS.pili_event,
    EVENTS.wuliang_cave_event,
    EVENTS.leigu_event,
  ];
  for (const steps of meetingMoralityEvents) {
    visitEventSteps(steps, (step) => {
      if (step.type === 'changeMorality') {
        assert.ok(step.delta <= 0, 'Meeting, recruiting, visiting, or solving the Leigu puzzle must not grant Morality');
      }
    });
  }

  const helpBattles = [
    'fuwei_bandits',
    'book_01_battle',
    'book_05_battle',
    'book_09_battle',
    'book_10_battle',
    'book_12_battle',
  ] as const;
  for (const battleId of helpBattles) {
    assert.equal(BATTLES[battleId].moralityDelta, 2, `${battleId} should grant Morality +2 for helping`);
  }
  assert.equal(BATTLES.book_04_battle.moralityDelta, undefined);
  assert.equal(BATTLES.lingshe_persian_battle.moralityDelta, undefined);

  const positiveEventGains: number[] = [];
  for (const steps of Object.values(EVENTS_RECORD)) {
    visitEventSteps(steps, (step) => {
      if (step.type === 'changeMorality' && step.delta > 0) positiveEventGains.push(step.delta);
    });
  }
  const positiveBattleGains = Object.values(BATTLES_RECORD)
    .map((battle) => battle.moralityDelta || 0)
    .filter((delta) => delta > 0);
  const fresh = createNewGameState('正道俠');
  assert.equal(fresh.morality, 60);
  assert.equal(getMoralityRoute(fresh.morality), 'righteous');
  assert.equal(BALANCE.recruitment.guoJingMinMorality, 65);
  assert.ok(fresh.morality < BALANCE.recruitment.guoJingMinMorality);
  for (const gate of [
    BALANCE.recruitment.xuZhuMinMorality,
    BALANCE.recruitment.zhangWujiMinMorality,
    BALANCE.recruitment.diYunMinMorality,
  ]) {
    assert.ok(
      fresh.morality >= gate,
      `a new righteous game should already meet the Morality gate ${gate}`
    );
  }

  const righteousGain = [...positiveEventGains, ...positiveBattleGains].reduce((sum, delta) => sum + delta, 0);
  assert.ok(
    fresh.morality + righteousGain >= BALANCE.recruitment.guoJingMinMorality,
    'righteous deeds from the starting Morality must still be able to reach Guo Jing'
  );
  const redeemed = BALANCE.morality.evilThreshold - 1 + righteousGain;
  assert.ok(
    redeemed < BALANCE.morality.righteousThreshold,
    `evil redemption after every remaining gain (${redeemed}) must stay below the righteous threshold`
  );

  const rewardGs = createNewGameState('寶匣俠');
  assert.equal(recruitCompanion(rewardGs, 'zhang_wuji').ok, true);
  assert.equal(evaluateChestMorality(rewardGs, brightChest).isLocked, true);
  rewardGs.flags.book_12_done = true;
  assert.equal(evaluateChestMorality(rewardGs, brightChest).isLocked, false);
  assert.equal(evaluateChestMorality(rewardGs, binghuoChest).isLocked, true);
  rewardGs.flags.binghuo_reunion_done = true;
  assert.equal(evaluateChestMorality(rewardGs, binghuoChest).isLocked, false);
  assert.equal(
    (BATTLES.lingshe_persian_battle.firstClearDrops || []).some((d) => d.id === 'shenghuo_ling'),
    true,
    'lingshe_persian_battle should drop shenghuo_ling on first clear'
  );
});

test('all steles, plaques, named NPCs, and enemies resolve to exact character sprites and portraits', async () => {
  module.registerHooks({
    load(url, context, nextLoad) {
      if (url.endsWith('.png') || url.endsWith('.jpg')) {
        return { format: 'module', shortCircuit: true, source: 'export default "";' };
      }
      return nextLoad(url, context);
    },
  });
  const { resolveCharacterSpriteKey } = await import('../src/render/characterSprites.ts');
  const { resolvePortraitKey } = await import('../src/render/portraitSprites.ts');

  // Every stele/plaque NPC across all scenes must render as stele (never a human)
  const steleNpcIds = [
    'npc_home_altar',
    'npc_sacred_door',
    'npc_motian_stele',
    'npc_shendiao_stele',
    'npc_wuliang_stele',
    'npc_lingshe_stele',
  ];
  for (const sc of Object.values(SCENES)) {
    for (const npc of sc.npcs || []) {
      if (steleNpcIds.includes(npc.id)) {
        assert.equal(resolveCharacterSpriteKey(npc.name), 'stele', `${npc.id} (${npc.name}) must use stele sprite`);
        assert.equal(resolvePortraitKey(npc.name), 'stele', `${npc.id} (${npc.name}) must use stele portrait`);
      }
    }
  }

  // Every stele/wall dialogue speaker must resolve to stele portrait
  for (const sp of [
    'char.stone_statue.name',
    'npc.npc_home_altar.name',
    'ev.book_02_event.speaker_1',
    'ev.book_03_event.speaker_1',
    'ev.book_07_event.speaker_1',
    'loc.bright_peak.name',
    'loc.heimu_cliff.name',
  ]) {
    assert.equal(resolvePortraitKey(sp), 'stele', `speaker ${sp} must use stele portrait`);
  }

  // Named characters whose profile/enemy key differs from personal name
  assert.equal(resolveCharacterSpriteKey('char.pili_master.name'), 'kong_bala');
  assert.equal(resolvePortraitKey('char.pili_master.name'), 'kong_bala');
  assert.equal(resolveCharacterSpriteKey('char.yuanyang_guard.name'), 'xiao_zhonghui');
  assert.equal(resolvePortraitKey('char.yuanyang_guard.name'), 'xiao_zhonghui');
  assert.equal(resolveCharacterSpriteKey('char.desert_general.name'), 'zhaohui');
  assert.equal(resolvePortraitKey('char.desert_general.name'), 'zhaohui');
  assert.equal(resolveCharacterSpriteKey('char.dao_guide.name'), 'taoist');
  assert.equal(resolvePortraitKey('char.dao_guide.name'), 'zhang_sanfeng');
  assert.equal(resolveCharacterSpriteKey('npc.npc_heluo_sparrer.name'), 'hero_fist');
  assert.equal(resolvePortraitKey('npc.npc_heluo_sparrer.name'), 'rogue');
  assert.equal(resolveCharacterSpriteKey('char.bully.name'), 'sect_disciple');
  assert.equal(resolvePortraitKey('char.bully.name'), 'sect_disciple');
  assert.equal(resolveCharacterSpriteKey('char.doctor.name'), 'sect_disciple');
  assert.equal(resolvePortraitKey('char.doctor.name'), 'sect_disciple');

  // Granny Golden Flower (disguise) and Daiqisi (true identity) use dedicated art and never fall back to Xiaolongnü
  assert.equal(resolvePortraitKey('char.jinhua_popo.name', ENEMIES.jinhua_popo.portrait), 'jinhua_popo');
  assert.equal(resolveCharacterSpriteKey('char.jinhua_popo.name', ENEMIES.jinhua_popo.sprite, ENEMIES.jinhua_popo.portrait), 'jinhua_popo');
  assert.equal(resolvePortraitKey('char.daiqisi.name', ENEMIES.daiqisi.portrait), 'daiqisi');
  assert.equal(resolveCharacterSpriteKey('char.daiqisi.name', ENEMIES.daiqisi.sprite, ENEMIES.daiqisi.portrait), 'daiqisi');
  assert.notEqual(resolvePortraitKey('char.unknown_elder.name', { style: 'elder', gender: 'f' }), 'xiao_longnv');
  assert.equal(BATTLES.lingshe_persian_battle.enemies[0], 'daiqisi');
  assert.equal(BATTLES.lingshe_persian_battle.enemies.includes('jinhua_popo'), false);

  const lingsheBefore = createNewGameState('靈蛇客');
  const preNpc = getSceneNpcs('lingshe_island', lingsheBefore).find((n) => n.id === 'npc_jinhua_popo');
  assert.equal(preNpc?.name, 'char.jinhua_popo.name');
  assert.equal(preNpc?.enemyProfile, 'jinhua_popo');

  const lingsheAfter = createNewGameState('靈蛇客');
  lingsheAfter.flags.lingshe_done = true;
  const postNpc = getSceneNpcs('lingshe_island', lingsheAfter).find((n) => n.id === 'npc_jinhua_popo');
  assert.equal(postNpc?.name, 'char.daiqisi.name');
  assert.equal(postNpc?.enemyProfile, 'daiqisi');

  // Great Wheel Monastery lamas use dedicated Tibetan art (never Shaolin monk or Jiumozhi/Jinlun)
  assert.equal(resolvePortraitKey('char.dalun_lama.name', ENEMIES.dalun_lama.portrait), 'dalun_lama');
  assert.equal(resolveCharacterSpriteKey('char.dalun_lama.name', ENEMIES.dalun_lama.sprite, ENEMIES.dalun_lama.portrait), 'dalun_lama');
  assert.equal(resolvePortraitKey('char.xueshan_guide.name', NPC_PROFILES.xueshan_guide.portrait), 'xueshan_guide');
  assert.equal(resolveCharacterSpriteKey('char.xueshan_guide.name', NPC_PROFILES.xueshan_guide.sprite, NPC_PROFILES.xueshan_guide.portrait), 'xueshan_guide');
  assert.ok(SCENES.xueshan_sect.npcs.some((n) => n.id === 'npc_xueshan_guide' && n.name === 'char.xueshan_guide.name'));
  assert.deepEqual(BATTLES.xueshan_monk_spar.enemies, ['dalun_lama', 'dalun_lama']);
  assert.deepEqual(BATTLES.xueshan_spar.enemies, ['jiumozhi', 'dalun_lama', 'dalun_lama']);
});

test('leigu_zhenlong_battle drops manual_six_meridian and evil puzzle path also awards it', () => {
  assert.ok(
    BATTLES.leigu_zhenlong_battle.drops?.some((d) => d.id === 'manual_six_meridian' && d.qty === 1),
    'leigu_zhenlong_battle must drop manual_six_meridian'
  );
  const gaveItems: string[] = [];
  visitEventSteps(EVENTS.leigu_event, (step) => {
    if (step.type === 'giveItem') gaveItems.push(step.itemId);
  });
  // Expect manual_six_meridian on Xuzhu solve, righteous puzzle solve, and evil puzzle solve
  assert.equal(gaveItems.filter((id) => id === 'manual_six_meridian').length, 3);
  visitEventSteps(EVENTS.leigu_event, (step) => {
    if (step.type === 'changeMorality') {
      assert.ok(step.delta <= 0, 'Solving the Leigu puzzle must not grant Morality');
    }
  });
});

test('Dalun Temple chest awards supreme manual_flame_blade after first Jiumozhi win', () => {
  assert.equal(SKILLS.flame_blade.tier, 'supreme');
  assert.equal(SKILLS.flame_blade.manualId, 'manual_flame_blade');
  assert.equal(BATTLES.xueshan_spar.isSparring, true);
  assert.equal(
    Boolean(BATTLES.xueshan_spar.firstClearDrops?.some((i) => i.id === 'manual_flame_blade')),
    false
  );
  const chest = SCENES.xueshan_sect.chests.find((c) => c.id === 'chest_xueshan');
  assert.equal(chest?.unlockFlag, 'xueshan_spar_won');
  assert.ok(chest?.items.some((i) => i.id === 'manual_flame_blade' && i.qty === 1));
});

test('Shenlong Island battle uses two shenlong_elder guardians with no Ding Chunqiu text left', () => {
  assert.deepEqual(BATTLES.book_07_battle.enemies, ['hong_antong', 'shenlong_elder', 'shenlong_elder']);
  for (const key of ['ev.book_07_event.line_4', 'book.book_07.rumor', 'book.book_07.intel'] as const) {
    const text = t(key);
    assert.equal(/丁春秋|星宿/.test(text), false, `${key} must not mention Ding Chunqiu or Xingxiu`);
  }
});

test('Nanxian, Beichou, and inns hide Heavenly Book rumors, intel, and Gaochang clue once all 14 books are collected', () => {
  const runUntilChoice = (steps: EventStep[], state: GameState): { greeting: string; choices: NonNullable<DialogueShowOptions['choices']> } => {
    let dlg: DialogueShowOptions | null = null;
    const runner = new EventRunner({
      showDialogue: (opts) => {
        dlg = opts;
      },
      showToast: () => {},
      startBattle: () => {},
      openEnding: () => {},
      onStateChange: () => {},
    });
    runner.run(steps, state);
    let greeting = '';
    let guard = 0;
    while (dlg && !(dlg as DialogueShowOptions).choices && (dlg as DialogueShowOptions).onAdvance && guard++ < 8) {
      const cur: DialogueShowOptions = dlg;
      greeting = cur.text;
      dlg = null;
      cur.onAdvance!();
    }
    return { greeting, choices: (dlg as DialogueShowOptions | null)?.choices || [] };
  };

  // Before all 14 books are collected, paid Beichou intel and inn free rumors are visible,
  // while Nanxian and Beichou no longer offer free book rumors.
  const earlyGs = createNewGameState('問書俠');
  earlyGs.flags.nanxian_met = true;
  const nanxianEarly = runUntilChoice(EVENTS.nanxian_talk, earlyGs);
  assert.equal(nanxianEarly.choices.some((c) => c.label === 'ev.nanxian_talk.opt_5'), false);
  assert.ok(nanxianEarly.choices.some((c) => c.label === 'ev.nanxian_talk.opt_17'));

  const beichouEarly = runUntilChoice(EVENTS.beichou_talk, earlyGs);
  assert.ok(beichouEarly.choices.some((c) => c.label.includes('打探天書精準情報')));
  assert.equal(beichouEarly.choices.some((c) => c.label === 'ev.beichou_talk.opt_21'), false);
  assert.equal(beichouEarly.choices.some((c) => c.label === 'ev.nanxian_talk.opt_17'), false);

  for (const innEv of [EVENTS.inn_rest_heluo, EVENTS.inn_rest_yuelai]) {
    const innEarly = runUntilChoice(innEv, earlyGs);
    assert.ok(innEarly.choices.some((c) => c.label === 'ev.inn_rest_heluo.opt_16'));
  }

  // After all 14 books are collected, rumors/intel/Gaochang are hidden and Nanxian switches copy
  const doneGs = createNewGameState('集書俠');
  doneGs.collectedBooks = BOOKS.map((b) => b.id);
  doneGs.flags.nanxian_met = true;
  doneGs.flags.shangshan_token_given = true;
  doneGs.flags.hero_invite_given = true;
  doneGs.morality = BALANCE.morality.righteousThreshold;

  const nanxianDone = runUntilChoice(EVENTS.nanxian_talk, doneGs);
  assert.equal(nanxianDone.greeting, t('ev.nanxian_talk.line_all_books'));
  assert.equal(nanxianDone.choices.some((c) => c.label === 'ev.nanxian_talk.opt_5'), false);
  assert.equal(nanxianDone.choices.some((c) => c.label === 'ev.nanxian_talk.opt_7'), false);
  for (const kept of [
    'ev.nanxian_talk.opt_3',
    'ev.nanxian_talk.opt_10',
    'ev.nanxian_talk.opt_17',
    'ev.nanxian_talk.opt_18',
  ]) {
    assert.ok(nanxianDone.choices.some((c) => c.label === kept), `expected Nanxian to keep ${kept}`);
  }

  // Verify all 3 morality route texts after 14 books omit book intel/coordinate prompts
  const routeChecks: [number, string][] = [
    [BALANCE.morality.righteousThreshold, 'ev.nanxian_talk.route_righteous_final'],
    [BALANCE.morality.evilThreshold - 1, 'ev.nanxian_talk.route_evil_final'],
    [Math.floor((BALANCE.morality.righteousThreshold + BALANCE.morality.evilThreshold) / 2), 'ev.nanxian_talk.route_neutral_final'],
  ];
  for (const [morality, expectedKey] of routeChecks) {
    doneGs.morality = morality;
    let routeText = '';
    let dlg: DialogueShowOptions | null = null;
    const runner = new EventRunner({
      showDialogue: (opts) => {
        dlg = opts;
      },
      showToast: () => {},
      startBattle: () => {},
      openEnding: () => {},
      onStateChange: () => {},
    });
    runner.run(EVENTS.nanxian_talk, doneGs);
    let guard = 0;
    while (dlg && guard++ < 8) {
      const cur: DialogueShowOptions = dlg;
      dlg = null;
      if (cur.choices) {
        const routeOpt = cur.choices.find((c) => c.label === 'ev.nanxian_talk.opt_10');
        assert.ok(routeOpt);
        routeOpt.onSelect();
      } else {
        routeText = cur.text;
        if (cur.onAdvance) cur.onAdvance();
      }
    }
    assert.equal(routeText, t(expectedKey));
    assert.equal(/精準情報|天書座標/.test(routeText), false);
  }

  const beichouDone = runUntilChoice(EVENTS.beichou_talk, doneGs);
  assert.equal(beichouDone.choices.some((c) => c.label.includes('打探天書精準情報')), false);
  assert.equal(beichouDone.choices.some((c) => c.label === 'ev.beichou_talk.opt_21'), false);
  assert.equal(beichouDone.choices.some((c) => c.label === 'ev.nanxian_talk.opt_17'), false);
  assert.ok(beichouDone.choices.some((c) => c.label === 'ev.beichou_talk.opt_6'));

  for (const innEv of [EVENTS.inn_rest_heluo, EVENTS.inn_rest_yuelai]) {
    const innDone = runUntilChoice(innEv, doneGs);
    assert.equal(innDone.choices.some((c) => c.label === 'ev.inn_rest_heluo.opt_16'), false);
    assert.ok(innDone.choices.length >= 2);
  }
});

test('dialogues omit coordinates and martial arts insights are split between Feng Qingyang and Zhang Sanfeng', () => {
  const coordLeakRe = /\(\s*\d+\s*,\s*\d+\s*\)|（\s*\d+\s*[,，]\s*\d+\s*）|座標|坐標|坐标|\bcoords?\b|\bcoordinates?\b/i;

  // Static check across all event, book, and migration entries in both languages
  for (const [lang, dict] of [
    ['zh-Hant', ZH_HANT],
    ['en', EN],
  ] as const) {
    for (const [k, v] of Object.entries(dict)) {
      if (k.startsWith('ev.') || k.startsWith('book.') || k.startsWith('mig.')) {
        assert.equal(coordLeakRe.test(v), false, `${lang} key "${k}" leaked coordinate text: ${v}`);
      }
    }
  }

  // Every journal entry carries a region label
  const journal = getBookJournalEntries(createNewGameState('檢視俠'));
  assert.equal(journal.length, 14);
  for (const entry of journal) {
    assert.ok(entry.locationRegion, `book ${entry.id} missing locationRegion`);
  }

  const runStepsCollectText = (steps: EventStep[], state: GameState): string[] => {
    const lines: string[] = [];
    let dlg: DialogueShowOptions | null = null;
    const runner = new EventRunner({
      showDialogue: (opts) => {
        dlg = opts;
      },
      showToast: () => {},
      startBattle: () => {},
      openEnding: () => {},
      onStateChange: () => {},
    });
    runner.run(steps, state);
    let guard = 0;
    while (dlg && guard++ < 8) {
      const cur: DialogueShowOptions = dlg;
      dlg = null;
      lines.push(cur.text);
      if (cur.onAdvance) cur.onAdvance();
    }
    return lines;
  };

  const runChoiceAndCollectLines = (steps: EventStep[], state: GameState, targetLabel: string): { choices: DialogueChoice[]; selectedLines: string[] } => {
    let dlg: DialogueShowOptions | null = null;
    const selectedLines: string[] = [];
    const runner = new EventRunner({
      showDialogue: (opts) => {
        dlg = opts;
      },
      showToast: () => {},
      startBattle: () => {},
      openEnding: () => {},
      onStateChange: () => {},
    });
    runner.run(steps, state);
    let choices: DialogueChoice[] = [];
    let guard = 0;
    while (dlg && guard++ < 10) {
      const cur: DialogueShowOptions = dlg;
      dlg = null;
      if (cur.choices) {
        choices = cur.choices;
        const opt = cur.choices.find((c) => c.label === targetLabel);
        if (!opt) break;
        opt.onSelect();
      } else {
        if (choices.length > 0) selectedLines.push(cur.text);
        if (cur.onAdvance) cur.onAdvance();
      }
    }
    return { choices, selectedLines };
  };

  // Dynamic buyBookIntel & showWhereabouts omit numeric coordinates in both languages
  const prevLang = getLang();
  try {
    for (const lang of ['zh-Hant', 'en'] as const) {
      setLang(lang);

      // Test buying intel for books across different tiers/regions (book_01, book_05, book_10)
      const intelGs = createNewGameState('情報俠');
      intelGs.silver = 5000;
      const targetBookIds = ['book_01', 'book_05', 'book_10'];
      for (const targetId of targetBookIds) {
        intelGs.collectedBooks = BOOKS.filter((b) => b.id !== targetId).map((b) => b.id);
        intelGs.unlockedIntel = [];
        const lines = runStepsCollectText(
          [{ type: 'buyBookIntel', speaker: 'char.beichou.name', profile: 'beichou' }],
          intelGs
        );
        assert.equal(lines.length, 1);
        const book = BOOKS.find((b) => b.id === targetId)!;
        const loc = LOCATION_MAP[book.locationId];
        assert.ok(lines[0].includes(t(loc.region)), `${lang} intel for ${targetId} missing region`);
        assert.ok(lines[0].includes(t(loc.name)), `${lang} intel for ${targetId} missing location`);
        assert.equal(coordLeakRe.test(lines[0]), false, `${lang} intel for ${targetId} leaked coords: ${lines[0]}`);
      }

      // Test showWhereabouts returns a single unpaginated page with valid entries and no coordinates
      const migGs = createNewGameState('尋蹤俠');
      migGs.flags.book_04_done = true;
      migGs.flags.hong_qigong_trial_won = true;
      const migEntries = getAllCharacterWhereabouts(migGs);
      assert.ok(
        migEntries.some((e) => e.sceneId === 'wuliang_cave' && e.region === LOCATION_MAP.wuliang_cave.region),
        `${lang} whereabouts data missing migrated wuliang_cave entry`
      );
      const wbLines = runStepsCollectText(
        [{ type: 'showWhereabouts', speaker: 'char.nanxian.name', profile: 'nanxian' }],
        migGs
      );
      assert.equal(wbLines.length, 1, `${lang} whereabouts should emit a single page`);
      const shownItems = wbLines[0].split('\n').filter(Boolean);
      assert.ok(shownItems.length >= 1 && shownItems.length <= 4, `${lang} whereabouts should sample 1..4 entries`);
      for (const item of shownItems) {
        assert.ok(
          migEntries.some(
            (e) =>
              item.includes(t(e.name)) &&
              item.includes(t(e.sceneName)) &&
              (!e.region || item.includes(t(e.region)))
          ),
          `${lang} whereabouts line mismatch: ${item}`
        );
      }
      assert.equal(coordLeakRe.test(wbLines[0]), false, `${lang} whereabouts leaked coords: ${wbLines[0]}`);
    }
  } finally {
    setLang(prevLang);
  }

  // First meeting Nanxian is mandatory story setup and must not grant Morality
  const firstMeetGs = createNewGameState('初見賢');
  const moralityBeforeMeet = firstMeetGs.morality;
  let firstMeetDlg: DialogueShowOptions | null = null;
  const firstMeetRunner = new EventRunner({
    showDialogue: (opts) => {
      firstMeetDlg = opts;
    },
    showToast: () => {},
    startBattle: () => {},
    openEnding: () => {},
    onStateChange: () => {},
  });
  firstMeetRunner.run(EVENTS.nanxian_talk, firstMeetGs);
  let firstMeetGuard = 0;
  while (firstMeetDlg && firstMeetGuard++ < 8) {
    const dlg: DialogueShowOptions = firstMeetDlg;
    firstMeetDlg = null;
    if (dlg.onAdvance) dlg.onAdvance();
  }
  assert.equal(firstMeetGs.flags.nanxian_met, true);
  assert.equal(firstMeetGs.hasBoat, true);
  assert.equal(firstMeetGs.morality, moralityBeforeMeet);
  visitEventSteps(EVENTS.nanxian_talk, (step) => {
    assert.notEqual(step.type, 'changeMorality', 'Nanxian talk must not change Morality');
  });

  // Shaolin blessing still gifts a pill, but must not raise Morality
  const shaolinBlessGs = createNewGameState('禮佛俠');
  shaolinBlessGs.morality = BALANCE.morality.righteousThreshold;
  const shaolinMoralBefore = shaolinBlessGs.morality;
  const shaolinPillsBefore = getItemQty(shaolinBlessGs, 'jiuhua_pill');
  let shaolinDlg: DialogueShowOptions | null = null;
  const shaolinRunner = new EventRunner({
    showDialogue: (opts) => {
      shaolinDlg = opts;
    },
    showToast: () => {},
    startBattle: () => {},
    openEnding: () => {},
    onStateChange: () => {},
  });
  shaolinRunner.run(EVENTS.shaolin_event, shaolinBlessGs);
  let shaolinGuard = 0;
  while (shaolinDlg && shaolinGuard++ < 10) {
    const dlg: DialogueShowOptions = shaolinDlg;
    shaolinDlg = null;
    if (dlg.choices && dlg.choices.length > 0) {
      dlg.choices[dlg.choices.length - 1].onSelect();
    } else if (dlg.onAdvance) {
      dlg.onAdvance();
    }
  }
  assert.equal(shaolinBlessGs.flags.shaolin_blessing_done, true);
  assert.equal(getItemQty(shaolinBlessGs, 'jiuhua_pill'), shaolinPillsBefore + 1);
  assert.equal(shaolinBlessGs.morality, shaolinMoralBefore);
  visitEventSteps(EVENTS.shaolin_event, (step) => {
    if (step.type === 'changeMorality') {
      assert.ok(step.delta < 0, 'Shaolin event must not grant Morality');
    }
  });

  // Nanxian no longer offers martial arts insights
  const nanxianGs = createNewGameState('訪賢俠');
  nanxianGs.flags.nanxian_met = true;
  const nanxianRes = runChoiceAndCollectLines(EVENTS.nanxian_talk, nanxianGs, '__none__');
  assert.equal(nanxianRes.choices.some((c) => c.label === 'ev.nanxian_talk.opt_7'), false);

  // Feng Qingyang offers combat-technique insights (招式相關)
  const fengGs = createNewGameState('問劍俠');
  fengGs.party[0].level = 12;
  const fengRes = runChoiceAndCollectLines(EVENTS.feng_qingyang_event, fengGs, 'ev.feng_qingyang_event.opt_4');
  assert.ok(fengRes.choices.some((c) => c.label === 'ev.feng_qingyang_event.opt_4'));
  assert.deepEqual(fengRes.selectedLines, [
    t('ev.feng_qingyang_event.line_6'),
    t('ev.feng_qingyang_event.line_8'),
  ]);

  // Zhang Sanfeng offers internal-arts insights (內功相關) both before and after sparring gate unlocks
  const weakWudangGs = createNewGameState('求道俠');
  const weakWudangRes = runChoiceAndCollectLines(EVENTS.wudang_event, weakWudangGs, 'ev.wudang_event.opt_insights');
  assert.equal(weakWudangRes.choices.some((c) => c.label === 'ev.wudang_event.opt_3'), false);
  assert.ok(weakWudangRes.choices.some((c) => c.label === 'ev.wudang_event.opt_insights'));
  assert.deepEqual(weakWudangRes.selectedLines, [
    t('ev.wudang_event.insight_1'),
    t('ev.wudang_event.insight_2'),
  ]);

  const strongWudangGs = createNewGameState('論道俠');
  strongWudangGs.party[0].level = 15;
  const strongWudangRes = runChoiceAndCollectLines(EVENTS.wudang_event, strongWudangGs, 'ev.wudang_event.opt_insights');
  assert.ok(strongWudangRes.choices.some((c) => c.label === 'ev.wudang_event.opt_3'));
  assert.ok(strongWudangRes.choices.some((c) => c.label === 'ev.wudang_event.opt_insights'));
  assert.deepEqual(strongWudangRes.selectedLines, [
    t('ev.wudang_event.insight_1'),
    t('ev.wudang_event.insight_2'),
  ]);

  // Zhang Sanfeng names every manual whose equipped level-ups permanently raise both HP and MP
  const hpAndMpManuals = Object.values(ITEMS).filter(
    (item) => item.type === 'manual' && 'maxHp' in item.statGrowth && 'maxMp' in item.statGrowth,
  );
  assert.equal(hpAndMpManuals.length, 4);
  for (const table of [ZH_HANT, EN]) {
    const insight = table['ev.wudang_event.insight_1'];
    assert.ok(insight);
    for (const manual of hpAndMpManuals) {
      assert.equal(insight.includes(table[manual.name]), true, `${manual.id} missing from ${insight}`);
    }
    for (const item of Object.values(ITEMS)) {
      if (item.type !== 'manual') continue;
      const raisesHp = 'maxHp' in item.statGrowth;
      const raisesMp = 'maxMp' in item.statGrowth;
      if (raisesHp === raisesMp) continue;
      assert.equal(insight.includes(table[item.name]), false, `${item.id} should not be named in ${insight}`);
    }
  }

  // Manuals that raise HP, MP, or both say so in their item descriptions
  for (const item of Object.values(ITEMS)) {
    if (item.type !== 'manual') continue;
    const raisesHp = 'maxHp' in item.statGrowth;
    const raisesMp = 'maxMp' in item.statGrowth;
    if (!raisesHp && !raisesMp) continue;
    if (raisesHp && raisesMp) {
      const zhDesc = ZH_HANT[item.description];
      const enDesc = EN[item.description];
      assert.ok(zhDesc, `${item.id} missing zh description`);
      assert.ok(enDesc, `${item.id} missing en description`);
      assert.match(zhDesc, /氣血/, `${item.id} zh description should mention HP growth`);
      assert.match(zhDesc, /內力/, `${item.id} zh description should mention MP growth`);
      assert.match(enDesc, /\bHP\b/, `${item.id} en description should mention HP growth`);
      assert.match(enDesc, /\bMP\b/, `${item.id} en description should mention MP growth`);
      continue;
    }
    const zhDesc = ZH_HANT[item.description];
    const enDesc = EN[item.description];
    assert.ok(zhDesc, `${item.id} missing zh description`);
    assert.ok(enDesc, `${item.id} missing en description`);
    if (raisesHp) {
      assert.match(zhDesc, /氣血/, `${item.id} zh description should mention HP growth`);
      assert.match(enDesc, /\bHP\b/, `${item.id} en description should mention HP growth`);
    } else {
      assert.match(zhDesc, /內力/, `${item.id} zh description should mention MP growth`);
      assert.match(enDesc, /\bMP\b/, `${item.id} en description should mention MP growth`);
    }
  }

  // Five Greats do NOT have martial arts insight choices
  const greatsGs = createNewGameState('五絕俠');
  greatsGs.party[0].level = 15;
  greatsGs.flags.book_05_done = true;
  const hongRes = runChoiceAndCollectLines(EVENTS.hong_qigong_trial, greatsGs, '__none__');
  const huangRes = runChoiceAndCollectLines(EVENTS.huang_yaoshi_trial, greatsGs, '__none__');
  for (const res of [hongRes, huangRes]) {
    assert.equal(
      res.choices.some((c) => /心得|cultivation|insights|techniques|internal arts/i.test(t(c.label))),
      false
    );
  }
});

test('Yang Guo migrates to Heartless Valley after Jinlun defeat without changing solo recruit/dismiss rules', () => {
  const runEventCollect = (steps: EventStep[], state: GameState, pickFirstChoice = true) => {
    const lines: string[] = [];
    let dlg: DialogueShowOptions | null = null;
    const runner = new EventRunner({
      showDialogue: (opts) => {
        dlg = opts;
      },
      showToast: () => {},
      startBattle: () => {},
      openEnding: () => {},
      onStateChange: () => {},
    });
    runner.run(steps, state);
    let guard = 0;
    while (dlg && guard++ < 12) {
      const cur: DialogueShowOptions = dlg;
      dlg = null;
      lines.push(cur.text);
      if (cur.choices && cur.choices.length > 0) {
        if (pickFirstChoice) cur.choices[0].onSelect();
        else break;
      } else if (cur.onAdvance) {
        cur.onAdvance();
      }
    }
    return { lines };
  };

  // 1. Before reunion: fresh state keeps Yang Guo at Sword Tomb and Xiaolongnu at Heartless Valley
  const fresh = createNewGameState('未逢俠');
  assert.ok(getSceneNpcs('shendiao_cave', fresh).some((n) => n.id === 'npc_yang_guo'));
  assert.ok(getSceneNpcs('jueqing_valley', fresh).some((n) => n.id === 'npc_xiaolongnv'));
  assert.equal(getSceneNpcs('jueqing_valley', fresh).some((n) => n.id === 'npc_yang_guo'), false);

  // Cured Yang Guo without book_10_done stays at Sword Tomb
  const ygOnly = createNewGameState('尋姑俠');
  ygOnly.flags.yang_guo_cured = true;
  assert.equal(recruitCompanion(ygOnly, 'yang_guo').ok, true);
  assert.equal(ygOnly.party.some((m) => m.id === 'xiao_longnv'), false);
  assert.equal(dismissCompanion(ygOnly, 'yang_guo').ok, true);
  assert.ok(getSceneNpcs('shendiao_cave', ygOnly).some((n) => n.id === 'npc_yang_guo'));
  assert.equal(getSceneNpcs('jueqing_valley', ygOnly).some((n) => n.id === 'npc_yang_guo'), false);

  // After the valley battle, Xiaolongnu will not join unless Yang Guo is already in the party
  const xlOnly = createNewGameState('尋過俠');
  xlOnly.flags.book_10_done = true;
  assert.equal(recruitCompanion(xlOnly, 'xiao_longnv').ok, false);
  assert.equal(xlOnly.party.some((m) => m.id === 'xiao_longnv'), false);
  assert.ok(getSceneNpcs('jueqing_valley', xlOnly).some((n) => n.id === 'npc_xiaolongnv'));
  assert.ok(getSceneNpcs('shendiao_cave', xlOnly).some((n) => n.id === 'npc_yang_guo'));

  // 2. After book_10_done && yang_guo_cured: Yang Guo migrates beside Xiaolongnu in Heartless Valley
  const reunited = createNewGameState('雙劍俠');
  reunited.flags.book_10_done = true;
  reunited.flags.yang_guo_cured = true;
  reunited.collectedBooks = BOOKS.slice(0, BALANCE.recruitment.yangGuoMinBooks).map((b) => b.id);
  assert.equal(getSceneNpcs('shendiao_cave', reunited).some((n) => n.id === 'npc_yang_guo'), false);
  const jqNpcs = getSceneNpcs('jueqing_valley', reunited);
  const jqYg = jqNpcs.find((n) => n.id === 'npc_yang_guo');
  const jqXl = jqNpcs.find((n) => n.id === 'npc_xiaolongnv');
  assert.ok(jqYg && jqYg.x === 6 && jqYg.y === 5);
  assert.ok(jqXl && jqXl.x === 8 && jqXl.y === 5);

  // 3. Standard solo recruitment works even with 1 open slot (5/6): Yang Guo joins alone
  for (const cid of ['hu_fei', 'duan_yu', 'xu_zhu', 'linghu_chong'] as const) {
    assert.equal(recruitCompanion(reunited, cid).ok, true);
  }
  assert.equal(reunited.party.length, 5);
  const joinYg = runEventCollect(EVENTS.recruit_yang_guo, reunited, true);
  assert.equal(reunited.party.some((m) => m.id === 'yang_guo'), true);
  assert.equal(reunited.party.some((m) => m.id === 'xiao_longnv'), false);
  const ygInParty = runEventCollect(EVENTS.recruit_yang_guo, reunited, true);
  for (const line of [...joinYg.lines, ...ygInParty.lines]) {
    assert.equal(/十六年之約|sixteen-year/i.test(line), false, `unexpected vow line: ${line}`);
  }

  // Free a slot and recruit Xiaolongnu solo; her dialogue omits Sword Tomb
  assert.equal(dismissCompanion(reunited, 'linghu_chong').ok, true);
  const joinXl = runEventCollect(EVENTS.book_10_event, reunited, true);
  assert.equal(reunited.party.some((m) => m.id === 'xiao_longnv'), true);
  for (const line of joinXl.lines) {
    assert.equal(/神鵰劍冢|Sword Tomb/i.test(line), false, `unexpected Sword Tomb line: ${line}`);
  }

  // 4. After the valley battle, dismissing one of the couple dismisses the other
  const ygMember = reunited.party.find((m) => m.id === 'yang_guo')!;
  ygMember.level = 22;
  ygMember.maxHp = 999;
  const dismissed = dismissCompanion(reunited, 'yang_guo');
  assert.equal(dismissed.ok, true);
  if (dismissed.ok) {
    assert.equal(dismissed.followed?.id, 'xiao_longnv');
    assert.equal(dismissed.followText, 'ui.xiaolongnv_leaves_with_yang_guo');
  }
  assert.equal(reunited.party.some((m) => m.id === 'yang_guo'), false);
  assert.equal(reunited.party.some((m) => m.id === 'xiao_longnv'), false);
  assert.equal(reunited.roster.yang_guo.level, 22);
  assert.equal(reunited.roster.yang_guo.maxHp, 999);
  assert.equal(getSceneNpcs('shendiao_cave', reunited).some((n) => n.id === 'npc_yang_guo'), false);
  const afterDisYg = getSceneNpcs('jueqing_valley', reunited).find((n) => n.id === 'npc_yang_guo');
  assert.ok(afterDisYg && afterDisYg.x === 6 && afterDisYg.y === 5);
  assert.ok(getSceneNpcs('jueqing_valley', reunited).some((n) => n.id === 'npc_xiaolongnv'));

  // Leaving the valley with only Yang Guo sends him back as well
  const soloLeave = createNewGameState('獨行俠');
  soloLeave.flags.book_10_done = true;
  soloLeave.flags.yang_guo_cured = true;
  assert.equal(recruitCompanion(soloLeave, 'yang_guo').ok, true);
  const released = releaseLoneCondorCouple(soloLeave);
  assert.equal(released?.member.id, 'yang_guo');
  assert.equal(released?.text, 'ui.yang_guo_will_not_leave_valley_alone');
  assert.equal(soloLeave.party.some((m) => m.id === 'yang_guo'), false);

  // 5. Legacy save fallback (book_10_done && recruited_yang_guo without yang_guo_cured) keeps Yang Guo in Heartless Valley
  const legacy = createNewGameState('舊檔俠');
  legacy.flags.book_10_done = true;
  legacy.flags.recruited_yang_guo = true;
  assert.equal(getSceneNpcs('shendiao_cave', legacy).some((n) => n.id === 'npc_yang_guo'), false);
  assert.ok(getSceneNpcs('jueqing_valley', legacy).some((n) => n.id === 'npc_yang_guo'));
});

test('Character whereabouts engine and book clues stay accurate with no stale residuals', () => {
  const runShowWhereabouts = (
    speaker: string,
    profile: 'nanxian' | 'beichou',
    state: ReturnType<typeof createNewGameState>
  ): string[] => {
    let dlg: DialogueShowOptions | null = null;
    const lines: string[] = [];
    const runner = new EventRunner({
      showDialogue: (opts) => {
        dlg = opts;
      },
      showToast: () => {},
      startBattle: () => {},
      openEnding: () => {},
      onStateChange: () => {},
    });
    runner.run([{ type: 'showWhereabouts', speaker, profile }], state);
    let guard = 0;
    while (dlg && guard++ < 10) {
      const cur: DialogueShowOptions = dlg;
      dlg = null;
      lines.push(cur.text);
      if (cur.onAdvance) cur.onAdvance();
    }
    return lines;
  };

  // 1. All 5 visible scene migrations match live getSceneNpcs placement and leave homeSceneId
  const gs = createNewGameState('線索俠');
  gs.flags.nanxian_met = true;
  gs.flags.book_04_done = true;
  gs.flags.leigu_done = true;
  gs.flags.book_08_done = true;
  gs.flags.hong_qigong_trial_won = true;
  gs.flags.book_10_done = true;
  gs.flags.yang_guo_cured = true;

  const expectedNpcIds = [
    'npc_yang_guo',
    'npc_duan_yu',
    'npc_xuzhu',
    'npc_linghu',
    'npc_hong_qigong',
  ];
  const summary = getMigratedWhereaboutsSummary(gs);
  assert.deepEqual(
    summary.map((info) => info.npcId),
    expectedNpcIds
  );
  for (const info of summary) {
    assert.ok(info.sceneId, `expected non-null sceneId for ${info.npcId}`);
    const rule = NPC_MIGRATION_RULES.find((r) => r.npcId === info.npcId)!;
    assert.ok(
      getSceneNpcs(info.sceneId, gs).some((n) => n.id === info.npcId),
      `${info.npcId} missing from reported destination ${info.sceneId}`
    );
    assert.equal(
      getSceneNpcs(rule.homeSceneId, gs).some((n) => n.id === info.npcId),
      false,
      `${info.npcId} still present at homeScene ${rule.homeSceneId}`
    );
  }

  // 2. getAllCharacterWhereabouts reports Yang Guo at Heartless Valley (never Sword Tomb),
  //    stays accurate after recruit + dismiss, and omits Yang Guo while in party
  const verifyWhereabouts = (expectYangGuoAtValley: boolean) => {
    const entries = getAllCharacterWhereabouts(gs);
    const ygEntries = entries.filter((info) => info.npcId === 'npc_yang_guo');
    if (expectYangGuoAtValley) {
      assert.equal(ygEntries.length, 1, 'getAllCharacterWhereabouts should report Yang Guo once');
      assert.equal(ygEntries[0].sceneId, 'jueqing_valley');
    } else {
      assert.equal(ygEntries.length, 0, 'getAllCharacterWhereabouts should omit in-party Yang Guo');
    }
    const pages = runShowWhereabouts('char.nanxian.name', 'nanxian', gs);
    assert.equal(pages.length, 1, 'showWhereabouts should emit a single page');
    const lines = pages[0].split('\n').filter(Boolean);
    assert.ok(lines.length >= 1 && lines.length <= 4, `expected 1..4 sampled lines, got ${lines.length}`);
    if (!expectYangGuoAtValley) {
      assert.equal(
        lines.some((line) => line.includes(t('char.yang_guo.name'))),
        false,
        'showWhereabouts should never mention in-party Yang Guo'
      );
    }
  };

  verifyWhereabouts(true);
  assert.equal(recruitCompanion(gs, 'yang_guo').ok, true);
  verifyWhereabouts(false);
  assert.equal(dismissCompanion(gs, 'yang_guo').ok, true);
  verifyWhereabouts(true);

  // 2b. Fresh state: getAllCharacterWhereabouts covers all 15 unrecruited companions + active masters,
  //     omits hidden/absent NPCs, and every entry matches live getSceneNpcs placement;
  //     showWhereabouts randomly samples up to 4 on a single page (no pagination header)
  const fresh = createNewGameState('全圖俠');
  const allFresh = getAllCharacterWhereabouts(fresh);
  const allFreshIds = new Set(allFresh.map((info) => info.npcId));
  for (const id of [
    'npc_heluo_hufei',
    'npc_duan_yu',
    'npc_yang_guo',
    'npc_zhang_wuji',
    'npc_shi_potian',
    'npc_hong_qigong',
  ]) {
    assert.ok(allFreshIds.has(id), `expected ${id} in getAllCharacterWhereabouts(fresh)`);
  }
  for (const id of ['npc_huang_yaoshi', 'npc_saodi_monk', 'npc_feng_qingyang']) {
    assert.equal(allFreshIds.has(id), false, `expected hidden NPC ${id} omitted from fresh whereabouts`);
  }
  for (const info of allFresh) {
    assert.ok(info.sceneId, `expected non-null sceneId for ${info.npcId}`);
    assert.ok(
      getSceneNpcs(info.sceneId, fresh).some((n) => n.id === info.npcId),
      `${info.npcId} missing from reported scene ${info.sceneId}`
    );
  }
  assert.ok(allFresh.length >= 16, `expected at least 16 entries on fresh state, got ${allFresh.length}`);
  const freshPages = runShowWhereabouts('char.nanxian.name', 'nanxian', fresh);
  assert.equal(freshPages.length, 1, `expected single-page whereabouts, got ${freshPages.length} page(s)`);
  const freshLines = freshPages[0].split('\n').filter(Boolean);
  assert.equal(freshLines.length, 4, `expected 4 sampled whereabouts lines, got ${freshLines.length}`);
  for (const line of freshLines) {
    assert.ok(
      allFresh.some((info) => line.includes(t(info.name)) && line.includes(t(info.sceneName))),
      `sampled line does not match any active entry: ${line}`
    );
  }

  // 2c. Beichou can sell exact intel for all 14 Heavenly Books
  const intelAll = createNewGameState('購情報俠');
  intelAll.silver = 10000;
  for (let i = 0; i < BOOKS.length; i++) {
    const res = purchaseBookIntel(intelAll);
    assert.equal(res.ok, true, `expected Beichou intel purchase #${i + 1} to succeed`);
  }
  assert.equal(intelAll.unlockedIntel.length, 14);
  const doneRes = purchaseBookIntel(intelAll);
  assert.equal(doneRes.ok, false);

  // 3. Book Journal relatedNpcNote syncs to live migrated scenes and clears once companion joins
  const expectedBookScenes: Record<string, string> = {
    book_04: 'wuliang_cave',
    book_08: 'huashan_sect',
    book_10: 'jueqing_valley',
  };
  const journalBefore = getBookJournalEntries(gs);
  for (const [bookId, sceneId] of Object.entries(expectedBookScenes)) {
    const entry = journalBefore.find((b) => b.id === bookId)!;
    assert.ok(entry.relatedNpcId, `expected relatedNpcId for ${bookId}`);
    assert.ok(
      getSceneNpcs(sceneId, gs).some((n) => n.id === entry.relatedNpcId),
      `${entry.relatedNpcId} missing from expected scene ${sceneId}`
    );
    assert.ok(
      entry.relatedNpcNote && entry.relatedNpcNote.includes(t(LOCATION_MAP[sceneId].name)),
      `expected ${bookId} relatedNpcNote to mention ${sceneId}, got: ${entry.relatedNpcNote}`
    );
  }
  assert.equal(recruitCompanion(gs, 'duan_yu').ok, true);
  assert.equal(recruitCompanion(gs, 'linghu_chong').ok, true);
  assert.equal(recruitCompanion(gs, 'yang_guo').ok, true);
  const journalInParty = getBookJournalEntries(gs);
  for (const bookId of Object.keys(expectedBookScenes)) {
    const entry = journalInParty.find((b) => b.id === bookId)!;
    assert.equal(entry.relatedNpcNote, null, `expected ${bookId} relatedNpcNote cleared in party`);
  }

  // 4. Both locales keep book_10 rumor/intel, book_04 hint, and Beichou Gaochang lines free of stale text
  const prevLang = getLang();
  try {
    setLang('zh-Hant');
    const zhRumor10 = t('book.book_10.rumor');
    const zhIntel10 = t('book.book_10.intel');
    const zhHint04 = t('book.book_04.hint');
    assert.equal(zhRumor10.includes('神鵰大俠與白衣佳人正在谷中'), false);
    assert.equal(/楊過|小龍女|金輪法王|斷腸草|劍冢/.test(zhRumor10), false);
    assert.ok(zhRumor10.includes('西南') && zhRumor10.includes('奇毒'));
    assert.equal(zhIntel10.includes('助楊過、小龍女擊退金輪法王'), false);
    assert.ok(
      zhIntel10.includes('助小龍女擊退金輪法王') &&
        zhIntel10.includes('斷腸草') &&
        zhIntel10.includes('神鵰劍冢')
    );
    assert.equal(zhHint04.includes('喬峰'), false);

    setLang('en');
    const enRumor10 = t('book.book_10.rumor');
    const enIntel10 = t('book.book_10.intel');
    const enHint04 = t('book.book_04.hint');
    assert.equal(/Yang Guo|Xiaolongnü|Jinlun|Heartbreak Grass|sword tomb/i.test(enRumor10), false);
    assert.ok(enRumor10.includes('Southwest') && enRumor10.includes('poisoned'));
    assert.equal(enIntel10.includes('help Yang Guo and Xiaolongnü defeat'), false);
    assert.ok(
      enIntel10.includes('help Xiaolongnü repel Jinlun Fawang') &&
        enIntel10.includes('Heartbreak Grass') &&
        enIntel10.includes('Condor Sword Tomb') &&
        enIntel10.includes('Dark Iron Swordplay Manual')
    );
    assert.equal(enHint04.includes('Qiao Feng'), false);
  } finally {
    setLang(prevLang);
  }
});

test('fuwei_event separates extort and rescue outcomes, locks chest on extort, migrates legacy saves, and aligns opt_5 morality label', () => {
  const runFuwei = (
    state: ReturnType<typeof createNewGameState>,
    choiceLabel?: string
  ): string[] => {
    let dlg: DialogueShowOptions | null = null;
    const lines: string[] = [];
    const runner = new EventRunner({
      showDialogue: (opts) => {
        dlg = opts;
      },
      showToast: () => {},
      startBattle: () => {},
      openEnding: () => {},
      onStateChange: () => {},
    });
    runner.run(EVENTS.fuwei_event, state);
    let guard = 0;
    while (dlg && guard++ < 10) {
      const cur: DialogueShowOptions = dlg;
      dlg = null;
      if (cur.choices && cur.choices.length > 0) {
        if (!choiceLabel) break;
        const opt = cur.choices.find((c) => c.label === choiceLabel);
        assert.ok(opt, `expected choice ${choiceLabel}`);
        opt.onSelect();
      } else {
        lines.push(cur.text);
        if (cur.onAdvance) cur.onAdvance();
      }
    }
    return lines;
  };

  const fuweiChest = SCENES.fuwei_agency.chests.find((c) => c.id === 'chest_fuwei_bixie')!;

  // 1. Extortion path deducts 8 morality, grants manual_bixie, sets fuwei_extorted (NOT fuwei_done),
  //    keeps chest locked, and plays post-extort line on subsequent talks
  const extortGs = createNewGameState('惡客俠');
  extortGs.morality = 50;
  const extortLines = runFuwei(extortGs, 'ev.fuwei_event.opt_6');
  assert.equal(extortGs.morality, 42);
  assert.equal(getItemQty(extortGs, 'manual_bixie'), 1);
  assert.equal(extortGs.flags.fuwei_extorted, true);
  assert.equal(Boolean(extortGs.flags.fuwei_done), false);
  assert.ok(extortLines.includes(t('ev.fuwei_event.line_8')));
  assert.equal(evaluateChestMorality(extortGs, fuweiChest).isLocked, true);

  const afterExtortLines = runFuwei(extortGs);
  assert.deepEqual(afterExtortLines, [t('ev.fuwei_event.after_extort')]);
  assert.equal(
    afterExtortLines.some((l) => l.includes('仗義解圍') || l === t('ev.fuwei_event.line_2')),
    false
  );

  // 2. Rescue path unlocks chest and plays rescue thanks
  const rescueGs = createNewGameState('行俠客');
  rescueGs.flags.fuwei_done = true;
  assert.deepEqual(evaluateChestMorality(rescueGs, fuweiChest), {
    isStealing: false,
    isLocked: false,
    moralityDelta: 0,
    unlockedByOwner: true,
  });
  assert.deepEqual(runFuwei(rescueGs), [t('ev.fuwei_event.line_2')]);

  // 3. opt_5 morality label matches fuwei_bandits.moralityDelta (+2) in both locales
  const prevLang = getLang();
  try {
    setLang('zh-Hant');
    assert.ok(t('ev.fuwei_event.opt_5').includes(`+${BATTLES.fuwei_bandits.moralityDelta}`));
    setLang('en');
    assert.ok(t('ev.fuwei_event.opt_5').includes(`+${BATTLES.fuwei_bandits.moralityDelta}`));
  } finally {
    setLang(prevLang);
  }

  // 4. Legacy save migration: fuwei_done + manual_bixie without chest opened -> fuwei_extorted
  const legacyExtort = createNewGameState('舊檔惡客');
  legacyExtort.flags.fuwei_done = true;
  addItemToInventory(legacyExtort, 'manual_bixie', 1);
  const migratedExtort = deserializeState(serializeState(legacyExtort));
  assert.equal(migratedExtort.flags.fuwei_extorted, true);
  assert.equal(migratedExtort.flags.fuwei_done, false);

  // Legacy rescued save with chest opened (1 copy) stays fuwei_done
  const legacyRescuedOpened = createNewGameState('舊檔大俠');
  legacyRescuedOpened.flags.fuwei_done = true;
  legacyRescuedOpened.openedChests.push('chest_fuwei_bixie');
  addItemToInventory(legacyRescuedOpened, 'manual_bixie', 1);
  const migratedRescuedOpened = deserializeState(serializeState(legacyRescuedOpened));
  assert.equal(migratedRescuedOpened.flags.fuwei_done, true);
  assert.equal(Boolean(migratedRescuedOpened.flags.fuwei_extorted), false);

  // Legacy rescued save with chest unopened (0 copies) stays fuwei_done
  const legacyRescuedUnopened = createNewGameState('舊檔俠士');
  legacyRescuedUnopened.flags.fuwei_done = true;
  const migratedRescuedUnopened = deserializeState(serializeState(legacyRescuedUnopened));
  assert.equal(migratedRescuedUnopened.flags.fuwei_done, true);
  assert.equal(Boolean(migratedRescuedUnopened.flags.fuwei_extorted), false);
});

