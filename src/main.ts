import type {
  BattleDef,
  BattleState,
  CharacterInstance,
  ChestDef,
  Coord,
  EventStep,
  Facing,
  GameState,
  InteractTarget,
  ItemDef,
  LocationDef,
  SceneDef,
  SfxName,
  SkillDef,
  StarterStats,
} from './types.ts';
import { OVERWORLD_SIZE, WALKABLE_LAND, DIRS } from './core/constants.ts';
import { BALANCE } from './config/balance.ts';
import { findPath, manhattan } from './core/iso.ts';
import {
  rollStarterStats,
  createNewGameState,
  saveGameToSlot,
  loadGameFromSlot,
  hasAnySave,
  getSaveSlotSummaries,
} from './core/state.ts';
import { audio } from './core/audio.ts';
import { MIGRATION_TARGET_URL, isGitHubPagesHost } from './core/migration.ts';
import {
  OVERWORLD_GRID,
  LOCATIONS,
  LOCATION_MAP,
  canOverworldStep,
  getLocationInFootprint,
  isLocationRevealed,
  isNavigableSeaWater,
} from './data/overworld.ts';
import { SCENES } from './data/scenes.ts';
import { BATTLES, EVENTS } from './data/events.ts';
import { ITEMS } from './data/items.ts';
import { SKILLS } from './data/skills.ts';
import { addItemToInventory, applyMoralityChange, releaseLoneCondorCouple } from './systems/progression.ts';
import { getSceneNpcs } from './systems/npcMigration.ts';
import {
  createBattleState,
  getActiveUnit,
  getDefaultBattleSkillId,
  getUnitAt,
  moveUnit,
  rememberUnitBattleSkill,
  executeSkill,
  executeBattleItem,
  executeRest,
  runAiTurn,
  advanceTurn,
} from './systems/battle.ts';
import { EventRunner, evaluateChestMorality, type ChestMoralityEval } from './systems/quest.ts';
import { computeOverworldRoute, getFastTravelInfo, getOverworldStepCost, getPathfindInfo, isPlayerAtLocation } from './systems/travel.ts';
import { EffectsManager } from './render/effects.ts';
import { GameRenderer } from './render/renderer.ts';
import {
  LANDMARK_SPRITE_METRICS,
  getLandmarkHitRect,
  getLandmarkSpriteImage,
  resolveLandmarkSpriteKey,
} from './render/landmarkSprites.ts';
import { updateHud, showToast } from './ui/hud.ts';
import { DialogueUI } from './ui/dialogue.ts';
import { MenuUI, renderCharacterCreateStats } from './ui/menus.ts';
import { BattleUI, showBattleResultModal } from './ui/battleUI.ts';
import { renderEndingSummaryHtml } from './ui/ending.ts';
import { byId } from './ui/dom.ts';
import { initLang, getLang, setLang, onLangChange, translateDom, t, tLocationName, tSceneName, type Lang } from './i18n/index.ts';
import {
  canOpenMenu,
  canToggleAudio,
  canWorldInteract,
  canWorldWalk,
  type AppScreen,
  type SessionSnapshot,
} from './core/session.ts';

const BATTLES_RECORD: Record<string, BattleDef> = BATTLES;
const EVENTS_RECORD: Record<string, EventStep[]> = EVENTS;
const ITEMS_RECORD: Record<string, ItemDef> = ITEMS;
const SKILLS_RECORD: Record<string, SkillDef> = SKILLS;

// === App State ===
let gameState: GameState | null = null;
let battle: BattleState | null = null;
let battleFocusUid: string | null = null;
let starterStats: StarterStats = rollStarterStats();
let hoverTile: Coord | null = null;
let walkPath: Coord[] = [];
let stepFromPos: Coord | null = null;
let stepAnimMs = 0;
const OVERWORLD_STEP_MS = 115;
const SCENE_STEP_MS = 105;
const BATTLE_ACTION_HOLD_MS = 750;
const BATTLE_AUTO_ACTION_HOLD_MS = 480;
const BATTLE_OPENING_AI_DELAY_MS = 320;
let heldDirs: Facing[] = [];
let pendingInteract: InteractTarget | null = null;
let autoTravelLocId: string | null = null;
let lastFrameTime = performance.now();
let aiTimer: ReturnType<typeof setTimeout> | null = null;
let battleTurnTimer: ReturnType<typeof setTimeout> | null = null;

// === DOM Refs ===
const canvas = byId<HTMLCanvasElement>('game-canvas');
const minimapCanvas = byId<HTMLCanvasElement>('minimap-canvas');
const titleScreen = byId('title-screen');
const charCreateScreen = byId('char-create-screen');
const hudLayer = byId('hud-layer');
const guideScreen = byId('guide-screen');
const migrationScreen = byId('migration-screen');
const endingScreen = byId('ending-screen');
const sceneTransition = byId('scene-transition');
const sceneTransitionBanner = byId('scene-transition-banner');
let isTransitioning = false;

type TransitionOptions = {
  bannerTitle?: string;
  bannerSub?: string;
  durationMs?: number;
  sfx?: SfxName;
};

function runSceneTransition(onMidpoint: () => void, opts?: TransitionOptions): void {
  if (isTransitioning) return;
  isTransitioning = true;
  walkPath = [];
  heldDirs = [];
  pendingInteract = null;
  autoTravelLocId = null;

  if (opts?.bannerTitle) {
    const totalMs = Math.max(600, opts.durationMs ?? BALANCE.travel.fastTravelTransitionMs);
    const fadeInMs = Math.round(totalMs * 0.26);
    const holdMs = Math.round(totalMs * 0.48);
    const fadeOutMs = Math.round(totalMs * 0.26);
    sceneTransitionBanner.innerHTML = `
      <div class="ft-title">${opts.bannerTitle}</div>
      ${opts.bannerSub ? `<div class="ft-sub">${opts.bannerSub}</div>` : ''}
      <div class="ft-line"></div>
    `;
    sceneTransitionBanner.classList.remove('hidden');
    sceneTransition.classList.add('fast-travel', 'active');
    if (opts.sfx) audio.sfx(opts.sfx);
    setTimeout(() => {
      onMidpoint();
      setTimeout(() => {
        sceneTransition.classList.remove('active');
        setTimeout(() => {
          sceneTransition.classList.remove('fast-travel');
          sceneTransitionBanner.classList.add('hidden');
          sceneTransitionBanner.innerHTML = '';
          isTransitioning = false;
        }, fadeOutMs);
      }, holdMs);
    }, fadeInMs);
    return;
  }

  sceneTransition.classList.add('active');
  setTimeout(() => {
    onMidpoint();
    setTimeout(() => {
      sceneTransition.classList.remove('active');
      setTimeout(() => {
        isTransitioning = false;
      }, 720);
    }, 160);
  }, 660);
}

const effects = new EffectsManager();
const renderer = new GameRenderer(canvas, minimapCanvas, effects);
const dialogueUI = new DialogueUI();

const eventRunner = new EventRunner({
  showDialogue: (opts) => dialogueUI.show(opts),
  hideDialogue: () => dialogueUI.hide(),
  showToast: (text, variant) => showToast(text, variant),
  startBattle: (battleId) => beginBattle(battleId),
  openEnding: () => showEnding(),
  onStateChange: () => refreshHud(),
  playSfx: (name) => audio.sfx(name),
});

