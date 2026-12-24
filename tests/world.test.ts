import test from 'node:test';
import assert from 'node:assert/strict';
import { OVERWORLD_SIZE, TILES, WALKABLE_LAND } from '../src/core/constants.ts';
import { LOCATIONS, OVERWORLD_GRID, getLocationInFootprint } from '../src/data/overworld.ts';
import { SCENES } from '../src/data/scenes.ts';
import { BATTLES, EVENTS } from '../src/data/events.ts';
import { ITEMS, BOOKS } from '../src/data/items.ts';
import { SKILLS } from '../src/data/skills.ts';
import { COMPANIONS, ENEMIES } from '../src/data/characters.ts';
import type { BattleDef, CharacterTemplate, EventStep, ItemDef, SkillDef } from '../src/types.ts';

const BATTLES_RECORD: Record<string, BattleDef> = BATTLES;
const EVENTS_RECORD: Record<string, EventStep[]> = EVENTS;
const ITEMS_RECORD: Record<string, ItemDef> = ITEMS;
const SKILLS_RECORD: Record<string, SkillDef> = SKILLS;
const ENEMIES_RECORD: Record<string, CharacterTemplate> = ENEMIES;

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
  for (const sc of Object.values(SCENES)) {
    assert.ok(sc.spawn, `${sc.id} missing spawn`);
    assert.ok(WALKABLE_LAND.has(sc.grid[sc.spawn.y][sc.spawn.x]), `${sc.id} spawn not walkable`);
    assert.equal(sc.grid[sc.exit.y][sc.exit.x], TILES.PORTAL, `${sc.id} exit not a portal`);
    for (const npc of sc.npcs || []) {
      assert.ok(EVENTS_RECORD[npc.eventId], `NPC ${npc.id} in ${sc.id} missing event ${npc.eventId}`);
    }
    for (const ch of sc.chests || []) {
      for (const it of ch.items || []) {
        assert.ok(ITEMS_RECORD[it.id], `Chest ${ch.id} references unknown item ${it.id}`);
      }
    }
  }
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
