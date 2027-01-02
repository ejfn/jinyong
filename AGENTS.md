# AGENTS.md

Guidance for coding agents working in `/home/eric/repos/jinyong`.

## Project Overview

Zero-runtime-dependency TypeScript + Vite clone of **《金庸群侠传》 (Heroes of Jin Yong)**, deployed to Cloudflare Workers (`dist/`). Supports **繁體中文 (default)** and **English**.

## Commands

Run from repo root:

- `npm run dev` — Vite dev server on `http://127.0.0.1:4173`
- `npm run typecheck` — `tsc --noEmit` (strict mode)
- `npm test` — `node --test tests/*.test.ts` (uses Node 24 native type stripping)
- `npm run build` — runs `typecheck` and `vite build` (outputs to `dist/` for Cloudflare Workers)
- `npm run build:bundle` — runs `vite build` only (used by workflows after `typecheck` or during deployment)
- `npm run preview` — preview built `dist/` on `http://127.0.0.1:4173`

Always run `npm run typecheck && npm test && npm run build` after non-trivial edits.

## Architecture Map

- `src/types.ts` — Shared types, `ItemDef` discriminated union (`consumable | throwing | weapon | armor | manual | key | book`), and `EventStep` discriminated union.
- `src/config/balance.ts` — Centralized progression curves, combat multipliers, sparring gates, fast-travel fees, and summit boss pool configs.
- `src/core/` — Pure core helpers (`constants.ts`, `rng.ts`, `iso.ts`, `state.ts`, `audio.ts`).
- `src/data/` — Declarative game tables (`skills.ts`, `items.ts`, `characters.ts`, `overworld.ts`, `scenes.ts`, `flags.ts`). `events.ts` is a barrel over `src/data/events/` (`battles.ts`, `home.ts`, `nanxian.ts`, `inns.ts`, `recruit.ts`, `sects.ts`, `books.ts`, `summit.ts`, `landmarks.ts`, `trials.ts`).
- `src/systems/` — Headless gameplay logic (`progression.ts`, `battle.ts`, `quest.ts`, `travel.ts`, `npcMigration.ts`). Keep DOM access out of `core/`, `data/`, and `systems/` so tests run directly in Node.
- `src/i18n/` — Zero-runtime-dep internationalization (`index.ts`, `zh-hant.ts`, and `en.ts` aggregating `en-ui.ts` / `en-data-a.ts` / `en-data-b.ts` / `en-events.ts`); all code/data keys are decoupled ASCII identifiers (`^[a-z0-9._-]+$`), never display text; defaults to `zh-Hant` (繁體中文).
- `src/render/` — Canvas isometric renderer (`tiles.ts`, `sprites.ts`, `effects.ts`, `renderer.ts`, `landmarkMeta.ts`) and procedural SVG portraits.
- `src/ui/` — DOM UI modules (`dom.ts`, `hud.ts`, `dialogue.ts`, `menus.ts`, `battleUI.ts`). `menus.ts` is the shell; tab bodies live in `src/ui/menus/`.
- `src/core/session.ts` — Overlay priority and input gates (`canWorldWalk`, `canOpenMenu`, `canToggleAudio`).
- `src/main.ts` — Main loop, keyboard/mouse input, and glue between systems, renderer, and UI. Build a `SessionSnapshot` and use the session predicates for new hotkeys.

## Coding Conventions

- **TypeScript config** (`tsconfig.json`): `strict: true`, `verbatimModuleSyntax: true`, `erasableSyntaxOnly: true`, `allowImportingTsExtensions: true`.
  - Always include `.ts` extensions on relative imports (required by both `tsc` and Node native type stripping in tests).
  - Use `import type` for type-only imports.
  - Only use erasable syntax: no `enum`, no `namespace`, no constructor parameter properties.
  - Do not enable `noUncheckedIndexedAccess` (grid indexing assumes valid bounds after checks).