const menuUI = new MenuUI({
  getState: () => gameState,
  setState: (loaded) => {
    eventRunner.cancel();
    gameState = loaded;
    battle = null;
    walkPath = [];
    autoTravelLocId = null;
    battleUI.hide();
    titleScreen.classList.add('hidden');
    hudLayer.classList.remove('hidden');
    snapCameraToPlayer();
    refreshHud();
    applySavedAudioMute(gameState);
    audio.playBgm(gameState.mode === 'overworld' ? 'overworld' : 'scene');
  },
  pathfindTo: (locId) => pathfindToLocation(locId),
  fastTravelTo: (locId) => fastTravelTo(locId),
  showToast: (text, variant) => showToast(text, variant),
  showDialogue: (opts) => dialogueUI.show({
    ...opts,
    onAdvance: () => {
      dialogueUI.hide();
      opts.onAdvance?.();
    },
  }),
  onRefresh: () => refreshHud(),
  playSfx: (name) => audio.sfx(name),
});

const battleUI = new BattleUI({
  onPhaseSelect: (phase) => {
    if (!battle || battle.phase === 'busy' || battleTurnTimer !== null || battle.autoBattle) return;
    battle.phase = phase;
    battle.selectedSkillId = null;
    battle.selectedItemId = null;
    battleUI.render(battle);
  },
  onSkillPick: (skillId) => {
    if (!battle || battle.phase === 'busy' || battleTurnTimer !== null || battle.autoBattle) return;
    const active = getActiveUnit(battle);
    if (active) rememberUnitBattleSkill(active, skillId);
    battle.selectedSkillId = skillId;
    battle.phase = 'skill_target';
    battleUI.render(battle);
  },
  onItemPick: (itemId) => {
    if (!battle || battle.phase === 'busy' || battleTurnTimer !== null || battle.autoBattle) return;
    const item = ITEMS_RECORD[itemId];
    if (item && item.type === 'consumable') {
      const active = getActiveUnit(battle);
      if (!active) return;
      executeBattleItem(battle, active, itemId, active.x, active.y);
      flushBattleVfx();
      audio.sfx('heal');
      scheduleBattleTurnAdvance();
      return;
    }
    battle.selectedItemId = itemId;
    battle.phase = 'item_target';
    battleUI.render(battle);
  },
  onRest: () => {
    if (!battle || battle.phase === 'busy' || battleTurnTimer !== null || battle.autoBattle) return;
    const active = getActiveUnit(battle);
    if (!active) return;
    executeRest(battle, active);
    flushBattleVfx();
    audio.sfx('heal');
    scheduleBattleTurnAdvance();
  },
  onToggleAuto: () => {
    if (!battle) return;
    battle.autoBattle = !battle.autoBattle;
    if (!battle.autoBattle) {
      const active = getActiveUnit(battle);
      if (aiTimer && active?.team === 'ally') {
        clearTimeout(aiTimer);
        aiTimer = null;
      }
    } else if (!battleTurnTimer) {
      maybeScheduleAiTurn();
    }
    battleUI.render(battle);
  },
  onRetreat: () => {
    if (!battle || !gameState) return;
    clearBattleTimers();
    battle = null;
    battleUI.hide();
    hudLayer.classList.remove('hidden');
    snapCameraToPlayer();
    refreshHud();
    audio.playBgm(gameState.mode === 'overworld' ? 'overworld' : 'scene');
    showToast(t('ui.retreated_from_battle'));
  },
  onRequestRender: () => {
    if (battle) battleUI.render(battle);
  },
  onFocusUnit: (unit) => {
    battleFocusUid = unit ? unit.uid : null;
  },
  onSkipHold: () => {
    skipBattleActionHold();
  },
});

function session(): SessionSnapshot {
  const ending = !endingScreen.classList.contains('hidden');
  const creating = !charCreateScreen.classList.contains('hidden');
  const title = !titleScreen.classList.contains('hidden');
  const screen: AppScreen = ending ? 'ending' : creating ? 'create' : title || !gameState ? 'title' : 'playing';
  return {
    screen,
    hasGame: Boolean(gameState),
    transitioning: isTransitioning,
    battle: Boolean(battle),
    dialogue: dialogueUI.active,
    guide: !guideScreen.classList.contains('hidden'),
    menu: menuUI.isOpen(),
  };
}

function currentScene(): SceneDef | null {
  if (!gameState || gameState.mode !== 'scene') return null;
  return SCENES[gameState.sceneId] || SCENES.xiaoxiami_home;
}

function snapCameraToPlayer(): void {
  if (battle) {
    renderer.snapCamera(7.5, 7.5);
  } else if (gameState) {
    const p = gameState.mode === 'overworld' ? gameState.overworldPos : gameState.scenePos;
    stepFromPos = null;
    stepAnimMs = 0;
    renderer.snapCamera(p.x, p.y);
  }
}

function isTileWalkableForPlayer(x: number, y: number): boolean {
  if (!gameState) return false;
  if (gameState.mode === 'overworld') {
    if (x < 0 || y < 0 || x >= OVERWORLD_SIZE || y >= OVERWORLD_SIZE) return false;
    const t = OVERWORLD_GRID[y][x];
    if (WALKABLE_LAND.has(t)) return true;
    if (gameState.hasBoat && isNavigableSeaWater(x, y)) return true;
    return false;
  }
  const sc = currentScene();
  if (!sc || x < 0 || y < 0 || x >= sc.width || y >= sc.height) return false;
  const t = sc.grid[y][x];
  if (!WALKABLE_LAND.has(t)) return false;
  if ((sc.chests || []).some((c) => c.x === x && c.y === y)) return false;
  if (getSceneNpcs(sc.id, gameState).some((n) => n.x === x && n.y === y)) {
    return false;
  }
  return true;
}

function getNearbyInteractable(): InteractTarget | null {
  if (!gameState || battle) return null;
  if (gameState.mode === 'overworld') {
    const loc = getLocationInFootprint(gameState.overworldPos.x, gameState.overworldPos.y);
    if (loc && isLocationRevealed(loc, gameState)) {
      return { kind: 'landmark', loc, label: t('ui.enter_name', { name: tLocationName(loc, gameState.playerName) }) };
    }
    return null;
  }
  const sc = currentScene();
  if (!sc) return null;
  const p = gameState.scenePos;
  if (sc.exit && manhattan(p, sc.exit) === 0) {
    return { kind: 'exit', label: t('ui.leave_for_the_world_map') };
  }
  for (const npc of getSceneNpcs(sc.id, gameState)) {
    if (manhattan(p, npc) <= 1) {
      return { kind: 'npc', npc, label: t('ui.speak_with_name', { name: t(npc.name) }) };
    }
  }
  for (const ch of sc.chests || []) {
    if (manhattan(p, ch) <= 1 && !gameState.openedChests.includes(ch.id)) {
      const evalRes = evaluateChestMorality(gameState, ch);
      const chestLabel = t(ch.label || 'ui.chest');
      const label = evalRes.isLocked
        ? t('ui.locked_chest_label', { label: chestLabel })
        : evalRes.isStealing
          ? t('ui.take_label_by_force_morality_delta', { label: chestLabel, delta: evalRes.moralityDelta })
          : t('ui.open_label', { label: chestLabel });
      return { kind: 'chest', chest: ch, label };
    }
  }
  return null;
}

