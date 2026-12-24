# AGENTS.md

Guidance for coding agents working in `/home/eric/repos/jinyong`.

## Project Overview

Zero-runtime-dependency TypeScript + Vite clone of **《金庸群侠传》 (Heroes of Jin Yong)**, deployed to GitHub Pages (`dist/`). Supports **繁體中文 (default)**, **简体中文**, and **English**.

## Commands

Run from repo root:

- `npm run dev` — Vite dev server on `http://127.0.0.1:4173`
- `npm run typecheck` — `tsc --noEmit` (strict mode)
- `npm test` — `node --test tests/*.test.ts` (uses Node 24 native type stripping)
- `npm run build` — runs `typecheck` and `vite build` (outputs to `dist/` for GitHub Pages)
- `npm run i18n:hant` — regenerates `src/i18n/zh-hant.ts` from Simplified Chinese keys via OpenCC (`s2twp`)
- `npm run preview` — preview built `dist/` on `http://127.0.0.1:4173`

Always run `npm run typecheck && npm test && npm run build` after non-trivial edits.

## Architecture Map

- `src/types.ts` — Shared types, `ItemDef` discriminated union (`consumable | throwing | weapon | armor | manual | key | book`), and `EventStep` discriminated union.
- `src/core/` — Pure core helpers (`constants.ts`, `rng.ts`, `iso.ts`, `state.ts`, `audio.ts`).
- `src/data/` — Declarative game tables (`skills.ts`, `items.ts`, `characters.ts`, `overworld.ts`, `scenes.ts`, `events.ts`).
- `src/systems/` — Headless gameplay logic (`progression.ts`, `battle.ts`, `quest.ts`). Keep DOM access out of `core/`, `data/`, and `systems/` so tests run directly in Node.
- `src/i18n/` — Zero-runtime-dep internationalization (`index.ts`, `en.ts`, `zh-hant.ts`); defaults to `zh-Hant` (繁體中文).
- `src/render/` — Canvas isometric renderer (`tiles.ts`, `sprites.ts`, `effects.ts`, `renderer.ts`) and procedural SVG portraits.
- `src/ui/` — DOM UI modules (`dom.ts`, `hud.ts`, `dialogue.ts`, `menus.ts`, `battleUI.ts`).
- `src/main.ts` — Main loop, keyboard/mouse input, and glue between systems, renderer, and UI.
- `scripts/gen-zh-hant.mjs` — Offline generator (`opencc-js` devDependency) producing `src/i18n/zh-hant.ts`.

## Coding Conventions

- **TypeScript config** (`tsconfig.json`): `strict: true`, `verbatimModuleSyntax: true`, `erasableSyntaxOnly: true`, `allowImportingTsExtensions: true`.
  - Always include `.ts` extensions on relative imports (required by both `tsc` and Node native type stripping in tests).
  - Use `import type` for type-only imports.
  - Only use erasable syntax: no `enum`, no `namespace`, no constructor parameter properties.
  - Do not enable `noUncheckedIndexedAccess` (grid indexing assumes valid bounds after checks).
- **Avoid `any`**: Keep `src/` free of `any`. If truly unavoidable, annotate with `// TODO(types)`.
- **Data tables**: Type with `satisfies Record<string, XDef>` rather than `as const` (state/instances may mutate). Derive key unions from data where useful (e.g. `SkillId`, `ItemId`, `BattleId`, `EventId`).
- **Exhaustive unions**: Keep the exhaustive `default: { const _never: never = step; void _never; }` branch in `EventRunner.next` (`src/systems/quest.ts`) when adding new `EventStep` variants.
- **DOM access**: Use `byId<T>('id')` from `src/ui/dom.ts` instead of raw `document.getElementById`. Handle nullable `getContext('2d')` explicitly.

## Runtime & Deployment Constraints

- Keep zero third-party `npm` runtime dependencies (`dependencies` empty); build/dev tools belong in `devDependencies`.
- Web fonts (e.g. Google Fonts `LXGW WenKai TC`) are allowed in `index.html` with graceful local serif/kaiti fallbacks in `styles.css`.
- Keep `localStorage` access wrapped in `src/core/state.ts` (`storageGet`/`storageSet`/`storageRemove`) with its in-memory fallback.
- Wrap Web Audio calls in `try/catch` (`src/core/audio.ts`) and unlock on user interaction.
- Keep save data storing canonical Simplified Chinese source strings so switching languages never breaks saves.

## World & Data Integrity Rules

When adding or modifying locations, scenes, NPCs, chests, items, skills, companions, or battles:

- Keep all cross-referenced IDs valid across `src/data/*.ts`.
- Ensure every overworld landmark in `LOCATIONS` has a `TILES.LANDMARK` tile and matching `SCENES[loc.sceneId]`.
- Ensure every scene has a walkable `spawn` and a `TILES.PORTAL` `exit`.
- Ensure all 14 Heavenly Books (`book_01`–`book_14`) remain obtainable.
- Run `npm test` — `tests/world.test.ts` enforces these invariants automatically.

## Git Hygiene

- `node_modules/` and `dist/` are gitignored; do not commit generated build artifacts.
- Do not add `npm` runtime dependencies without a strong reason.
- **Branch & PR workflow**: Treat `main` as protected (server-side branch protection is unavailable while the repo is private on GitHub Free). Work on a feature branch, open a PR targeting `main`, and wait for the `CI` workflow (`.github/workflows/ci.yml`: `typecheck`, `test`, `build`) to pass before merging.
