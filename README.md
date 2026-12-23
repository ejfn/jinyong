# 金庸群侠传 · 网页重制版

A browser-based isometric wuxia RPG clone of the 1996 classic **《金庸群侠传》 (Heroes of Jin Yong)**, built with **TypeScript**, **Vite**, HTML5 Canvas, and Web Audio API. Zero runtime dependencies.

It builds both as a standard web app (`dist/`) and as a self-contained single-file HTML bundle (`dist/jinyong-canvas.html`) ready for offline play or **Google Gemini Canvas**.

## Features

- **Isometric Jianghu World**: 80×80 overworld spanning Central Plains, Northern Snowfields, Western Desert, Southwest Mountains, and East Sea islands (accessible by boat after obtaining the `船契` at `南贤居`).
- **28 Interactive Locations**: Towns, sects, inns, caves, and islands with chests, portals, NPCs, live minimap, and fast travel.
- **14 Heavenly Books Questline**: Collect all 14 books (`飞雪连天射白鹿，笑书神侠倚碧鸳`) and reach `华山圣堂` for the `华山论剑` finale.
- **Character Progression & Companions**:
  - Randomizable starter stats for `小虾米` (`资质 < 45` unlocks `左右互搏` double-strikes via `周伯通`; higher `资质` speeds up manual training).
  - **12 recruitable companions** (including `胡斐`, `段誉`, `令狐冲`, `张无忌`, `郭靖`, `黄蓉`, `杨过`, `小龙女`, `虚竹`, `程灵素`, `田伯光`, and `王语嫣` with her `+15% ATK/+15% DEF` party aura).
  - **36+ martial arts** with Lv.1–Lv.10 cultivation (including **`野球拳`**, jumping from Lv.9 = `160` to Lv.10 = `950`).
- **Tactical Turn-Based Combat**: 16×16 isometric arenas, `轻功`-ordered turn queue, A* pathfinding, AoE previews (`single`, `line`, `cross`, `diamond`, `self_aoe`), poison/antidotes, throwing weapons, AI opponents, and optional auto-battle.
- **Procedural Audio & Persistence**: Pentatonic Web Audio BGM/SFX plus 3 manual save slots, autosave, and JSON export/import (with safe in-memory fallback when `localStorage` is restricted in sandboxed iframes).

## Getting Started

Requires Node.js 24+ (used for native TypeScript test execution via `node --test`).

```bash
npm install
npm run dev       # Vite dev server at http://127.0.0.1:4173
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server at `http://127.0.0.1:4173` |
| `npm run typecheck` | Run strict TypeScript check (`tsc --noEmit`) |
| `npm test` | Run unit and world-integrity tests (`node --test tests/*.test.ts`) |
| `npm run build` | Typecheck, build `dist/`, and build single-file `dist/jinyong-canvas.html` |
| `npm run preview` | Preview the production build at `http://127.0.0.1:4173` |

## Gemini Canvas Single-File Bundle

Running `npm run build` outputs a standalone, inline HTML file at:

```text
dist/jinyong-canvas.html
```

It has no external scripts, stylesheets, or CDN dependencies and can be opened directly in a browser or pasted/uploaded into Google Gemini Canvas.

## Controls

- **Move**: Click ground tiles (A* pathfinding) or use `WASD` / Arrow keys
- **Interact**: Click an NPC/chest or press `Space` / `Enter`
- **Shortcuts**: `C` / `Esc` Menu · `I` Inventory · `J` 14 Heavenly Books · `M` World Map · `B` Mute/Unmute audio