function refreshHud(): void {
  if (!gameState || battle) return;
  const near = getNearbyInteractable();
  updateHud(gameState, near?.label || '', (memberId) => {
    menuUI.open('party', memberId);
  });
}

function enterScene(locId: string, instant = false): void {
  if (!gameState) return;
  const loc = LOCATION_MAP[locId];
  const sc = loc ? SCENES[loc.sceneId] : SCENES[locId];
  if (!sc) return;
  const leavingValley =
    gameState.mode === 'scene' && gameState.sceneId === 'jueqing_valley' && sc.id !== 'jueqing_valley';
  const apply = (): void => {
    if (!gameState) return;
    eventRunner.cancel();
    const loneCouple = leavingValley ? releaseLoneCondorCouple(gameState) : null;
    gameState.mode = 'scene';
    gameState.sceneId = sc.id;
    gameState.scenePos = { x: sc.spawn.x, y: sc.spawn.y };
    if (loc) {
      gameState.overworldPos = { x: loc.x, y: loc.y };
      if (!gameState.discoveredLocations.includes(loc.id)) {
        gameState.discoveredLocations.push(loc.id);
      }
    }
    walkPath = [];
    stepFromPos = null;
    stepAnimMs = 0;
    pendingInteract = null;
    autoTravelLocId = null;
    snapCameraToPlayer();
    refreshHud();
    audio.playBgm('scene');
    saveGameToSlot(0, gameState);
    showToast(t('ui.enter_name', { name: tSceneName(sc, gameState.playerName) }));
    if (loneCouple) showCondorFarewell(loneCouple.member, loneCouple.text);
  };
  if (instant) {
    apply();
  } else {
    runSceneTransition(apply);
  }
}

function showCondorFarewell(member: CharacterInstance, textKey: string): void {
  dialogueUI.show({
    speaker: member.name,
    role: member.title || '',
    portrait: member.portrait,
    text: t(textKey),
    choices: null,
    onAdvance: () => dialogueUI.hide(),
  });
}

function exitToOverworld(instant = false): void {
  if (!gameState) return;
  const leavingValley = gameState.mode === 'scene' && gameState.sceneId === 'jueqing_valley';
  const apply = (): void => {
    if (!gameState) return;
    eventRunner.cancel();
    const loneCouple = leavingValley ? releaseLoneCondorCouple(gameState) : null;
    gameState.mode = 'overworld';
    const ox = gameState.overworldPos.x;
    const oy = gameState.overworldPos.y;
    const exitCandidates: Coord[] = [
      { x: ox, y: oy + 1 },
      { x: ox + 1, y: oy },
      { x: ox + 1, y: oy + 1 },
      { x: ox - 1, y: oy + 1 },
      { x: ox + 1, y: oy - 1 },
      { x: ox - 2, y: oy },
      { x: ox, y: oy - 2 },
    ];
    const exitTile =
      exitCandidates.find(
        (c) =>
          c.x >= 0 &&
          c.y >= 0 &&
          c.x < OVERWORLD_SIZE &&
          c.y < OVERWORLD_SIZE &&
          (WALKABLE_LAND.has(OVERWORLD_GRID[c.y][c.x]) ||
            (gameState!.hasBoat && isNavigableSeaWater(c.x, c.y)))
      ) || { x: ox, y: oy };
    gameState.overworldPos = exitTile;
    walkPath = [];
    stepFromPos = null;
    stepAnimMs = 0;
    pendingInteract = null;
    autoTravelLocId = null;
    snapCameraToPlayer();
    refreshHud();
    audio.playBgm('overworld');
    saveGameToSlot(0, gameState);
    if (loneCouple) showCondorFarewell(loneCouple.member, loneCouple.text);
  };
  if (instant) {
    apply();
  } else {
    runSceneTransition(apply);
  }
}

function beginAutoWalkTo(targetLoc: LocationDef): void {
  if (!gameState) return;
  const route = computeOverworldRoute(gameState.overworldPos, targetLoc, gameState.hasBoat);
  if (route.length === 0) {
    showToast(t('ui.no_route_found_to_name_please_navigate_manua', { name: tLocationName(targetLoc, gameState.playerName) }));
    return;
  }
  walkPath = route;
  pendingInteract = { kind: 'landmark', loc: targetLoc };
  autoTravelLocId = targetLoc.id;
  showToast(t('ui.traveling_to_name', { name: tLocationName(targetLoc, gameState.playerName) }));
}

function pathfindToLocation(locId: string): void {
  if (!gameState) return;
  const loc = LOCATION_MAP[locId];
  if (!loc) return;
  const pf = getPathfindInfo(gameState, loc);
  if (!pf.available) {
    showToast(pf.reason || t('ui.cannot_travel_to_this_landmark'));
    return;
  }
  if (gameState.mode === 'scene' && gameState.sceneId === loc.sceneId) {
    showToast(t('ui.already_at_name', { name: tLocationName(loc, gameState.playerName) }));
    return;
  }
  if (gameState.mode === 'overworld' && isPlayerAtLocation(gameState, loc)) {
    enterScene(loc.id);
    return;
  }
  if (gameState.mode === 'scene') {
    exitToOverworld(true);
  }
  beginAutoWalkTo(loc);
}

function fastTravelTo(locId: string): void {
  if (!gameState) return;
  const loc = LOCATION_MAP[locId];
  if (!loc) return;
  const info = getFastTravelInfo(gameState, loc);
  if (!info.available) {
    showToast(info.reason || t('ui.post_horse_relay_unavailable'));
    return;
  }
  if (info.atCurrentLocation) {
    if (gameState.mode === 'scene') {
      showToast(t('ui.already_at_name_no_silver_needed', { name: tLocationName(loc, gameState.playerName) }));
    } else {
      enterScene(loc.id);
    }
    return;
  }
  gameState.silver -= info.fee;
  runSceneTransition(
    () => {
      enterScene(loc.id, true);
    },
    {
      bannerTitle: t('ui.post_horse_relay'),
      bannerSub: t('ui.galloping_to_name_cost_fee_silver', { name: tLocationName(loc, gameState.playerName), fee: info.fee }),
      durationMs: BALANCE.travel.fastTravelTransitionMs,
      sfx: 'gallop',
    }
  );
}

function showMoralityDepartureDialogues(departed: CharacterInstance[]): void {
  const showAt = (index: number): void => {
    if (index >= departed.length) {
      dialogueUI.hide();
      return;
    }
    const member = departed[index];
    dialogueUI.show({
      speaker: member.name,
      role: member.title || '',
      portrait: member.portrait,
      text: t('ui.righteous_companion_farewell'),
      choices: null,
      onAdvance: () => showAt(index + 1),
    });
  };
  showAt(0);
}

