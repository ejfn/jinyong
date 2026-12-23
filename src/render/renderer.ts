import type {
  BattleState,
  BattleUnit,
  Coord,
  Facing,
  GameState,
  ItemDef,
  SceneDef,
  SkillDef,
  SpriteSpec,
} from '../types.ts';
import { OVERWORLD_SIZE, TILES } from '../core/constants.ts';
import { tileToScreen, screenToTile, tileKey, getAffectedTiles, manhattan } from '../core/iso.ts';
import { drawIsoTile, drawChest, drawTileOverlay } from './tiles.ts';
import { drawCharacterSprite } from './sprites.ts';
import { EffectsManager } from './effects.ts';
import { OVERWORLD_GRID, LOCATIONS, getLocationAt } from '../data/overworld.ts';
import { COMPANIONS, ENEMIES, NPC_PROFILES } from '../data/characters.ts';
import { SKILLS } from '../data/skills.ts';
import { ITEMS } from '../data/items.ts';
import { getActiveUnit, getReachableForActive } from '../systems/battle.ts';

const SKILLS_RECORD: Record<string, SkillDef> = SKILLS;
const ITEMS_RECORD: Record<string, ItemDef> = ITEMS;
const COMPANIONS_RECORD: Record<string, { sprite?: SpriteSpec }> = COMPANIONS;
const ENEMIES_RECORD: Record<string, { sprite?: SpriteSpec }> = ENEMIES;
const NPC_PROFILES_RECORD: Record<string, { sprite: SpriteSpec }> = NPC_PROFILES;

const MINIMAP_COLORS: Record<number, string> = {
  [TILES.GRASS]: '#5c8244',
  [TILES.FLOWER]: '#7fa360',
  [TILES.ROAD]: '#b89a6e',
  [TILES.FOREST]: '#35592b',
  [TILES.BAMBOO]: '#3e6e3e',
  [TILES.MOUNTAIN]: '#6e665a',
  [TILES.SNOW]: '#d2e0ea',
  [TILES.DESERT]: '#cba464',
  [TILES.WATER]: '#2c7199',
  [TILES.DEEP_WATER]: '#1c4666',
  [TILES.BRIDGE]: '#8c6236',
  [TILES.DOCK]: '#a67b4d',
  [TILES.LANDMARK]: '#f4d27a',
};

type RenderWorldState = {
  mode: 'overworld' | 'scene';
  overworldPos: Coord;
  scenePos?: Coord;
  facing: Facing;
  collectedBooks: string[];
  openedChests?: string[];
  party: { id: string; name: string; sprite?: SpriteSpec }[];
};

export class GameRenderer {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  minimapCanvas: HTMLCanvasElement | null;
  minimapCtx: CanvasRenderingContext2D | null;
  effects: EffectsManager;
  camX: number;
  camY: number;
  width: number;
  height: number;
  dpr: number;