- **Avoid `any`**: Keep `src/` free of `any`. If truly unavoidable, annotate with `// TODO(types)`.
- **Data tables**: Type with `satisfies Record<string, XDef>` rather than `as const` (state/instances may mutate). Derive key unions from data where useful (e.g. `SkillId`, `ItemId`, `BattleId`, `EventId`).
- **Exhaustive unions**: Keep the exhaustive `default: { const _never: never = step; void _never; }` branch in `EventRunner.next` (`src/systems/quest.ts`) when adding new `EventStep` variants.
- **Authoring IDs**: New events use `EventStep<GameEventIds>` (`ItemId`, `BattleId`, `FlagId`, `LocationId`, `CompanionId`). Register new flags in `src/data/flags.ts`. Leave `GameState` save fields as `string`.
- **DOM access**: Use `byId<T>('id')` from `src/ui/dom.ts` instead of raw `document.getElementById`. Handle nullable `getContext('2d')` explicitly.

## Runtime & Deployment Constraints

- Keep zero third-party `npm` runtime dependencies (`dependencies` empty); build/dev tools belong in `devDependencies`.
- Web fonts (e.g. Google Fonts `LXGW WenKai TC`) are allowed in `index.html` with graceful local serif/kaiti fallbacks in `styles.css`.
- Keep `localStorage` access wrapped in `src/core/state.ts` (`storageGet`/`storageSet`/`storageRemove`) with its in-memory fallback.
- Wrap Web Audio calls in `try/catch` (`src/core/audio.ts`) and unlock on user interaction.
- Never store static display text in saves (`serializeState` strips character `name` and `title` so saves only store immutable ASCII `id`s plus custom `playerName`; `deserializeState` hydrates display keys by `id` and migrates legacy saves once).

## World & Data Integrity Rules

When adding or modifying locations, scenes, NPCs, chests, items, skills, companions, or battles:

- Keep all cross-referenced IDs valid across `src/data/*.ts`.
- Ensure every skill in `SKILLS` declares either a 1:1 obtainable `manualId` or explicit `innateOnly: true` + `innateScope` (`character` / `sect` / `enemy`) with an active carrier (no orphan skill IDs), and every recruitable companion's starting skill has an obtainable manual.
- Ensure every overworld landmark in `LOCATIONS` has a `TILES.LANDMARK` tile and matching `SCENES[loc.sceneId]`.
- Ensure every scene has a walkable `spawn` and a `TILES.PORTAL` `exit`.
- Ensure all 14 Heavenly Books (`book_01`–`book_14`) remain obtainable.
- Keep all i18n keys as pure ASCII identifiers (`^[a-z0-9._-]+$`) decoupled from display text, and keep `src/i18n/zh-hant.ts` and `src/i18n/en-*.ts` aligned with the Localization Style Guide below.
- Run `npm test` — `tests/world.test.ts` and `tests/i18n.test.ts` enforce these invariants automatically.

## Localization Style Guide (`en` & `zh-Hant`)