function executeOpenChest(chest: ChestDef, evalRes: ChestMoralityEval): void {
  if (!gameState || gameState.openedChests.includes(chest.id)) return;
  gameState.openedChests.push(chest.id);
  const parts: string[] = [];
  if (chest.silver) {
    gameState.silver += chest.silver;
    parts.push(t('ui.silver_n', { n: chest.silver }));
  }
  for (const it of chest.items || []) {
    addItemToInventory(gameState, it.id, it.qty || 1);
    const itName = ITEMS_RECORD[it.id] ? t(ITEMS_RECORD[it.id].name) : it.id;
    parts.push(`${itName}×${it.qty || 1}`);
  }
  const departed = evalRes.moralityDelta
    ? applyMoralityChange(gameState, evalRes.moralityDelta).departed
    : [];
  if (evalRes.moralityDelta) {
    parts.push(t('ui.morality_delta', { delta: `${evalRes.moralityDelta > 0 ? '+' : ''}${evalRes.moralityDelta}` }));
  }
  audio.sfx('chest');
  const sep = t('ui.text');
  showToast(
    t('ui.opened_label_items', {
      label: t(chest.label || 'ui.chest'),
      items: parts.join(sep) || t('ui.completely_empty'),
    })
  );
  refreshHud();
  saveGameToSlot(0, gameState);
  if (departed.length > 0) {
    showToast(
      t('ui.righteous_companions_left_morality', {
        names: departed.map((m) => t(m.name)).join(sep),
      })
    );
    showMoralityDepartureDialogues(departed);
  }
}

function openChest(chest: ChestDef): void {
  if (!gameState || gameState.openedChests.includes(chest.id) || dialogueUI.active) return;
  const evalRes = evaluateChestMorality(gameState, chest);
  if (evalRes.isLocked) {
    const chestLabel = t(chest.label || 'ui.chest');
    dialogueUI.show({
      speaker: chest.label || 'ui.chest',
      role: 'ui.locked_chest_role',
      portrait: gameState.party[0]?.portrait || {
        robe: '#2f5d87',
        accent: '#e6b85c',
        hair: '#1d1714',
        style: 'youth',
        gender: 'm',
      },
      text: t('ui.locked_chest_text', { label: chestLabel }),
      choices: [],
      onAdvance: () => dialogueUI.hide(),
    });
    return;
  }
  if (!evalRes.isStealing) {
    executeOpenChest(chest, evalRes);
    return;
  }
  const chestLabel = chest.label || 'ui.chest';
  dialogueUI.show({
    speaker: chestLabel,
    role: chest.owner === 'sect' ? 'ui.sect_property' : 'ui.owned_property',
    portrait: gameState.party[0]?.portrait || {
      robe: '#2f5d87',
      accent: '#e6b85c',
      hair: '#1d1714',
      style: 'youth',
      gender: 'm',
    },
    text: t('ui.this_label_belongs_to_its_owner_taking_from', {
      label: t(chestLabel),
      delta: evalRes.moralityDelta,
    }),
    choices: [
      {
        label: t('ui.force_open_morality_delta', { delta: evalRes.moralityDelta }),
        onSelect: () => {
          dialogueUI.hide();
          executeOpenChest(chest, evalRes);
        },
      },
      {
        label: 'ui.leave_alone',
        onSelect: () => {
          dialogueUI.hide();
        },
      },
    ],
    onAdvance: null,
  });
}

function interact(target: InteractTarget | null = null): void {
  if (!canWorldInteract(session()) || !gameState) return;
  const item = target || getNearbyInteractable();
  if (!item) return;

  if (item.kind === 'landmark') {
    enterScene(item.loc.id);
  } else if (item.kind === 'exit') {
    exitToOverworld();
  } else if (item.kind === 'chest') {
    openChest(item.chest);
  } else if (item.kind === 'npc') {
    const script = EVENTS_RECORD[item.npc.eventId];
    if (script) {
      eventRunner.run(script, gameState);
    } else {
      showToast(t('ui.name_smiles_and_nods', { name: t(item.npc.name) }));
    }
  }
}

function tryStep(dx: number, dy: number, facingName: Facing): boolean {
  if (!canWorldWalk(session()) || !gameState) return false;
  gameState.facing = facingName;
  const pos = gameState.mode === 'overworld' ? gameState.overworldPos : gameState.scenePos;
  const nx = pos.x + dx;
  const ny = pos.y + dy;
  const blocked =
    gameState.mode === 'overworld'
      ? !canOverworldStep(pos.x, pos.y, nx, ny, gameState.hasBoat)
      : !isTileWalkableForPlayer(nx, ny);
  if (blocked) {
    if (gameState.mode === 'scene') {
      const sc = currentScene();
      const npc = sc ? getSceneNpcs(sc.id, gameState).find((n) => n.x === nx && n.y === ny) : undefined;
      if (npc) {
        heldDirs = [];
        walkPath = [];
        interact({ kind: 'npc', npc });
        return false;
      }
      const ch = (sc?.chests || []).find(
        (c) => c.x === nx && c.y === ny && !gameState!.openedChests.includes(c.id)
      );
      if (ch) {
        heldDirs = [];
        walkPath = [];
        openChest(ch);
        return false;
      }
    }
    return false;
  }

  const prevX = pos.x;
  const prevY = pos.y;
  pos.x = nx;
  pos.y = ny;
  stepFromPos = { x: prevX, y: prevY };
  stepAnimMs = 0;
  audio.sfx('step');

  if (gameState.mode === 'scene') {
    const sc = currentScene();
    if (sc?.exit && nx === sc.exit.x && ny === sc.exit.y) {
      exitToOverworld();
      return true;
    }
  } else {
    const loc = getLocationInFootprint(nx, ny);
    if (loc) {
      if (!isLocationRevealed(loc, gameState)) {
        if (loc.revealFlag) {
          if (!gameState.flags) gameState.flags = {};
          gameState.flags[loc.revealFlag] = true;
        }
        if (!gameState.discoveredLocations.includes(loc.id)) {
          gameState.discoveredLocations.push(loc.id);
        }
        audio.sfx('chest');
        showToast(t('ui.discovered_hidden_location', { name: tLocationName(loc, gameState.playerName) }));
        saveGameToSlot(0, gameState);
        refreshHud();
        return true;
      }
      enterScene(loc.id);
      return true;
    }
  }
  refreshHud();
  return true;
}

// === Battle Orchestration ===
function clearBattleTimers(): void {
  if (aiTimer) {
    clearTimeout(aiTimer);
    aiTimer = null;
  }
  if (battleTurnTimer) {
    clearTimeout(battleTurnTimer);
    battleTurnTimer = null;
  }
}

function flushBattleVfx(): void {
  if (!battle) return;
  while (battle.vfxQueue.length > 0) {
    const v = battle.vfxQueue.shift()!;
    const pt = renderer.tileToCanvasPoint(v.x, v.y);
    const worldX = pt.x - renderer.width / 2 + renderer.camX;
    const worldY = pt.y - renderer.height / 2 + renderer.camY;
    effects.add(v, worldX, worldY);
  }
}

