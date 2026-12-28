# Screens and overlays

`GameState.mode` is only `overworld` or `scene`. Title, create, ending, battle, dialogue, menu, guide, and scene transitions are session overlays in `src/core/session.ts`. `src/main.ts` builds a `SessionSnapshot` and calls the predicates. Add hotkeys there instead of a new inline flag check.

## Priority

Highest first: `ending` / `title` / `create` → `transition` → `battle` → `dialogue` → `guide` → `menu` → world.

Canvas click still cancels an open dialogue before it reaches battle. `startBattle` clears the event stack, so both are not meant to be active together.

## Gates

| Predicate | Allowed when |
|---|---|
| `canWorldWalk` / `canWorldInteract` | Playing, and not transitioning, in battle, in dialogue, or in the menu. The guide does not block walking. |
| `canOpenMenu` | A game exists, and not in battle or dialogue. Works over the guide and an already open menu. |
| `canToggleAudio` | Same as `canOpenMenu`. `B` still works while the menu or guide is open. |

`isTransitioning` drops walk paths, held directions, and pending interact, and ignores world clicks until the banner midpoint finishes.

## Keys

Dialogue consumes `Esc` (cancel event) and `Space` / `Enter` (advance).

Otherwise:

- `Esc` closes the guide, else closes the menu, else opens the party menu when `canOpenMenu`.
- `C` toggles the party menu. `I` inventory, `J` books, `M` map, `L` save. These require `canOpenMenu`.
- `B` toggles audio when `canToggleAudio`.
- `Space` / `Enter` interact, and movement keys walk, only when `canWorldInteract`.