  constructor(canvas: HTMLCanvasElement, minimapCanvas: HTMLCanvasElement | null, effects: EffectsManager) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Unable to obtain 2D canvas context');
    this.ctx = ctx;
    this.minimapCanvas = minimapCanvas;
    this.minimapCtx = minimapCanvas ? minimapCanvas.getContext('2d') : null;
    this.effects = effects;
    this.camX = 0;
    this.camY = 0;
    this.width = 800;
    this.height = 600;
    this.dpr = 1;
    this.resize();
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(320, rect.width || window.innerWidth);
    this.height = Math.max(240, rect.height || window.innerHeight);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
  }

  getCameraTarget(targetX: number, targetY: number): Coord {
    const pos = tileToScreen(targetX, targetY);
    return { x: pos.sx, y: pos.sy };
  }

  snapCamera(tx: number, ty: number): void {
    const p = tileToScreen(tx, ty);
    this.camX = p.sx;
    this.camY = p.sy;
  }

  updateCamera(tx: number, ty: number, dt: number): void {
    const p = tileToScreen(tx, ty);
    const lerp = Math.min(1, dt * 0.0085);
    this.camX += (p.sx - this.camX) * lerp;
    this.camY += (p.sy - this.camY) * lerp;
  }

  screenPointToTile(clientX: number, clientY: number): Coord {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left - this.width / 2 + this.camX;
    const sy = clientY - rect.top - this.height / 2 + this.camY;
    return screenToTile(sx, sy);
  }

  tileToCanvasPoint(tx: number, ty: number): Coord {
    const p = tileToScreen(tx, ty);
    return {
      x: p.sx - this.camX + this.width / 2,
      y: p.sy - this.camY + this.height / 2,
    };
  }

  renderWorld(
    ctx: CanvasRenderingContext2D,
    state: RenderWorldState,
    scene: SceneDef | null,
    hoverTile: Coord | null,
    time: number,
    isMoving: boolean
  ): void {
    const isOverworld = state.mode === 'overworld' || !scene;
    const grid = isOverworld ? OVERWORLD_GRID : scene.grid;
    const w = isOverworld ? OVERWORLD_SIZE : scene.width;
    const h = isOverworld ? OVERWORLD_SIZE : scene.height;
    const playerPos = isOverworld ? state.overworldPos : state.scenePos || scene.spawn;

    const viewRadX = Math.ceil(this.width / 56) + 4;
    const viewRadY = Math.ceil(this.height / 26) + 6;
    const minSum = playerPos.x + playerPos.y - viewRadY;
    const maxSum = playerPos.x + playerPos.y + viewRadY;

    const entitiesByKey = new Map<string, ((sx: number, sy: number) => void)[]>();
    const pushEntity = (key: string, fn: (sx: number, sy: number) => void): void => {
      const list = entitiesByKey.get(key);
      if (list) list.push(fn);
      else entitiesByKey.set(key, [fn]);
    };

    const playerTile = grid[playerPos.y]?.[playerPos.x];
    const onWater = isOverworld && (playerTile === TILES.WATER || playerTile === TILES.DEEP_WATER);
    pushEntity(tileKey(playerPos.x, playerPos.y), (sx, sy) => {
      drawCharacterSprite(ctx, sx, sy, state.party[0]?.sprite, {
        facing: state.facing,
        time,
        isMoving,
        isBoat: onWater,
        name: state.party[0]?.name || '',
      });
    });

    if (!isOverworld && scene) {
      const openedChests = state.openedChests || [];
      for (const ch of scene.chests || []) {
        const opened = openedChests.includes(ch.id);
        pushEntity(tileKey(ch.x, ch.y), (sx, sy) => drawChest(ctx, sx, sy, opened, time));
      }
      for (const npc of scene.npcs || []) {
        if (npc.companionId && state.party.some((m) => m.id === npc.companionId)) continue;
        const prof =
          (npc.companionId && COMPANIONS_RECORD[npc.companionId]) ||
          (npc.enemyProfile && ENEMIES_RECORD[npc.enemyProfile]) ||
          (npc.profile && NPC_PROFILES_RECORD[npc.profile]) ||
          undefined;
        pushEntity(tileKey(npc.x, npc.y), (sx, sy) => {
          drawCharacterSprite(ctx, sx, sy, prof?.sprite, {
            facing: 's',
            time,
            name: npc.name,
          });
        });
      }
    }

    const sMin = Math.max(0, minSum);
    const sMax = Math.min(w + h - 2, maxSum);
    const collectedBooks = new Set(state.collectedBooks || []);
    const labels: { sx: number; sy: number; name: string; hasBook: boolean }[] = [];

    for (let sum = sMin; sum <= sMax; sum++) {
      const xStart = Math.max(0, sum - (h - 1));
      const xEnd = Math.min(w - 1, sum);
      for (let tx = xStart; tx <= xEnd; tx++) {
        const ty = sum - tx;
        const p = tileToScreen(tx, ty);
        if (Math.abs(p.sx - this.camX) > viewRadX * 34) continue;
        if (Math.abs(p.sy - this.camY) > this.height * 0.72) continue;

        const tile = grid[ty][tx];
        const loc = isOverworld && tile === TILES.LANDMARK ? getLocationAt(tx, ty) : null;
        drawIsoTile(ctx, tile, p.sx, p.sy, tx, ty, time, {
          location: loc,
          hasUncollectedBook: Boolean(loc && loc.bookId && !collectedBooks.has(loc.bookId)),
        });

        if (hoverTile && hoverTile.x === tx && hoverTile.y === ty) {
          drawTileOverlay(ctx, p.sx, p.sy, 'rgba(244, 210, 122, 0.2)', 'rgba(244, 210, 122, 0.85)', 1.8);
        }

        const ents = entitiesByKey.get(tileKey(tx, ty));
        if (ents) {
          for (const drawFn of ents) drawFn(p.sx, p.sy);
        }

        if (loc) {
          labels.push({
            sx: p.sx,
            sy: p.sy - 44,
            name: loc.name,
            hasBook: Boolean(loc.bookId && !collectedBooks.has(loc.bookId)),
          });
        }
      }
    }

    ctx.font = 'bold 12px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    for (const lb of labels) {
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(12, 8, 5, 0.92)';
      ctx.strokeText(lb.name, lb.sx, lb.sy);
      ctx.fillStyle = lb.hasBook ? '#ffe08a' : '#f0e2c4';
      ctx.fillText(lb.name, lb.sx, lb.sy);
    }
  }

  renderBattle(ctx: CanvasRenderingContext2D, battle: BattleState, hoverTile: Coord | null, time: number): void {
    const { width: w, height: h, grid } = battle;
    const active = getActiveUnit(battle);
    const reachable = battle.phase === 'move' && active?.team === 'ally' ? getReachableForActive(battle) : null;

    let skillDef: SkillDef | null = null;
    let aoeSet: Set<string> | null = null;
    if (battle.phase === 'skill_target' && battle.selectedSkillId) {
      skillDef = SKILLS_RECORD[battle.selectedSkillId] || null;
    }
    let itemDef: ItemDef | null = null;
    if (battle.phase === 'item_target' && battle.selectedItemId) {
      itemDef = ITEMS_RECORD[battle.selectedItemId] || null;
    }

    if (active && hoverTile && (skillDef || itemDef)) {
      const throwingDef = itemDef && itemDef.type === 'throwing' ? itemDef : null;
      const range = skillDef ? skillDef.range : throwingDef ? throwingDef.range || 4 : 1;
      const pattern = skillDef ? skillDef.pattern : throwingDef && throwingDef.radius ? 'diamond' : 'single';
      const radius = skillDef ? skillDef.radius : throwingDef ? throwingDef.radius || 0 : 0;
      if (pattern === 'self_aoe' || manhattan(active, hoverTile) <= range) {
        const tiles = getAffectedTiles(active, hoverTile, pattern, range, radius, w, h);
        aoeSet = new Set(tiles.map((t) => tileKey(t.x, t.y)));
      }
    }

    const unitsByKey = new Map<string, BattleUnit>();
    for (const u of battle.units) {
      if (u.hp <= 0) continue;
      unitsByKey.set(tileKey(u.x, u.y), u);
    }

    for (let sum = 0; sum <= w + h - 2; sum++) {
      for (let tx = 0; tx < w; tx++) {
        const ty = sum - tx;
        if (ty < 0 || ty >= h) continue;
        const p = tileToScreen(tx, ty);
        drawIsoTile(ctx, grid[ty][tx], p.sx, p.sy, tx, ty, time);

        const k = tileKey(tx, ty);
        if (reachable && reachable.has(k)) {
          drawTileOverlay(ctx, p.sx, p.sy, 'rgba(93, 182, 232, 0.24)', 'rgba(130, 210, 255, 0.55)', 1);
        } else if (
          active &&
          skillDef &&
          (skillDef.pattern === 'self_aoe'
            ? manhattan(active, { x: tx, y: ty }) <= skillDef.radius
            : manhattan(active, { x: tx, y: ty }) <= skillDef.range)
        ) {
          const isHeal = skillDef.category === 'medical';
          drawTileOverlay(ctx, p.sx, p.sy, isHeal ? 'rgba(91, 191, 144, 0.2)' : 'rgba(217, 74, 56, 0.16)');
        } else if (active && itemDef && itemDef.type === 'throwing' && manhattan(active, { x: tx, y: ty }) <= (itemDef.range || 4)) {
          drawTileOverlay(ctx, p.sx, p.sy, 'rgba(255, 173, 90, 0.18)');
        }

        if (aoeSet && aoeSet.has(k)) {
          drawTileOverlay(ctx, p.sx, p.sy, 'rgba(244, 210, 122, 0.34)', '#ffe08a', 1.8);
        } else if (hoverTile && hoverTile.x === tx && hoverTile.y === ty) {
          drawTileOverlay(ctx, p.sx, p.sy, 'rgba(255,255,255,0.14)', '#fff2c2', 1.6);
        }

        const unit = unitsByKey.get(k);
        if (unit) {
          drawCharacterSprite(ctx, p.sx, p.sy, unit.sprite, {
            facing: unit.facing,
            time,
            isActive: Boolean(active && active.uid === unit.uid),
            lunge: unit.lunge || 0,
            hpRatio: unit.hp / unit.maxHp,
            team: unit.team,
            name: unit.name,
            poisoned: unit.poisonLevel > 0,
          });
        }
      }
    }
  }

  render(
    state: GameState | null,
    scene: SceneDef | null,
    battle: BattleState | null,
    hoverTile: Coord | null,
    time: number,
    isMoving: boolean
  ): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    ctx.fillStyle = '#120d0a';
    ctx.fillRect(0, 0, this.width, this.height);

    const sxOff = this.effects.shake > 0 ? (Math.random() - 0.5) * this.effects.shake : 0;
    const syOff = this.effects.shake > 0 ? (Math.random() - 0.5) * this.effects.shake : 0;

    ctx.translate(this.width / 2 - this.camX + sxOff, this.height / 2 - this.camY + syOff);

    if (battle) {
      this.renderBattle(ctx, battle, hoverTile, time);
    } else if (state) {
      this.renderWorld(ctx, state, scene, hoverTile, time, isMoving);
    } else {
      this.renderWorld(
        ctx,
        { mode: 'overworld', overworldPos: { x: 40, y: 40 }, party: [], facing: 's', collectedBooks: [] },
        null,
        null,
        time,
        false
      );
    }

    this.effects.render(ctx);
    ctx.restore();

    if (state && !battle && this.minimapCtx && this.minimapCanvas) {
      this.renderMinimap(state);
    }
  }

  renderMinimap(state: GameState): void {
    const mctx = this.minimapCtx;
    const mcanvas = this.minimapCanvas;
    if (!mctx || !mcanvas) return;
    const size = OVERWORLD_SIZE;
    const cw = mcanvas.width;
    const scale = cw / size;
    mctx.clearRect(0, 0, cw, cw);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        mctx.fillStyle = MINIMAP_COLORS[OVERWORLD_GRID[y][x]] || '#557840';
        mctx.fillRect(x * scale, y * scale, Math.ceil(scale), Math.ceil(scale));
      }
    }

    const collected = new Set(state.collectedBooks || []);
    for (const loc of LOCATIONS) {
      mctx.fillStyle = loc.bookId && !collected.has(loc.bookId) ? '#ffdd57' : '#fff3db';
      mctx.fillRect(loc.x * scale - 1, loc.y * scale - 1, 3, 3);
    }

    const p = state.overworldPos;
    mctx.fillStyle = '#ff3b30';
    mctx.beginPath();
    mctx.arc(p.x * scale, p.y * scale, 3.2, 0, Math.PI * 2);
    mctx.fill();
    mctx.strokeStyle = '#fff';
    mctx.lineWidth = 1;
    mctx.stroke();
  }
}