- **Respect the published translations**: For the 14 Jin Yong novels, follow the official English editions (Anna Holmwood, Gigi Chang, Shelly Bryant, Olivia Mok, John Minford, Graham Earnshaw). Never rename a book title. Keep weapons named in those titles as published (`Heaven Sword`, `Dragon Sabre`, `Golden Snake Sword`, `Mandarin Duck Blades`). Martial arts, manuals, and famous weapons that already exist in the novels stay as they are unless the user explicitly asks to change them. Do not invent new English names, and do not "improve" a fluent existing translation.
- **Idiomatic English dialogue**: Player-facing dialogue, rumours, and hints must read as natural English a player can understand. Prefer short spoken sentences over translationese. Judge each string on its own; do not apply one-size-fits-all pinyin or blanket term swaps.
- **Leave unimportant hard translations blank**: If a line is flavour, poetry, or explanatory copy and a natural English rendering is not available, omit that phrase or leave it blank. Do not force a literal gloss that English readers cannot understand. Do not leave Hanzi in English UI strings. Core names, UI labels, and gameplay text still need readable English.
- **Unify game-data terms**: Anything that refers to game data must use the same labels as the UI. English: `HP`, `MP`, `Attack`, `Defense`, `Speed`, `Stamina`, `Aptitude`, `Medicine`, `Morality`, `Gold` (compact battle HUD and gear-delta chips use `ATK` / `DEF` / `SPD`, matching Chinese `攻` / `防` / `速`). Do not mix `Vitality` / `Internal Energy` / `Qinggong` / `mana` / `silver` into stat, bonus, cost, or restore text. Chinese stays `氣血` / `內力` / `攻擊` / `防禦` / `輕功` / `體力` / `資質` / `醫術` / `道德` / `銀兩`. Skill, item, and manual names in dialogue must match the data tables.
- **UI labels follow gaming conventions (not literal translation)**: Prefer standard RPG wording over word-for-word glosses (e.g. `Start Training` / `開始修煉` instead of `Set Manual`; `Key Items` for `信物`; `Gear` tab vs `Equip` button; `Ship Pass` / `Needs Ship` instead of `Ship Deed`; `Learned Arts` for the skill list vs `Mastered (Max Lv.)` for maxed skills; `equipped` instead of `donned`). Do not reuse a single i18n key for different grammatical roles (tab noun vs action verb).
- **Game terms**: This is a game. Other consistent terms: British **`Sabre`** for `刀` except where a published book title uses `Blade`/`Sabre`; `Ship Pass`; `Key Items`; `Sparring`; `Hidden Weapons`; `Alignment` for `內力屬性` (while `內力` stays `MP`); `Sect` (`派`/`門`), `Cult` (`明教`/`日月神教`), `Clan` (`丐幫`), `Escort Agency` (`鏢局`); `Xiaolongnü` with `ü`; lowercase loanwords `jianghu`, `wulin`, `qinggong` in prose.
- **Traditional Chinese (`zh-Hant`) Conventions**: Author `src/i18n/zh-hant.ts` directly in Taiwan Yuan-Liou Traditional Chinese (`慕容復`, `令狐沖`, `乾坤`, `聖堂金鑰`, `萬里獨行`, `軟猬甲`, `存檔代碼`, `射鵰`/`神鵰`).

## Art & Asset Guidelines

When generating, redrawing, or replacing portraits, character sprites, landmarks, or ground tiles:

- **Visual Benchmarks & Contrast**: Match the hand-painted classical wuxia quality and strong figure-ground pop of `jinshe_cave.png` (warm ochre rock + dark cavern) and `jueqing_valley.png` (deep moody ink cliffs + crisp white mist + vivid accents). Avoid both flat cartoon cel-shading and muted low-saturation grey-green drawings that blend into grass. Always separate subject hue/value clearly from its primary ground (grass, snow, or brown inn floorboards).
- **Focal Features, Compact Proportions & Token Economy**:
  - Give each sprite **1–3 oversized, unmistakable focal features** that dominate the silhouette at 50–112px mobile scale (avoid burying key props in tiny rocks, twigs, or fabric clutter). Keep image prompts concise to improve clarity and save generation tokens.
  - Keep houses and caves **compact and grounded** (`height ≈ 0.75–0.90 × width` with a solid isometric footprint); let dramatic peaks, cliffs, and volcanoes (`heimu_cliff`, `leigu_mountain`, `binghuo_island`, `motian_cliff`, `wudang_mountain`, `huashan_sect`) keep taller imposing silhouettes with soft organic bases.
  - Character sprites (`src/assets/characters/*.png`) use unified **2.5–3 head cute wuxia chibi** proportions matching their corresponding `src/assets/portraits/*.jpg` portrait and Jin Yong novel attire/weapons.