function beginBattle(battleId: string): void {
  const def = BATTLES_RECORD[battleId];
  if (!def || !gameState) return;
  clearBattleTimers();
  walkPath = [];
  battleFocusUid = null;
  battleUI.clearInspection();
  battle = createBattleState(gameState, def);
  hudLayer.classList.add('hidden');
  battleUI.show();
  snapCameraToPlayer();
  battleUI.render(battle);
  audio.playBgm('battle');
  maybeScheduleAiTurn(BATTLE_OPENING_AI_DELAY_MS);
}

function finalizeBattleTurnAdvance(): void {
  if (!battle || !gameState) return;
  const stateCode = advanceTurn(battle, false);
  flushBattleVfx();
  if ((stateCode === 'victory' || stateCode === 'defeat') && battle.result) {
    clearBattleTimers();
    audio.playBgm(stateCode === 'victory' ? 'victory' : 'scene');
    saveGameToSlot(0, gameState);
    showBattleResultModal(battle.result, (res) => {
      if (!gameState) return;
      clearBattleTimers();
      battle = null;
      battleUI.hide();
      hudLayer.classList.remove('hidden');
      snapCameraToPlayer();
      refreshHud();
      audio.playBgm(gameState.mode === 'overworld' ? 'overworld' : 'scene');
      if (res.openEndingAfter) {
        showEnding();
      }
    });
    return;
  }
  battleFocusUid = null;
  battleUI.clearInspection();
  battleUI.render(battle);
  maybeScheduleAiTurn();
}

function scheduleBattleTurnAdvance(): void {
  if (!battle || !gameState) return;
  if (aiTimer) {
    clearTimeout(aiTimer);
    aiTimer = null;
  }
  if (battleTurnTimer) {
    clearTimeout(battleTurnTimer);
    battleTurnTimer = null;
  }
  battle.phase = 'busy';
  battle.selectedSkillId = null;
  battle.selectedItemId = null;
  battleFocusUid = null;
  battleUI.clearInspection();
  battleUI.render(battle);
  const holdMs = battle.autoBattle ? BATTLE_AUTO_ACTION_HOLD_MS : BATTLE_ACTION_HOLD_MS;
  battleTurnTimer = setTimeout(() => {
    battleTurnTimer = null;
    finalizeBattleTurnAdvance();
  }, holdMs);
}

function skipBattleActionHold(): boolean {
  if (!battle || !battleTurnTimer) return false;
  clearTimeout(battleTurnTimer);
  battleTurnTimer = null;
  finalizeBattleTurnAdvance();
  return true;
}

function executeAiTurnNow(): void {
  if (!battle) return;
  runAiTurn(battle);
  flushBattleVfx();
  audio.sfx('palm');
  scheduleBattleTurnAdvance();
}

function maybeScheduleAiTurn(openingDelayMs = 0): void {
  if (aiTimer) {
    clearTimeout(aiTimer);
    aiTimer = null;
  }
  if (!battle || battleTurnTimer !== null) return;
  const active = getActiveUnit(battle);
  if (!active) return;
  if (active.team === 'enemy' || battle.autoBattle) {
    if (openingDelayMs > 0) {
      aiTimer = setTimeout(() => {
        aiTimer = null;
        executeAiTurnNow();
      }, openingDelayMs);
    } else {
      executeAiTurnNow();
    }
  }
}

function handleBattleClick(tile: Coord): void {
  if (!battle) return;
  const active = getActiveUnit(battle);
  if (!active || active.team !== 'ally' || battle.autoBattle || battle.phase === 'busy' || battleTurnTimer !== null) {
    return;
  }

  if (battle.phase === 'move') {
    const clickedUnit = getUnitAt(battle, tile.x, tile.y);
    if (clickedUnit && clickedUnit.hp > 0) {
      if (clickedUnit.team === 'enemy') {
        const quickSkillId = getDefaultBattleSkillId(active, { attackOnly: true });
        const quickDef = quickSkillId ? SKILLS_RECORD[quickSkillId] : null;
        const quickRange = quickDef ? (quickDef.pattern === 'self_aoe' ? quickDef.radius : quickDef.range) || 1 : 0;
        if (quickSkillId && quickDef && manhattan(active, clickedUnit) <= quickRange) {
          executeSkill(battle, active, quickSkillId, clickedUnit.x, clickedUnit.y);
          flushBattleVfx();
          audio.sfx(quickDef.vfxType === 'slash' ? 'slash' : 'palm');
          scheduleBattleTurnAdvance();
          return;
        }
        // Out of range enemy: focus camera and inspect full stats
        battleFocusUid = clickedUnit.uid;
        battleUI.inspectUnit(clickedUnit.uid, battle);
        return;
      }
      if (clickedUnit.uid !== active.uid) {
        battleFocusUid = clickedUnit.uid;
        battleUI.inspectUnit(clickedUnit.uid, battle);
        return;
      }
    }
    const res = moveUnit(battle, active, tile.x, tile.y);
    if (res.ok) {
      audio.sfx('step');
      battle.phase = 'skill_target';
      const defaultSkillId = getDefaultBattleSkillId(active);
      battle.selectedSkillId = defaultSkillId;
      if (!defaultSkillId) battle.phase = 'move';
      battleUI.render(battle);
    }
    return;
  }

  if (battle.phase === 'skill_target' && battle.selectedSkillId) {
    const res = executeSkill(battle, active, battle.selectedSkillId, tile.x, tile.y);
    if (res.ok) {
      const vfxType = SKILLS_RECORD[battle.selectedSkillId]?.vfxType;
      audio.sfx(
        vfxType === 'slash'
          ? 'slash'
          : vfxType === 'heal'
            ? 'heal'
            : vfxType === 'poison'
              ? 'poison'
              : vfxType === 'fire' || vfxType === 'dragon'
                ? 'fire'
                : 'palm'
      );
      flushBattleVfx();
      scheduleBattleTurnAdvance();
    } else {
      showToast(res.reason || t('ui.cannot_cast'));
    }
    return;
  }

  if (battle.phase === 'item_target' && battle.selectedItemId) {
    const res = executeBattleItem(battle, active, battle.selectedItemId, tile.x, tile.y);
    if (res.ok) {
      audio.sfx('fire');
      flushBattleVfx();
      scheduleBattleTurnAdvance();
    } else {
      showToast(res.reason || t('ui.cannot_use'));
    }
  }
}

function showEnding(): void {
  if (!gameState) return;
  gameState.endingReached = true;
  const summaryEl = byId('ending-summary');
  summaryEl.innerHTML = renderEndingSummaryHtml(gameState);
  summaryEl.scrollTop = 0;
  endingScreen.classList.remove('hidden');
  audio.playBgm('victory');
}

