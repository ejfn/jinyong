import test from 'node:test';
import assert from 'node:assert/strict';
import { OVERWORLD_SIZE, TILES, WALKABLE_LAND } from '../src/core/constants.ts';
import { LOCATIONS, OVERWORLD_GRID, getLocationInFootprint } from '../src/data/overworld.ts';
import { SCENES } from '../src/data/scenes.ts';
import { BATTLES, EVENTS } from '../src/data/events.ts';
import { ITEMS, BOOKS } from '../src/data/items.ts';
import { SKILLS } from '../src/data/skills.ts';
import { COMPANIONS, ENEMIES } from '../src/data/characters.ts';
import { createNewGameState } from '../src/core/state.ts';
import { dismissCompanion, recruitCompanion } from '../src/systems/progression.ts';
import { EventRunner, evaluateChestMorality, getMoralityRoute, getNextBookRumor } from '../src/systems/quest.ts';
import type { BattleDef, BookTier, CharacterTemplate, ChestOwner, DialogueShowOptions, EventStep, ItemDef, SkillDef } from '../src/types.ts';

const BATTLES_RECORD: Record<string, BattleDef> = BATTLES;
const EVENTS_RECORD: Record<string, EventStep[]> = EVENTS;
const ITEMS_RECORD: Record<string, ItemDef> = ITEMS;
const SKILLS_RECORD: Record<string, SkillDef> = SKILLS;
const ENEMIES_RECORD: Record<string, CharacterTemplate> = ENEMIES;

const VALID_CHEST_OWNERS = new Set<ChestOwner>(['unowned', 'villain', 'cave', 'sect', 'civilian']);

function collectProducedFlags(): Set<string> {
  const flags = new Set<string>();
  const visit = (steps: EventStep[] | undefined): void => {
    if (!steps) return;
    for (const step of steps) {
      switch (step.type) {
        case 'setFlag':
          flags.add(step.flag);
          break;
        case 'choice':
          for (const opt of step.options) visit(opt.actions);
          break;
        case 'checkFlag':
        case 'checkBooks':
        case 'checkMorality':
        case 'checkItem':
        case 'checkParty':
          visit(step.onTrue);
          visit(step.onFalse);
          break;
        case 'spendSilver':
        case 'recruit':
          visit(step.onSuccess);
          visit(step.onFail);
          break;
        default:
          break;
      }
    }
  };
  for (const steps of Object.values(EVENTS_RECORD)) visit(steps);
  for (const b of Object.values(BATTLES_RECORD)) {
    for (const f of b.onVictoryFlags || []) flags.add(f);
  }
  return flags;
}

test('all 28 overworld landmarks are within bounds and linked to valid scenes', () => {
  assert.ok(LOCATIONS.length >= 26);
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

  // Unowned / cave / villain chests never deduct morality
  for (const [sceneId, chestId] of [
    ['tangshi_cave', 'chest_tangshi'],
    ['heimu_cliff', 'chest_heimu'],
    ['shenlong_island', 'chest_shenlong'],
    ['xiaoxiami_home', 'chest_home_starter'],
  ] as const) {
    assert.deepEqual(evaluateChestMorality(gs, findChest(sceneId, chestId)), {
      isStealing: false,
      moralityDelta: 0,
      unlockedByOwner: false,
    });
  }

  // Owned civilian chest: stealing before unlockFlag, exempt after
  const fuweiChest = findChest('fuwei_agency', 'chest_fuwei_bixie');
  assert.deepEqual(evaluateChestMorality(gs, fuweiChest), {
    isStealing: true,
    moralityDelta: -4,
    unlockedByOwner: false,
  });
  gs.flags.fuwei_done = true;
  assert.deepEqual(evaluateChestMorality(gs, fuweiChest), {
    isStealing: false,
    moralityDelta: 0,
    unlockedByOwner: true,
  });

  // Sect chest: stealing initially, exempt via companion (party or roster) or victory flag
  const shaolinChest = findChest('shaolin_temple', 'chest_shaolin');
  assert.deepEqual(evaluateChestMorality(gs, shaolinChest), {
    isStealing: true,
    moralityDelta: -3,
    unlockedByOwner: false,
  });
  assert.equal(recruitCompanion(gs, 'xu_zhu').ok, true);
  assert.deepEqual(evaluateChestMorality(gs, shaolinChest), {
    isStealing: false,
    moralityDelta: 0,
    unlockedByOwner: true,
  });
  assert.equal(dismissCompanion(gs, 'xu_zhu').ok, true);
  assert.deepEqual(evaluateChestMorality(gs, shaolinChest), {
    isStealing: false,
    moralityDelta: 0,
    unlockedByOwner: true,
  });

  const gsFlagOnly = createNewGameState('闯阵侠');
  gsFlagOnly.flags.shaolin_spar_won = true;
  assert.deepEqual(evaluateChestMorality(gsFlagOnly, shaolinChest), {
    isStealing: false,
    moralityDelta: 0,
    unlockedByOwner: true,
  });

  // Inn counter hidden stash: always stealing
  const heluoChest = findChest('heluo_inn', 'chest_heluo');
  assert.deepEqual(evaluateChestMorality(gs, heluoChest), {
    isStealing: true,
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
  }
  assert.deepEqual(Array.from(seenTiers).sort(), ['early', 'late', 'mid']);
});

test('morality routes branch Huashan Summit endgame and book rumors follow tier order', () => {
  assert.equal(getMoralityRoute(75), 'righteous');
  assert.equal(getMoralityRoute(50), 'neutral');
  assert.equal(getMoralityRoute(25), 'evil');

  const runSummit = (morality: number): string[] => {
    const gs = createNewGameState('终局侠');
    gs.morality = morality;
    gs.collectedBooks = BOOKS.map((b) => b.id);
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

  assert.deepEqual(runSummit(75), ['huashan_summit_righteous']);
  assert.deepEqual(runSummit(50), ['huashan_summit_battle']);
  assert.deepEqual(runSummit(25), ['huashan_summit_evil']);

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
  assert.ok(shownText.includes(second.book.name));

  gs.collectedBooks = BOOKS.map((b) => b.id);
  assert.equal(getNextBookRumor(gs), null);
});

test('repeatable Shaolin and Heluo inn donations increase morality', () => {
  const gs = createNewGameState('行善侠');
  gs.morality = 45;
  gs.silver = 200;

  const runChoiceByLabel = (steps: EventStep[], labelMatch: string) => {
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
        const picked = dlg.choices.find((c) => c.label.includes(labelMatch)) || dlg.choices[dlg.choices.length - 1];
        picked.onSelect();
      } else if (dlg.onAdvance) {
        dlg.onAdvance();
      }
    }
  };

  runChoiceByLabel(EVENTS.inn_rest_heluo, '周济');
  assert.equal(gs.morality, 47);
  assert.equal(gs.silver, 160);

  runChoiceByLabel(EVENTS.shaolin_event, '添香油');
  assert.equal(gs.morality, 50);
  assert.equal(gs.silver, 110);
});
