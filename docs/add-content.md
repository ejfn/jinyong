# Add content

Checklists for agents. After any content change run `npm test`. World and i18n tests reject broken cross-references.

Import events from `src/data/events.ts`. Put new scripts in the matching file under `src/data/events/`.

## New location

1. Add a `LocationDef` to `LOCATION_DATA` in `src/data/overworld.ts` (literal `id` becomes `LocationId`).
2. Place a `TILES.LANDMARK` tile and a walkable approach on the overworld grid.
3. Add `SCENES[loc.sceneId]` in `src/data/scenes.ts`: walkable `spawn`, `TILES.PORTAL` `exit`.
4. Add zh-Hant and English strings for `loc.<id>.name` and the region key.
5. Add a unique landmark PNG and `LANDMARK_SPRITE_METRICS` entry. Plaque clearance: `labelOffsetY >= drawH - baseOffsetY + 12`.
6. `npm test`.

## New NPC / event

1. Place an `NpcDef` in the scene. `eventId` must exist on `EVENTS`.
2. Add the script to the matching `src/data/events/*.ts` fragment (`home`, `nanxian`, `inns`, `recruit`, `sects`, `books`, `summit`, `landmarks`, `trials`).
3. Use typed IDs: `FlagId`, `ItemId`, `BattleId`, `LocationId`, `CompanionId`. Register any new flag in `src/data/flags.ts` before using it.
4. Add i18n keys in `src/i18n/zh-hant.ts` and the matching `src/i18n/en-*.ts` file. New keys use intent names (`ev.nanxian_talk.gift_boat`), not `line_N`.
5. If the NPC moves later, add a stage to `NPC_MIGRATION_RULES` in `src/systems/npcMigration.ts`.
6. `npm test`.

## New skill / manual

1. Add the skill in `src/data/skills.ts` with either a 1:1 obtainable `manualId` or `innateOnly: true` plus `innateScope` and a living carrier.
2. Add the manual (and any weapon synergy) in `src/data/items.ts`.
3. Give an obtain path: chest, battle `firstClearDrops`, or an event `giveItem`.
4. Add i18n for the skill and item names and descriptions.
5. `npm test`.

## New companion

1. Add the template in `COMPANIONS` (`src/data/characters.ts`). Starting skills need obtainable manuals.
2. Add a recruit event that calls `recruit` and sets `recruited_<id>` in `FLAGS`.
3. Place or migrate the NPC so the event is reachable.
4. Add portrait, sprite, and i18n name/title keys.
5. `npm test`.
