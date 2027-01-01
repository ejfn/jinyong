# Event DSL

Scripts are `EventStep` arrays in `src/data/events/*.ts`, assembled by `src/data/events.ts`. `EventRunner.next` in `src/systems/quest.ts` is exhaustive: a new variant must update the runner and the `never` branch.

Authoring uses `EventStep<GameEventIds>`. Typos in `itemId`, `battleId`, `flag`, `locationId`, and `companionId` fail typecheck. `GameState` saves still store plain strings.

## Yields to the UI

These steps return and wait:

- `dialogue` — advances on confirm.
- `choice` — waits for an option.
- `showRumor`, `buyBookIntel`, `showWhereabouts`, `announceSummit` — show dialogue, then continue.
- `startBattle` — **clears the stack**. Steps after it never run. Put rewards on the battle (`onVictoryFlags`, drops) or in a later NPC visit.
- `openEnding` — clears the stack and opens the ending.

Every other step runs immediately and continues.

## Speaker resolution

`resolveSpeakerVisual` order:

1. `companionId` in `COMPANIONS`
2. `enemyProfile` in `ENEMIES`
3. `profile` in `NPC_PROFILES`
4. `profile` in `ENEMIES`
5. `speaker`, or the hero name key

Set `speaker` to an i18n key even when a profile supplies the portrait.

## Steps

| Step | Effect |
|---|---|
| `dialogue` | Show `text`. Optional `speaker`, `profile`, `companionId`, `enemyProfile`. |
| `choice` | Options run `actions`. `repeat` requeues the choice unless the option sets `exitLoop`. `showSilver` appends current silver to the prompt. |
| `checkFlag` | `flags[flag]` truthy → `onTrue`, else `onFalse`. |
| `checkBooks` | `collectedBooks.length >= count` (default 14). |
| `checkMorality` | `op: 'lt'` compares `<`; default is `>=`. |
| `checkItem` | Inventory has `itemId` at `qty` (default 1). |
| `checkParty` | Companion is in the active party. |
| `checkSparringGate` | Branches `onAllowed` / `onTooWeak` / `onTooStrong`. |
| `spendSilver` | Deducts on success, then `onSuccess` or `onFail`. |
| `giveItem` / `removeItem` | Inventory change plus toast. Books played as a book SFX when the item type is `book`. |
| `giveBook` | Grants the book item id and a Heavenly Book toast. |
| `changeMorality` | Adds `delta` and toasts. |
| `setFlag` | Sets `flags[flag]` (default `true`). Register the id in `src/data/flags.ts`. |
| `recruit` | `recruitCompanion`; toast and `onSuccess` / `onFail`. |
| `dismiss` | `dismissCompanion`; toast if the companion was in the party. |
| `healParty` | Full party heal. |
| `giveBoat` | Sets `hasBoat` and grants sailing. |
| `unlockLocation` | Appends `locationId` to `discoveredLocations` once. |
| `toast` | Toast only. |
| `startBattle` | Ends the event and starts `battleId`. |
| `showRumor` | Next uncollected book rumor. |
| `buyBookIntel` | Spends silver for the next locked intel of `tier`. |
| `showWhereabouts` | Migrated NPC summary. |
| `announceSummit` | Formats `textTemplate` with `{bosses}` for `battleId`. |
| `openEnding` | Ending screen. |

## Flag naming

`nanxian_met`, `book_NN_done`, `*_spar_won`, `*_trial_won`, `recruited_*`, `*_done`. See `docs/flags.md`.