- **Image Generation Quota Hygiene (`image-generator` / Nano Banana)**:
  - Invoke `image-generator` **strictly sequentially** (1 call at a time, 1 generation per subagent call — no extra self-retry framing tweaks when the image is already usable) to avoid HTTP 503 bursts and conserve quota.
  - Note that Nano Banana uses a separate image-gen quota pool (not Antigravity's main reasoning model limit).
  - On HTTP 429 (`RESOURCE_EXHAUSTED`), stop calling `image-generator` immediately and fall back to `scripts/art/generate_image_fallback.py --env-file /home/eric/repos/jinyong/.env` (with `BypassSandbox: true`; use dedicated `GCP_IMAGE_API_KEY` so coding CLIs don't auto-detect it, see `.env.example`; never print or commit keys). If fallback credentials are not configured (exit code `2`), wrap and commit completed assets cleanly and stop.
- **Building Orientation**:
  - All houses, sect gates, halls, and caves must **face South (坐北朝南)** — front entrance facing down-left in the isometric grid.
  - Exception: the two roadside inns (`heluo_inn`, `yuelai_inn`) **face East toward the East Sea (面朝大海)** — front entrance facing down-right.
- **Resolutions & Formats (2× Retina)**:
  - Portraits (`src/assets/portraits/*.jpg`): `128×128` JPEG (quality 88).
  - Character sprites (`src/assets/characters/*.png`): 8-bit RGBA PNG, `height = 136px` (matching `hero.png`), tight-cropped from flat `#FF00FF` magenta background with edge despill.
  - Landmarks (`src/assets/landmarks/*.png`): 8-bit RGBA PNG, `max_dim = 320px`, tight-cropped from flat `#FF00FF` magenta background with edge despill; keep 100% unique sprite keys across all `LOCATIONS` and calibrate `LANDMARK_SPRITE_METRICS` plaque clearance (`labelOffsetY >= drawH - baseOffsetY + 12`).
  - Ground tiles (`src/assets/tiles/*.jpg`): `192×192` JPEG (quality 88), flat top-down even lighting, seamless via toroidal cross-fade blending (never 4-way mirror flipping / kaleidoscope patterns).
- **Verification**: Visually inspect every cutout and 2×2 tile preview before committing, and run `npm test` (`tests/world.test.ts` enforces RGBA PNG format, landmark uniqueness, and plaque clearance).

## Where code goes

| Change | Put it in |
|---|---|
| Number tweak | `src/config/balance.ts` |
| New item, skill, NPC, location | `src/data/*` plus both i18n tables |
| Quest logic | `EventStep` data under `src/data/events/`, not `main.ts` |
| New story flag | `src/data/flags.ts`, then the event or battle that sets it |
| Combat rule | `src/systems/battle.ts` |
| Party or inventory rule | `src/systems/progression.ts` |
| NPC moves over time | `src/systems/npcMigration.ts` |
| Keyboard, pointer, scene enter | `src/main.ts`, gated by `src/core/session.ts` |
| Menu tab body | `src/ui/menus/<tab>.ts` |

Content recipes, the event DSL, the flag table, and overlay gates: `docs/add-content.md`, `docs/event-dsl.md`, `docs/flags.md`, `docs/modes.md`.

## Git Hygiene

- `node_modules/` and `dist/` are gitignored; do not commit generated build artifacts.
- Do not add `npm` runtime dependencies without a strong reason.
- **Branch & PR workflow**: Treat `main` as protected (server-side branch protection is unavailable while the repo is private on GitHub Free). Before branching, pushing, or opening a PR, run `git fetch origin --prune`, check `gh pr list --state open`, and confirm whether prior PRs have merged (`gh pr view <num> --json state,mergedAt`) so branches stay rebased on the latest `origin/main`. After opening/updating a PR, verify `mergeable`/`mergeStateStatus` and wait for the `PR` workflow (`.github/workflows/pr.yml`: `typecheck`, `test`, `build:bundle`) to pass before merging.