// === Input Bindings ===
function findOverworldLandmarkAtScreenPoint(clickX: number, clickY: number): LocationDef | null {
  const sorted = LOCATIONS.slice().sort((a, b) => b.x + b.y - (a.x + a.y));
  for (const loc of sorted) {
    if (gameState && !isLocationRevealed(loc, gameState)) continue;
    const pt = renderer.tileToCanvasPoint(loc.x, loc.y);
    const key = resolveLandmarkSpriteKey(loc);
    const metrics = LANDMARK_SPRITE_METRICS[key];
    const img = getLandmarkSpriteImage(key);
    const rect = getLandmarkHitRect(
      metrics,
      pt.x,
      pt.y,
      img?.naturalWidth || metrics.drawWidth,
      img?.naturalHeight || metrics.drawWidth
    );
    if (clickX >= rect.left && clickX <= rect.right && clickY >= rect.top && clickY <= rect.bottom) {
      return loc;
    }
  }
  return null;
}

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') {
    hoverTile = null;
    canvas.style.cursor = '';
    return;
  }
  hoverTile = renderer.screenPointToTile(e.clientX, e.clientY);
  if (battle) {
    canvas.style.cursor = '';
    const hu = getUnitAt(battle, hoverTile.x, hoverTile.y);
    battleUI.render(battle, hu);
    return;
  }
  if (!gameState || dialogueUI.active || menuUI.isOpen()) {
    canvas.style.cursor = '';
    return;
  }
  const rect = canvas.getBoundingClientRect();
  const px = e.clientX - rect.left;
  const py = e.clientY - rect.top;
  if (gameState.mode === 'overworld') {
    const hoveredLoc = findOverworldLandmarkAtScreenPoint(px, py) || getLocationInFootprint(hoverTile.x, hoverTile.y);
    canvas.style.cursor = hoveredLoc ? 'pointer' : '';
    return;
  }
  const sc = currentScene();
  if (!sc) {
    canvas.style.cursor = '';
    return;
  }
  const hoveredNpc = getSceneNpcs(sc.id, gameState).some((n) => {
    if (n.x === hoverTile!.x && n.y === hoverTile!.y) return true;
    const pt = renderer.tileToCanvasPoint(n.x, n.y);
    return Math.abs(px - pt.x) <= 22 && py >= pt.y - 54 && py <= pt.y + 8;
  });
  const hoveredChest = (sc.chests || []).some((c) => {
    if (gameState!.openedChests.includes(c.id)) return false;
    if (c.x === hoverTile!.x && c.y === hoverTile!.y) return true;
    const pt = renderer.tileToCanvasPoint(c.x, c.y);
    return Math.abs(px - pt.x) <= 22 && py >= pt.y - 30 && py <= pt.y + 12;
  });
  canvas.style.cursor = hoveredNpc || hoveredChest ? 'pointer' : '';
});

canvas.addEventListener('pointerleave', () => {
  hoverTile = null;
  canvas.style.cursor = '';
});

canvas.addEventListener('click', (e) => {
  audio.unlock();
  const snap = session();
  if (snap.screen !== 'playing' || !snap.hasGame || snap.transitioning || !gameState) return;
  if ('pointerType' in e && (e as PointerEvent).pointerType === 'touch') {
    hoverTile = null;
  }
  if (snap.dialogue) {
    eventRunner.cancel();
    return;
  }
  if (snap.menu) return;
  const rect = canvas.getBoundingClientRect();
  const clickX = e.clientX - rect.left;
  const clickY = e.clientY - rect.top;
  const tile = renderer.screenPointToTile(e.clientX, e.clientY);
  if (snap.battle) {
    if (skipBattleActionHold()) return;
    handleBattleClick(tile);
    return;
  }

  pendingInteract = null;
  if (autoTravelLocId) {
    autoTravelLocId = null;
  }
  if (gameState.mode === 'overworld') {
    if (tile.x < 0 || tile.y < 0 || tile.x >= OVERWORLD_SIZE || tile.y >= OVERWORLD_SIZE) return;
    const loc = findOverworldLandmarkAtScreenPoint(clickX, clickY) || getLocationInFootprint(tile.x, tile.y);
    if (loc && getLocationInFootprint(gameState.overworldPos.x, gameState.overworldPos.y)?.id === loc.id) {
      enterScene(loc.id);
      return;
    }
    const targetTile = loc ? { x: loc.x, y: loc.y } : tile;
    const isPathTileAllowed = (x: number, y: number): boolean => {
      if (!isTileWalkableForPlayer(x, y)) return false;
      const stepLoc = getLocationInFootprint(x, y);
      if (stepLoc && stepLoc.id !== loc?.id) return false;
      return true;
    };
    walkPath = findPath(
      OVERWORLD_SIZE,
      OVERWORLD_SIZE,
      gameState.overworldPos,
      targetTile,
      isPathTileAllowed,
      260,
      (fx, fy, tx, ty) => canOverworldStep(fx, fy, tx, ty, gameState!.hasBoat),
      getOverworldStepCost
    );
    if (loc) pendingInteract = { kind: 'landmark', loc };
    return;
  }

  const sc = currentScene();
  if (!sc) return;

  const visibleNpcs = getSceneNpcs(sc.id, gameState);
  // Check exact tile first, then sprite bounding box (so clicking NPC's head/torso talks immediately)
  const npc =
    visibleNpcs.find((n) => n.x === tile.x && n.y === tile.y) ||
    visibleNpcs
      .slice()
      .sort((a, b) => b.x + b.y - (a.x + a.y))
      .find((n) => {
        const pt = renderer.tileToCanvasPoint(n.x, n.y);
        return Math.abs(clickX - pt.x) <= 22 && clickY >= pt.y - 54 && clickY <= pt.y + 8;
      });
  if (npc) {
    if (manhattan(gameState.scenePos, npc) <= 1) {
      interact({ kind: 'npc', npc });
      return;
    }
    const adj = DIRS.map((d) => ({ x: npc.x + d.dx, y: npc.y + d.dy }))
      .filter((p) => isTileWalkableForPlayer(p.x, p.y))
      .sort((a, b) => manhattan(gameState!.scenePos, a) - manhattan(gameState!.scenePos, b))[0];
    if (adj) {
      walkPath = findPath(sc.width, sc.height, gameState.scenePos, adj, isTileWalkableForPlayer, 40);
      pendingInteract = { kind: 'npc', npc };
    }
    return;
  }

  const unopenedChests = (sc.chests || []).filter((c) => !gameState!.openedChests.includes(c.id));
  const ch =
    unopenedChests.find((c) => c.x === tile.x && c.y === tile.y) ||
    unopenedChests.find((c) => {
      const pt = renderer.tileToCanvasPoint(c.x, c.y);
      return Math.abs(clickX - pt.x) <= 22 && clickY >= pt.y - 30 && clickY <= pt.y + 12;
    });
  if (ch) {
    if (manhattan(gameState.scenePos, ch) <= 1) {
      openChest(ch);
      return;
    }
    const adj = DIRS.map((d) => ({ x: ch.x + d.dx, y: ch.y + d.dy }))
      .filter((p) => isTileWalkableForPlayer(p.x, p.y))
      .sort((a, b) => manhattan(gameState!.scenePos, a) - manhattan(gameState!.scenePos, b))[0];
    if (adj) {
      walkPath = findPath(sc.width, sc.height, gameState.scenePos, adj, isTileWalkableForPlayer, 40);
      pendingInteract = { kind: 'chest', chest: ch };
    }
    return;
  }

  if (tile.x < 0 || tile.y < 0 || tile.x >= sc.width || tile.y >= sc.height) return;
  walkPath = findPath(sc.width, sc.height, gameState.scenePos, tile, isTileWalkableForPlayer, 40);
});

window.addEventListener('keydown', (e) => {
  const tag = (e.target as HTMLElement | null)?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  audio.unlock();

  if (dialogueUI.active) {
    if (e.key === 'Escape') {
      e.preventDefault();
      eventRunner.cancel();
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      dialogueUI.advance();
    }
    return;
  }

  if (e.key === 'Escape') {
    if (!migrationScreen.classList.contains('hidden')) {
      migrationScreen.classList.add('hidden');
      return;
    }
    if (!guideScreen.classList.contains('hidden')) {
      guideScreen.classList.add('hidden');
      return;
    }
    if (menuUI.isOpen()) {
      menuUI.close();
      return;
    }
    if (canOpenMenu(session())) {
      menuUI.open('party');
    }
    return;
  }

  if (!canToggleAudio(session())) return;

  const k = e.key.toLowerCase();
  if (k === 'c') {
    if (menuUI.isOpen()) menuUI.close();
    else menuUI.open('party');
    return;
  }
  if (k === 'i') {
    menuUI.open('inventory');
    return;
  }
  if (k === 'j') {
    menuUI.open('books');
    return;
  }
  if (k === 'm') {
    menuUI.open('map');
    return;
  }
  if (k === 'l') {
    menuUI.open('save');
    return;
  }
  if (k === 'b') {
    toggleAudio();
    return;
  }

  if (!canWorldInteract(session())) return;

  if (k === ' ' || k === 'enter') {
    e.preventDefault();
    interact();
    return;
  }

  const dirMap: Record<string, { dx: number; dy: number; facing: Facing }> = {
    w: { dx: 0, dy: -1, facing: 'n' },
    arrowup: { dx: 0, dy: -1, facing: 'n' },
    s: { dx: 0, dy: 1, facing: 's' },
    arrowdown: { dx: 0, dy: 1, facing: 's' },
    a: { dx: -1, dy: 0, facing: 'w' },
    arrowleft: { dx: -1, dy: 0, facing: 'w' },
    d: { dx: 1, dy: 0, facing: 'e' },
    arrowright: { dx: 1, dy: 0, facing: 'e' },
  };
  const moveDir = dirMap[k];
  if (moveDir) {
    e.preventDefault();
    walkPath = [];
    if (autoTravelLocId) {
      autoTravelLocId = null;
      pendingInteract = null;
    }
    if (!heldDirs.includes(moveDir.facing)) {
      heldDirs.push(moveDir.facing);
    }
    // Immediate responsive step on initial key press if not already mid-step
    if (!e.repeat && !stepFromPos) {
      tryStep(moveDir.dx, moveDir.dy, moveDir.facing);
    }
  }
});

window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  const facingMap: Record<string, Facing> = {
    w: 'n',
    arrowup: 'n',
    s: 's',
    arrowdown: 's',
    a: 'w',
    arrowleft: 'w',
    d: 'e',
    arrowright: 'e',
  };
  const f = facingMap[k];
  if (f) {
    heldDirs = heldDirs.filter((d) => d !== f);
  }
});

window.addEventListener('blur', () => {
  heldDirs = [];
});

// === Buttons Wiring ===
function syncAudioBtnLabel(): void {
  byId('hud-btn-audio').textContent = audio.muted ? t('ui.sfx_off') : t('ui.sfx_on');
}

function applySavedAudioMute(state: GameState): void {
  audio.setMuted(Boolean(state.audioMuted));
  syncAudioBtnLabel();
}

function toggleAudio(): void {
  const muted = audio.toggleMute();
  if (gameState) gameState.audioMuted = muted;
  syncAudioBtnLabel();
}

function syncLangSwitchers(): void {
  const cur = getLang();
  document
    .querySelectorAll<HTMLButtonElement>('#title-lang-switcher .lang-btn, #migration-lang-switcher .lang-btn')
    .forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === cur);
    });
}

function applyLanguageUI(): void {
  const isPreviewHost =
    typeof window !== 'undefined' && /^(?:preview|[0-9a-f]{8})-/.test(window.location.hostname);
  document.title = isPreviewHost
    ? `${t('ui.heroes_of_jin_yong_web_edition')} (Preview)`
    : t('ui.heroes_of_jin_yong_web_edition');
  translateDom();
  syncLangSwitchers();
  syncAudioBtnLabel();
  if (!charCreateScreen.classList.contains('hidden')) {
    renderCharacterCreateStats(starterStats);
  }
  if (gameState && !battle) {
    refreshHud();
  }
  if (menuUI.isOpen()) {
    menuUI.render();
  }
  if (battle) {
    battleUI.render(battle);
  }
  if (!endingScreen.classList.contains('hidden') && gameState) {
    showEnding();
  }
}

document.querySelectorAll<HTMLButtonElement>('#title-lang-switcher .lang-btn, #migration-lang-switcher .lang-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const lang = btn.dataset.lang as Lang | undefined;
    if (lang) setLang(lang);
  });
});

onLangChange(() => applyLanguageUI());

byId('btn-new-game').addEventListener('click', () => {
  audio.unlock();
  audio.sfx('click');
  starterStats = rollStarterStats();
  byId<HTMLInputElement>('player-name-input').value = t('char.xiao_xiami.name');
  renderCharacterCreateStats(starterStats);
  titleScreen.classList.add('hidden');
  charCreateScreen.classList.remove('hidden');
  charCreateScreen.querySelector('.char-create-body')?.scrollTo(0, 0);
});

byId('btn-reroll').addEventListener('click', () => {
  audio.sfx('click');
  starterStats = rollStarterStats();
  renderCharacterCreateStats(starterStats);
});

byId('btn-back-title').addEventListener('click', () => {
  charCreateScreen.classList.add('hidden');
  titleScreen.classList.remove('hidden');
});

byId('btn-start-journey').addEventListener('click', () => {
  audio.unlock();
  audio.sfx('book');
  const rawName = byId<HTMLInputElement>('player-name-input').value.trim();
  const name = !rawName || rawName === 'char.xiao_xiami.name' || rawName === t('char.xiao_xiami.name') ? 'char.xiao_xiami.name' : rawName;
  gameState = createNewGameState(name, starterStats);
  gameState.audioMuted = audio.muted;
  saveGameToSlot(0, gameState);
  charCreateScreen.classList.add('hidden');
  hudLayer.classList.remove('hidden');
  snapCameraToPlayer();
  refreshHud();
  syncAudioBtnLabel();
  audio.playBgm('scene');
  showToast(t('ui.welcome_to_the_jianghu_open_the_old_wooden_c'));
});

byId('btn-continue').addEventListener('click', () => {
  audio.unlock();
  const summaries = getSaveSlotSummaries()
    .filter((s): s is Extract<typeof s, { empty: false }> => !s.empty)
    .sort((a, b) => b.updatedAt - a.updatedAt);
  if (summaries.length === 0) {
    showToast(t('ui.no_save_data_yet_select_new_game_to_begin'));
    return;
  }
  const loaded = loadGameFromSlot(summaries[0].slot);
  if (loaded) {
    gameState = loaded;
    titleScreen.classList.add('hidden');
    hudLayer.classList.remove('hidden');
    snapCameraToPlayer();
    refreshHud();
    applySavedAudioMute(gameState);
    audio.playBgm(gameState.mode === 'overworld' ? 'overworld' : 'scene');
  }
});

byId('btn-guide').addEventListener('click', () => {
  guideScreen.classList.remove('hidden');
  guideScreen.querySelector('.guide-body')?.scrollTo(0, 0);
});
byId('btn-close-guide').addEventListener('click', () => guideScreen.classList.add('hidden'));
byId('btn-close-migration').addEventListener('click', () => migrationScreen.classList.add('hidden'));

byId('hud-btn-menu').addEventListener('click', () => menuUI.open('party'));
byId('hud-btn-books').addEventListener('click', () => menuUI.open('books'));
byId('hud-btn-save').addEventListener('click', () => menuUI.open('save'));
byId('hud-btn-audio').addEventListener('click', () => toggleAudio());
byId('minimap-wrap').addEventListener('click', () => menuUI.open('map'));

byId('btn-ending-continue').addEventListener('click', () => {
  endingScreen.classList.add('hidden');
  audio.playBgm('scene');
});
byId('btn-ending-new').addEventListener('click', () => {
  clearBattleTimers();
  endingScreen.classList.add('hidden');
  hudLayer.classList.add('hidden');
  gameState = null;
  battle = null;
  titleScreen.classList.remove('hidden');
  audio.playBgm('title');
});

window.addEventListener('resize', () => renderer.resize());

// Mobile WebKit / PWA often evicts offscreen <canvas> backing stores while backgrounded,
// leaving cached chunks, patterns, and the minimap permanently black after resume.
let wasHidden = false;
function handleGraphicsResume(): void {
  renderer.invalidateCaches();
  menuUI.invalidateWorldMapCache();
  if (gameState && !battle) {
    renderer.renderMinimap(gameState, performance.now());
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    wasHidden = true;
  } else if (wasHidden) {
    wasHidden = false;
    handleGraphicsResume();
  }
});
window.addEventListener('pageshow', (e) => {
  if (e.persisted) handleGraphicsResume();
});
for (const c of [canvas, minimapCanvas]) {
  c.addEventListener('contextlost', (e) => e.preventDefault());
  c.addEventListener('contextrestored', () => handleGraphicsResume());
}

// === Main Loop ===
function stepFromHeldOrPath(overshootMs: number, stepDuration: number): void {
  if (!gameState) return;
  if (heldDirs.length > 0) {
    walkPath = [];
    const f = heldDirs[heldDirs.length - 1];
    const delta = f === 'n' ? [0, -1] : f === 's' ? [0, 1] : f === 'w' ? [-1, 0] : [1, 0];
    if (tryStep(delta[0], delta[1], f)) {
      stepAnimMs = Math.min(overshootMs, stepDuration * 0.9);
    }
    return;
  }
  if (walkPath.length > 0) {
    const next = walkPath.shift()!;
    const pos = gameState.mode === 'overworld' ? gameState.overworldPos : gameState.scenePos;
    const dx = next.x - pos.x;
    const dy = next.y - pos.y;
    const facing: Facing = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : dy > 0 ? 's' : 'n';
    if (tryStep(dx, dy, facing)) {
      stepAnimMs = Math.min(overshootMs, stepDuration * 0.9);
    }
    if (walkPath.length === 0 && pendingInteract) {
      const tgt = pendingInteract;
      pendingInteract = null;
      if (
        tgt.kind !== 'landmark' ||
        getLocationInFootprint(gameState.overworldPos.x, gameState.overworldPos.y)?.id === tgt.loc.id
      ) {
        interact(tgt);
      }
    }
  }
}

function tick(now: number): void {
  const dt = Math.min(50, now - lastFrameTime);
  lastFrameTime = now;

  const stepDuration = gameState?.mode === 'overworld' ? OVERWORLD_STEP_MS : SCENE_STEP_MS;
  const canWalk = canWorldWalk(session());

  if (stepFromPos) {
    stepAnimMs += dt;
    if (stepAnimMs >= stepDuration) {
      const overshoot = stepAnimMs - stepDuration;
      stepFromPos = null;
      stepAnimMs = 0;
      if (canWalk) {
        stepFromHeldOrPath(overshoot, stepDuration);
      }
    }
  } else if (canWalk) {
    stepFromHeldOrPath(0, stepDuration);
  }

  let visualPlayerPos: Coord | null = null;
  if (battle) {
    for (const u of battle.units) {
      if (u.lunge > 0) u.lunge = Math.max(0, u.lunge - dt * 0.006);
    }
    const active = getActiveUnit(battle);
    const focusUnit = battleFocusUid
      ? battle.units.find((u) => u.uid === battleFocusUid && u.hp > 0) || null
      : null;
    if (battleFocusUid && !focusUnit) battleFocusUid = null;
    if (focusUnit) {
      renderer.updateCamera(focusUnit.x, focusUnit.y, dt);
    } else if (renderer.width < 820 && active) {
      renderer.updateCamera(active.x, active.y, dt * 0.85);
    } else {
      renderer.updateCamera(7.5, 7.5, dt * 0.7);
    }
  } else if (gameState) {
    const p = gameState.mode === 'overworld' ? gameState.overworldPos : gameState.scenePos;
    if (stepFromPos && stepAnimMs < stepDuration) {
      const frac = stepAnimMs / stepDuration;
      visualPlayerPos = {
        x: stepFromPos.x + (p.x - stepFromPos.x) * frac,
        y: stepFromPos.y + (p.y - stepFromPos.y) * frac,
      };
    } else {
      visualPlayerPos = p;
    }
    // Lock camera directly to continuous visualPlayerPos for zero-judder constant-velocity scrolling
    renderer.snapCamera(visualPlayerPos.x, visualPlayerPos.y);
  } else {
    const cx = OVERWORLD_SIZE / 2;
    renderer.updateCamera(cx + Math.sin(now * 0.0002) * 3, cx + Math.cos(now * 0.00018) * 3, dt);
  }

  const isMovingNow = walkPath.length > 0 || stepFromPos !== null;
  const walkDestination = walkPath.length > 0 ? walkPath[walkPath.length - 1] : null;
  effects.update(dt);
  renderer.render(gameState, currentScene(), battle, hoverTile, now, isMovingNow, visualPlayerPos, walkDestination);
  requestAnimationFrame(tick);
}

// Initial Setup
initLang();
applyLanguageUI();
const migrationLink = byId<HTMLAnchorElement>('migration-new-url-link');
migrationLink.href = MIGRATION_TARGET_URL;
migrationLink.textContent = MIGRATION_TARGET_URL;
byId<HTMLAnchorElement>('btn-migration-open-new').href = MIGRATION_TARGET_URL;
if (isGitHubPagesHost(window.location.hostname)) {
  migrationScreen.classList.remove('hidden');
}
byId<HTMLButtonElement>('btn-continue').disabled = !hasAnySave();
audio.playBgm('title');
renderer.snapCamera(40, 40);
requestAnimationFrame(tick);

if (
  'serviceWorker' in navigator &&
  (window.location.protocol === 'https:' ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1')
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
  });
}
