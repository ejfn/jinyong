import type {
  BattleArena,
  BattleDef,
  BattleState,
  BattleUnit,
  CharacterTemplate,
  Coord,
  GameState,
  Grid,
  ItemDef,
  ReachableNode,
  SkillDef,
  TileId,
} from '../types.ts';
import { BATTLE_GRID_SIZE, TILES } from '../core/constants.ts';
import { getReachableTiles, reconstructReachablePath, getAffectedTiles, manhattan, tileKey } from '../core/iso.ts';
import { SKILLS, getSkillPowerAtLevel, getSkillHealAtLevel } from '../data/skills.ts';
import { ITEMS } from '../data/items.ts';
import { ENEMIES } from '../data/characters.ts';
import { createCharacterInstance } from '../core/state.ts';
import {
  getEffectiveStats,
  getZuoyouHuboTriggerChance,
  applyExpAndCultivation,
  addItemToInventory,
  getItemQty,
  removeItemFromInventory,
  applyMoralityChange,
} from './progression.ts';
import {
  BALANCE,
  calculateMultiBossExpMultiplier,
  getSkillLevelDamageMultiplier,
  getSparringDecayMultiplier,
  getSummitTeamSize,
} from '../config/balance.ts';
import { clamp } from '../core/rng.ts';
import { t } from '../i18n/index.ts';

const SKILLS_RECORD: Record<string, SkillDef> = SKILLS;
const ITEMS_RECORD: Record<string, ItemDef> = ITEMS;
const ENEMIES_RECORD: Record<string, CharacterTemplate> = ENEMIES;

export function getBattleHintLines(
  logs: readonly string[],
  promptLine: string | null,
  maxLines = 12
): string[] {
  const cap = Math.max(1, maxLines);
  const cleanPrompt = promptLine && promptLine.trim().length > 0 ? promptLine : null;
  const logQuota = cleanPrompt ? cap - 1 : cap;
  const recentLogs = logs
    .slice(0, logQuota)
    .filter((line) => line.trim().length > 0)
    .reverse();
  if (cleanPrompt) {
    recentLogs.push(cleanPrompt);
  }
  return recentLogs;
}

function buildArenaGrid(arena: BattleArena = 'plains'): Grid {
  const size = BATTLE_GRID_SIZE;
  const floorMap: Record<BattleArena, TileId> = {
    plains: TILES.GRASS,
    inn: TILES.WOOD_FLOOR,
    temple: TILES.STONE_FLOOR,
    snow: TILES.SNOW,
    desert: TILES.DESERT,
    island: TILES.FLOWER,
    peach: TILES.FLOWER,
    cliff: TILES.STONE_FLOOR,
    summit: TILES.STONE_FLOOR,
  };
  const obstacleMap: Record<BattleArena, TileId> = {
    plains: TILES.FOREST,
    inn: TILES.PILLAR,
    temple: TILES.PILLAR,
    snow: TILES.MOUNTAIN,
    desert: TILES.MOUNTAIN,
    island: TILES.BAMBOO,
    peach: TILES.PEACH_TREE,
    cliff: TILES.MOUNTAIN,
    summit: TILES.PILLAR,
  };
  const floor = floorMap[arena] ?? TILES.GRASS;
  const obs = obstacleMap[arena] ?? TILES.MOUNTAIN;
  const grid: Grid = Array.from({ length: size }, () => new Uint8Array(size).fill(floor));

  const rocks: [number, number][] = [
    [5, 4], [10, 4], [5, 11], [10, 11],
    [7, 7], [8, 8],
  ];
  for (const [rx, ry] of rocks) {
    grid[ry][rx] = obs;
  }
  return grid;
}

export function computeSparringBossScale(gameState: GameState): { hp: number; atk: number; def: number } {
  const bookCount = (gameState.collectedBooks || []).length;
  const party = gameState.party || [];
  const avgLevel =
    party.length > 0 ? party.reduce((sum, m) => sum + (m.level || 1), 0) / party.length : 1;
  const extraLevel = Math.max(0, avgLevel - BALANCE.bosses.sparringScaleBaseLevel);
  const perBook = BALANCE.bosses.sparringScalePerBook;
  const perLvl = BALANCE.bosses.sparringScalePerAvgLevel;
  const maxMul = BALANCE.bosses.sparringScaleMaxMultiplier;
  return {
    hp: Math.min(maxMul.hp, 1 + bookCount * perBook.hp + extraLevel * perLvl.hp),
    atk: Math.min(maxMul.atk, 1 + bookCount * perBook.atk + extraLevel * perLvl.atk),
    def: Math.min(maxMul.def, 1 + bookCount * perBook.def + extraLevel * perLvl.def),
  };
}

export function resolveSummitEnemies(
  gameState: Pick<GameState, 'party' | 'roster'>,
  battleId: string,
  fallbackEnemies: readonly string[] = []
): string[] {
  const { pools, rivalAffinity, coreBaseScore, reserveBaseScore, rivalAffinityBonus } =
    BALANCE.bosses.summit;
  const pool = (pools as Record<string, { core: readonly string[]; reserve: readonly string[] } | undefined>)[battleId];
  if (!pool) return [...fallbackEnemies];
  const teamSize = getSummitTeamSize(gameState.party?.length || 1);

  const allyIds = new Set<string>();
  for (const m of gameState.party || []) allyIds.add(m.id);
  for (const id of Object.keys(gameState.roster || {})) allyIds.add(id);

  const partyRivals = new Set<string>();
  for (const m of gameState.party || []) {
    const rivals = rivalAffinity[m.id];
    if (rivals) {
      for (const rid of rivals) partyRivals.add(rid);
    }
  }

  const seen = new Set<string>();
  const candidates: { id: string; score: number; order: number }[] = [];
  let order = 0;
  for (const [ids, baseScore] of [
    [pool.core, coreBaseScore],
    [pool.reserve, reserveBaseScore],
  ] as const) {
    for (const id of ids) {
      if (seen.has(id) || allyIds.has(id) || !ENEMIES_RECORD[id]) continue;
      seen.add(id);
      const score = baseScore + (partyRivals.has(id) ? rivalAffinityBonus : 0);
      candidates.push({ id, score, order: order++ });
    }
  }

  candidates.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.order - b.order));
  const picked = candidates.slice(0, teamSize).map((c) => c.id);

  if (picked.length < teamSize) {
    for (const [id, tpl] of Object.entries(ENEMIES_RECORD)) {
      if (picked.length >= teamSize) break;
      if (!tpl.bossTier || allyIds.has(id) || picked.includes(id)) continue;
      picked.push(id);
    }
  }
  return picked;
}

export function createBattleState(gameState: GameState, battleDef: BattleDef): BattleState {
  const grid = buildArenaGrid(battleDef.arena);
  const allies: BattleUnit[] = [];
  const allySpawns: Coord[] = [
    { x: 3, y: 8 }, { x: 2, y: 6 }, { x: 2, y: 10 },
    { x: 4, y: 5 }, { x: 4, y: 11 }, { x: 1, y: 8 },
  ];

  gameState.party.forEach((m, i) => {
    if (m.hp <= 0) m.hp = Math.max(1, Math.round(m.maxHp * BALANCE.combat.battleStartReviveHpRatio));
    const sp = allySpawns[i % allySpawns.length];
    allies.push({
      uid: `ally_${m.id}`,
      team: 'ally',
      sourceRef: m,
      id: m.id,
      name: m.name,
      sprite: m.sprite,
      portrait: m.portrait,
      alignment: m.alignment || 'neutral',
      passiveAura: m.passiveAura || null,
      level: m.level,
      hp: m.hp,
      maxHp: m.maxHp,
      mp: m.mp,
      maxMp: m.maxMp,
      stamina: m.stamina ?? 100,
      maxStamina: m.maxStamina ?? 100,
      atk: m.atk,
      def: m.def,
      spd: m.spd,
      aptitude: m.aptitude ?? 60,
      medical: m.medical ?? 15,
      poison: m.poison ?? 10,
      detox: m.detox ?? 15,
      fist: m.fist ?? 20,
      sword: m.sword ?? 15,
      blade: m.blade ?? 15,
      special: m.special ?? 15,
      equippedWeapon: m.equippedWeapon || null,
      equippedArmor: m.equippedArmor || null,
      poisonLevel: m.poisonLevel || 0,
      skills: (m.skills || []).map((s) => ({ ...s })),
      lastBattleSkillId: m.lastBattleSkillId ?? null,
      x: sp.x,
      y: sp.y,
      facing: 'e',
      moved: false,
      acted: false,
      lunge: 0,
    });
  });

  const enemies: BattleUnit[] = [];
  const enemySpawns: Coord[] = [
    { x: 12, y: 8 }, { x: 13, y: 6 }, { x: 13, y: 10 },
    { x: 11, y: 5 }, { x: 11, y: 11 }, { x: 14, y: 8 },
  ];
  const bossScale = battleDef.isSparring ? computeSparringBossScale(gameState) : null;
  const isSummit = battleDef.arena === 'summit';
  const summitMul = BALANCE.bosses.huashanSummitMultiplier;
  const t1PromoMul = BALANCE.bosses.summit.t1PromotionMultiplier;
  const enemyIds = isSummit
    ? resolveSummitEnemies(gameState, battleDef.id, battleDef.enemies)
    : battleDef.enemies;
  enemyIds.forEach((eid, idx) => {
    const tpl = ENEMIES_RECORD[eid];
    if (!tpl) return;
    const inst = createCharacterInstance(tpl);
    const shouldScale = Boolean(bossScale && tpl.bossTier);
    const promoteT1 = isSummit && tpl.bossTier === 'T1';
    const hpMul = shouldScale && bossScale ? bossScale.hp : isSummit ? summitMul.hp * (promoteT1 ? t1PromoMul.hp : 1) : 1;
    const atkMul = shouldScale && bossScale ? bossScale.atk : isSummit ? summitMul.atk * (promoteT1 ? t1PromoMul.atk : 1) : 1;
    const defMul = shouldScale && bossScale ? bossScale.def : isSummit ? summitMul.def * (promoteT1 ? t1PromoMul.def : 1) : 1;
    const maxHp = Math.round(inst.maxHp * hpMul);
    const atk = Math.round(inst.atk * atkMul);
    const def = Math.round(inst.def * defMul);
    const effectiveBossTier = promoteT1 ? 'T0' : tpl.bossTier;
    const sp = enemySpawns[idx % enemySpawns.length];
    enemies.push({
      uid: `enemy_${eid}_${idx}`,
      team: 'enemy',
      sourceRef: null,
      id: inst.id,
      name: inst.name,
      sprite: inst.sprite,
      portrait: inst.portrait,
      alignment: inst.alignment,
      bossTier: effectiveBossTier,
      passiveAura: null,
      level: isSummit ? inst.level + BALANCE.bosses.summit.levelBonus : inst.level,
      hp: maxHp,
      maxHp,
      mp: inst.maxMp,
      maxMp: inst.maxMp,
      stamina: 100,
      maxStamina: 100,
      atk,
      def,
      spd: inst.spd,
      aptitude: inst.aptitude,
      medical: inst.medical,
      poison: inst.poison,
      detox: inst.detox,
      fist: inst.fist,
      sword: inst.sword,
      blade: inst.blade,
      special: inst.special,
      equippedWeapon: inst.equippedWeapon,
      equippedArmor: inst.equippedArmor,
      poisonLevel: 0,
      skills: inst.skills,
      lastBattleSkillId: null,
      x: sp.x,
      y: sp.y,
      facing: 'w',
      moved: false,
      acted: false,
      lunge: 0,
    });
  });

  const battle: BattleState = {
    def: battleDef,
    gameState,
    width: BATTLE_GRID_SIZE,
    height: BATTLE_GRID_SIZE,
    grid,
    units: [...allies, ...enemies],
    round: 1,
    turnQueue: [],
    activeUid: null,
    phase: 'move',
    selectedSkillId: null,
    selectedItemId: null,
    autoBattle: false,
    logs: [t('ui.battle_begins_name', { name: t(battleDef.name) })],
    vfxQueue: [],
    result: null,
  };

  rebuildTurnQueue(battle);
  advanceTurn(battle, true);
  return battle;
}

export function getLivingUnits(battle: BattleState, team: 'ally' | 'enemy' | null = null): BattleUnit[] {
  return battle.units.filter((u) => u.hp > 0 && (!team || u.team === team));
}

export function getActiveUnit(battle: BattleState): BattleUnit | null {
  return battle.units.find((u) => u.uid === battle.activeUid && u.hp > 0) || null;
}

export function getUnitAt(battle: BattleState, x: number, y: number): BattleUnit | null {
  return battle.units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null;
}

export function rememberUnitBattleSkill(unit: BattleUnit, skillId: string): void {
  const hasSkill = (unit.skills || []).some((s) => s.id === skillId);
  const sd = SKILLS_RECORD[skillId];
  if (!hasSkill || !sd || sd.passive) return;
  unit.lastBattleSkillId = skillId;
  if (unit.sourceRef) {
    unit.sourceRef.lastBattleSkillId = skillId;
  }
}

export function getDefaultBattleSkillId(
  unit: BattleUnit,
  options?: { attackOnly?: boolean }
): string | null {
  const attackOnly = Boolean(options?.attackOnly);
  const isUsable = (skillId: string | null | undefined): boolean => {
    if (!skillId) return false;
    if (!(unit.skills || []).some((s) => s.id === skillId)) return false;
    const sd = SKILLS_RECORD[skillId];
    if (!sd || sd.passive) return false;
    if (attackOnly && sd.category === 'medical') return false;
    return unit.mp >= sd.mpCost;
  };

  if (isUsable(unit.lastBattleSkillId)) {
    return unit.lastBattleSkillId ?? null;
  }
  const fallback = (unit.skills || []).find((s) => isUsable(s.id));
  return fallback ? fallback.id : null;
}

export function isBattleTileWalkable(
  battle: BattleState,
  x: number,
  y: number,
  moverUid: string | null = null
): boolean {
  if (x < 0 || y < 0 || x >= battle.width || y >= battle.height) return false;
  const t = battle.grid[y][x];
  if (t === TILES.MOUNTAIN || t === TILES.PILLAR || t === TILES.FOREST || t === TILES.BAMBOO || t === TILES.PEACH_TREE || t === TILES.WALL) {
    return false;
  }
  const occ = getUnitAt(battle, x, y);
  if (occ && occ.uid !== moverUid) return false;
  return true;
}

export function getUnitMoveRange(unit: BattleUnit): number {
  const spd = unit.spd || 25;
  const hasLingbo = (unit.skills || []).some((s) => s.id === 'lingbo_steps');
  const bonus = hasLingbo ? BALANCE.combat.lingboMoveBonus : 0;
  const maxRange = hasLingbo ? BALANCE.combat.lingboMoveRangeMax : BALANCE.combat.moveRangeMax;
  return clamp(
    Math.floor(BALANCE.combat.moveRangeBase + spd / BALANCE.combat.moveRangeSpdDivisor) + bonus,
    BALANCE.combat.moveRangeMin,
    maxRange
  );
}

export function getReachableForActive(battle: BattleState): Map<string, ReachableNode> {
  const u = getActiveUnit(battle);
  if (!u || u.moved) return new Map();
  return getReachableTiles(
    battle.width,
    battle.height,
    { x: u.x, y: u.y },
    getUnitMoveRange(u),
    (x, y) => isBattleTileWalkable(battle, x, y, u.uid)
  );
}

export function rebuildTurnQueue(battle: BattleState): void {
  const living = getLivingUnits(battle);
  const allies = getLivingUnits(battle, 'ally');
  const enemies = getLivingUnits(battle, 'enemy');

  living.sort((a, b) => {
    const sa = getEffectiveStats(a, a.team === 'ally' ? allies : enemies).spd;
    const sb = getEffectiveStats(b, b.team === 'ally' ? allies : enemies).spd;
    return sb - sa;
  });
  battle.turnQueue = living.map((u) => u.uid);
}

export function checkBattleOutcome(battle: BattleState): 'victory' | 'defeat' | null {
  const alliesAlive = getLivingUnits(battle, 'ally');
  const enemiesAlive = getLivingUnits(battle, 'enemy');
  if (enemiesAlive.length === 0) {
    finalizeVictory(battle);
    return 'victory';
  }
  if (alliesAlive.length === 0) {
    battle.phase = 'defeat';
    battle.logs.unshift(t('ui.the_party_is_overwhelmed_and_retreats_to_rec'));
    syncBackToParty(battle, true);
    battle.result = { outcome: 'defeat' };
    return 'defeat';
  }
  return null;
}

export function advanceTurn(battle: BattleState, initial = false): 'victory' | 'defeat' | 'continue' | null {
  const outcome = checkBattleOutcome(battle);
  if (outcome) return outcome;

  if (!initial && battle.turnQueue.length > 0) {
    battle.turnQueue.shift();
  }

  battle.turnQueue = battle.turnQueue.filter((uid) => {
    const u = battle.units.find((x) => x.uid === uid);
    return Boolean(u && u.hp > 0);
  });

  if (battle.turnQueue.length === 0) {
    battle.round += 1;
    rebuildTurnQueue(battle);
  }

  const nextUid = battle.turnQueue[0];
  battle.activeUid = nextUid;
  const active = getActiveUnit(battle);
  if (!active) return checkBattleOutcome(battle);

  active.moved = false;
  active.acted = false;

  // Apply Poison DoT at start of turn
  if (active.poisonLevel > 0) {
    const tick = Math.max(
      BALANCE.combat.poisonMinTick,
      Math.round(active.poisonLevel * BALANCE.combat.poisonTickMultiplier)
    );
    active.hp = Math.max(0, active.hp - tick);
    active.poisonLevel = Math.max(0, active.poisonLevel - BALANCE.combat.poisonDecayPerTurn);
    battle.logs.unshift(t('ui.name_suffers_from_poison_losing_n_vitality', { name: t(active.name), n: tick }));
    battle.vfxQueue.push({ type: 'poison', x: active.x, y: active.y, text: t('ui.n_psn', { n: tick }), color: '#6ee07e' });
    if (active.hp <= 0) {
      battle.logs.unshift(t('ui.name_succumbs_to_poison', { name: t(active.name) }));
      return advanceTurn(battle, false);
    }
  }

  battle.selectedSkillId = null;
  battle.selectedItemId = null;
  battle.phase = active.team === 'ally' ? 'move' : 'busy';
  return 'continue';
}

export function moveUnit(battle: BattleState, unit: BattleUnit | null, tx: number, ty: number): { ok: boolean; path: Coord[] } {
  if (!unit || unit.moved) return { ok: false, path: [] };
  const reachable = getReachableTiles(
    battle.width,
    battle.height,
    { x: unit.x, y: unit.y },
    getUnitMoveRange(unit),
    (x, y) => isBattleTileWalkable(battle, x, y, unit.uid)
  );
  const dest = reachable.get(tileKey(tx, ty));
  if (!dest) return { ok: false, path: [] };
  const path = reconstructReachablePath(reachable, { x: tx, y: ty });
  if (tx !== unit.x || ty !== unit.y) {
    unit.facing = Math.abs(tx - unit.x) >= Math.abs(ty - unit.y)
      ? (tx > unit.x ? 'e' : 'w')
      : (ty > unit.y ? 's' : 'n');
  }
  unit.x = tx;
  unit.y = ty;
  unit.moved = true;
  return { ok: true, path };
}

export function getWeaponSynergyMultiplier(
  attacker: Pick<BattleUnit, 'equippedWeapon'>,
  skillId: string
): { multiplier: number; matched: boolean; weaponName: string | null } {
  if (!attacker.equippedWeapon) {
    return { multiplier: 1.0, matched: false, weaponName: null };
  }
  const weapon = ITEMS_RECORD[attacker.equippedWeapon];
  if (!weapon || weapon.type !== 'weapon' || !weapon.synergySkillIds?.includes(skillId)) {
    return { multiplier: 1.0, matched: false, weaponName: null };
  }
  return {
    multiplier: weapon.synergyMultiplier ?? BALANCE.combat.weaponSynergyDefaultMultiplier,
    matched: true,
    weaponName: weapon.name,
  };
}

export function getYangLongSynergyMultiplier(
  attacker: Pick<BattleUnit, 'id'>,
  skillId: string,
  attackerTeamUnits: readonly Pick<BattleUnit, 'id' | 'hp'>[]
): { multiplier: number; active: boolean } {
  if (attacker.id !== 'yang_guo' && attacker.id !== 'xiao_longnv') {
    return { multiplier: 1.0, active: false };
  }
  if (!BALANCE.combat.yangLongSynergySkillIds.includes(skillId)) {
    return { multiplier: 1.0, active: false };
  }
  const hasYang = attackerTeamUnits.some((u) => u.id === 'yang_guo' && u.hp > 0);
  const hasLong = attackerTeamUnits.some((u) => u.id === 'xiao_longnv' && u.hp > 0);
  if (!hasYang || !hasLong) {
    return { multiplier: 1.0, active: false };
  }
  return { multiplier: BALANCE.combat.yangLongSynergyMultiplier, active: true };
}

export function getArmorReflectDamage(
  defender: Pick<BattleUnit, 'equippedArmor'>,
  dmgTaken: number
): { reflectDmg: number; armorName: string | null } {
  if (dmgTaken <= 0 || !defender.equippedArmor) {
    return { reflectDmg: 0, armorName: null };
  }
  const armor = ITEMS_RECORD[defender.equippedArmor];
  if (!armor || armor.type !== 'armor' || !armor.reflectRatio || armor.reflectRatio <= 0) {
    return { reflectDmg: 0, armorName: null };
  }
  const reflectDmg = Math.max(
    BALANCE.combat.reflectMinDamage,
    Math.round(dmgTaken * armor.reflectRatio)
  );
  return { reflectDmg, armorName: armor.name };
}

export function calculateSkillDamage(
  attacker: BattleUnit,
  defender: BattleUnit,
  skill: SkillDef,
  skillLevel: number,
  attackerTeamUnits: BattleUnit[],
  defenderTeamUnits: BattleUnit[]
): { dmg: number; isCrit: boolean; weaponSynergy: boolean; coupleSynergy: boolean } {
  const aStats = getEffectiveStats(attacker, attackerTeamUnits);
  const dStats = getEffectiveStats(defender, defenderTeamUnits);
  const rawPower = getSkillPowerAtLevel(skill, skillLevel);
  const tierMult = getSkillLevelDamageMultiplier(skillLevel, skill.tier ?? 'common');
  const mastery = attacker[skill.category] ?? 20;
  const alignMatch =
    skill.alignment !== 'neutral' && skill.alignment === attacker.alignment
      ? BALANCE.combat.alignmentMatchMultiplier
      : 1.0;
  const weaponSyn = getWeaponSynergyMultiplier(attacker, skill.id);
  const coupleSyn = getYangLongSynergyMultiplier(attacker, skill.id, attackerTeamUnits);
  const staminaMod = clamp(
    BALANCE.combat.staminaModMin + (attacker.stamina ?? 100) / BALANCE.combat.staminaModDivisor,
    BALANCE.combat.staminaModMin,
    BALANCE.combat.staminaModMax
  );
  const variance = BALANCE.combat.damageVarianceMin + Math.random() * BALANCE.combat.damageVarianceSpan;
  const isCrit =
    Math.random() < BALANCE.combat.critBaseChance + (attacker.spd || 20) / BALANCE.combat.critSpdDivisor;
  const critMod = isCrit ? BALANCE.combat.critMultiplier : 1.0;

  const base =
    rawPower * BALANCE.combat.skillPowerWeight +
    aStats.atk * BALANCE.combat.atkWeight +
    mastery * BALANCE.combat.masteryWeight -
    dStats.def * BALANCE.combat.defWeight;
  const dmg = Math.max(
    BALANCE.combat.minDamage,
    Math.round(base * tierMult * alignMatch * weaponSyn.multiplier * coupleSyn.multiplier * staminaMod * variance * critMod)
  );
  return {
    dmg,
    isCrit,
    weaponSynergy: weaponSyn.matched,
    coupleSynergy: coupleSyn.active,
  };
}

type SkillHit =
  | { target: string; heal: number; dmg?: undefined; isCrit?: undefined; ko?: undefined; reflectDmg?: undefined }
  | { target: string; dmg: number; isCrit: boolean; ko: boolean; heal?: undefined; reflectDmg?: number };

export function executeSkill(
  battle: BattleState,
  attacker: BattleUnit,
  skillId: string,
  targetX: number,
  targetY: number
): { ok: true; strikes: number; hits: SkillHit[] } | { ok: false; reason: string } {
  const skill = SKILLS_RECORD[skillId];
  if (!skill || skill.passive) return { ok: false, reason: t('ui.invalid_martial_art') };
  const learned = attacker.skills.find((s) => s.id === skillId);
  const level = learned ? learned.level : 1;

  if (attacker.mp < skill.mpCost) return { ok: false, reason: t('ui.insufficient_internal_energy') };
  const dist = manhattan(attacker, { x: targetX, y: targetY });
  if (skill.pattern !== 'self_aoe' && dist > skill.range) return { ok: false, reason: t('ui.out_of_attack_range') };

  attacker.mp -= skill.mpCost;
  attacker.stamina = Math.max(10, attacker.stamina - (skill.staminaCost || 0));
  attacker.acted = true;
  attacker.lunge = 1;

  const attackerTeam = getLivingUnits(battle, attacker.team);
  const enemyTeam = getLivingUnits(battle, attacker.team === 'ally' ? 'enemy' : 'ally');
  const affected = getAffectedTiles(
    { x: attacker.x, y: attacker.y },
    { x: targetX, y: targetY },
    skill.pattern,
    skill.range,
    skill.radius,
    battle.width,
    battle.height
  );

  // 左右互搏：学会即满级，非医疗招式必定双连击
  const huboChance = skill.category !== 'medical' ? getZuoyouHuboTriggerChance(attacker) : 0;
  const strikes = huboChance >= 1 ? 2 : 1;
  const hits: SkillHit[] = [];
  let loggedWeaponSynergy = false;
  let loggedCoupleSynergy = false;
  const weaponSynInfo = getWeaponSynergyMultiplier(attacker, skill.id);

  for (let s = 0; s < strikes; s++) {
    if (attacker.hp <= 0) break;
    if (s === 1) {
      battle.logs.unshift(t('ui.name_triggers_left_right_combat_for_a_double', { name: t(attacker.name) }));
    }

    if (skill.category === 'medical') {
      const healBase =
        getSkillHealAtLevel(skill, level) +
        Math.round((attacker.medical || 20) * BALANCE.combat.medicalSkillStatScale);
      for (const tile of affected) {
        const ally = getUnitAt(battle, tile.x, tile.y);
        if (ally && ally.team === attacker.team && ally.hp > 0) {
          const gained = Math.min(ally.maxHp - ally.hp, healBase);
          ally.hp = Math.min(ally.maxHp, ally.hp + healBase);
          if (skill.curePoison) ally.poisonLevel = 0;
          hits.push({ target: ally.name, heal: gained });
          battle.vfxQueue.push({ type: 'heal', x: ally.x, y: ally.y, text: `+${healBase}`, color: '#6ee8a8' });
        }
      }
      battle.logs.unshift(
        t('ui.name_uses_skill_healing_n_allies', {
          name: t(attacker.name),
          skill: t(skill.name),
          n: hits.length,
        })
      );
      continue;
    }

    for (const tile of affected) {
      const target = getUnitAt(battle, tile.x, tile.y);
      if (!target || target.team === attacker.team || target.hp <= 0) continue;
      const { dmg, isCrit, weaponSynergy, coupleSynergy } = calculateSkillDamage(
        attacker,
        target,
        skill,
        level,
        attackerTeam,
        enemyTeam
      );
      if (weaponSynergy && !loggedWeaponSynergy && weaponSynInfo.weaponName) {
        loggedWeaponSynergy = true;
        battle.logs.unshift(
          t('ui.name_s_weapon_resonates_with_the_art_boostin', {
            name: t(attacker.name),
            weapon: t(weaponSynInfo.weaponName),
          })
        );
      }
      if (coupleSynergy && !loggedCoupleSynergy) {
        loggedCoupleSynergy = true;
        battle.logs.unshift(
          t('ui.name_moves_in_harmony_with_their_partner_tri', {
            name: t(attacker.name),
          })
        );
      }
      target.hp = Math.max(0, target.hp - dmg);
      if (skill.poisonPower) {
        const pwr = Math.max(
          BALANCE.combat.poisonMinApply,
          skill.poisonPower + Math.round((attacker.poison || 15) * BALANCE.combat.poisonSkillScale)
        );
        target.poisonLevel = clamp((target.poisonLevel || 0) + pwr, 0, 100);
      }
      if (skill.mpDrain && target.mp > 0) {
        const drain = Math.min(target.mp, skill.mpDrain);
        target.mp -= drain;
        attacker.mp = Math.min(attacker.maxMp, attacker.mp + drain);
      }
      let appliedReflect = 0;
      const { reflectDmg: rawReflect, armorName } = getArmorReflectDamage(target, dmg);
      if (rawReflect > 0 && attacker.hp > 0 && armorName) {
        const reflectDmg = rawReflect;
        attacker.hp = Math.max(0, attacker.hp - reflectDmg);
        appliedReflect = reflectDmg;
        battle.logs.unshift(
          t('ui.defender_s_armor_reflects_dmg_damage_back_at', {
            defender: t(target.name),
            armor: t(armorName),
            attacker: t(attacker.name),
            dmg: reflectDmg,
          })
        );
        battle.vfxQueue.push({
          type: 'slash',
          x: attacker.x,
          y: attacker.y,
          text: t('ui.reflect_dmg', { dmg: reflectDmg }),
          color: '#ff9f43',
          shake: 3,
        });
      }
      hits.push({
        target: target.name,
        dmg,
        isCrit,
        ko: target.hp <= 0,
        ...(appliedReflect > 0 ? { reflectDmg: appliedReflect } : {}),
      });
      battle.vfxQueue.push({
        type: skill.vfxType || 'palm',
        x: target.x,
        y: target.y,
        text: isCrit ? t('ui.crit_dmg', { dmg }) : `-${dmg}`,
        color: isCrit ? '#ffd166' : '#ff7b6b',
        shake: isCrit || dmg >= 140 ? 7 : 3,
      });
      if (attacker.hp <= 0) break;
    }

    if (skill.healPower && attacker.hp > 0) {
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + skill.healPower);
    }

    if (hits.length === 0) {
      battle.vfxQueue.push({ type: skill.vfxType || 'palm', x: targetX, y: targetY, text: t(skill.name), color: '#f4d27a' });
    }
  }

  if (skill.category !== 'medical') {
    const total = hits.reduce((acc, h) => acc + (h.dmg || 0), 0);
    battle.logs.unshift(
      t('ui.name_unleashes_skill_lv_lv_for_total_total_d', {
        name: t(attacker.name),
        skill: t(skill.name),
        lv: level,
        total,
      })
    );
  }
  return { ok: true, strikes, hits };
}

export function executeBattleItem(
  battle: BattleState,
  user: BattleUnit,
  itemId: string,
  targetX: number,
  targetY: number
): { ok: true } | { ok: false; reason: string } {
  const item = ITEMS_RECORD[itemId];
  if (!item) return { ok: false, reason: t('ui.invalid_item') };
  const gs = battle.gameState;
  const invEntry = gs.inventory.find((i) => i.id === itemId);
  if (!invEntry || invEntry.qty <= 0) return { ok: false, reason: t('ui.out_of_this_item') };

  const target = getUnitAt(battle, targetX, targetY);

  if (item.type === 'consumable') {
    const recipient = target && target.team === user.team ? target : user;
    removeItemFromInventory(gs, itemId, 1);
    if (item.hpRestore) recipient.hp = Math.min(recipient.maxHp, recipient.hp + item.hpRestore);
    if (item.mpRestore) recipient.mp = Math.min(recipient.maxMp, recipient.mp + item.mpRestore);
    if (item.staminaRestore) recipient.stamina = Math.min(recipient.maxStamina, recipient.stamina + item.staminaRestore);
    if (item.curePoison) recipient.poisonLevel = 0;
    user.acted = true;
    battle.logs.unshift(
      t('ui.user_uses_item_on_target', { user: t(user.name), target: t(recipient.name), item: t(item.name) })
    );
    battle.vfxQueue.push({ type: 'heal', x: recipient.x, y: recipient.y, text: t(item.name), color: '#7be8b4' });
    return { ok: true };
  }

  if (item.type === 'throwing') {
    if (manhattan(user, { x: targetX, y: targetY }) > (item.range || 4)) {
      return { ok: false, reason: t('ui.out_of_hidden_weapon_range') };
    }
    removeItemFromInventory(gs, itemId, 1);
    const affected = getAffectedTiles(
      { x: user.x, y: user.y },
      { x: targetX, y: targetY },
      item.radius ? 'diamond' : 'single',
      item.range || 4,
      item.radius || 0,
      battle.width,
      battle.height
    );
    for (const tile of affected) {
      const victim = getUnitAt(battle, tile.x, tile.y);
      if (victim && victim.team !== user.team && victim.hp > 0) {
        const dmg = item.damage;
        victim.hp = Math.max(0, victim.hp - dmg);
        if (item.poisonPower) {
          victim.poisonLevel = clamp((victim.poisonLevel || 0) + item.poisonPower, 0, 100);
        }
        battle.vfxQueue.push({
          type: 'fire',
          x: victim.x,
          y: victim.y,
          text: `-${dmg}`,
          color: '#ffad5a',
          shake: 4,
        });
      }
    }
    user.acted = true;
    battle.logs.unshift(t('ui.user_throws_item', { user: t(user.name), item: t(item.name) }));
    return { ok: true };
  }

  return { ok: false, reason: t('ui.cannot_use_in_battle') };
}

export function executeRest(battle: BattleState, unit: BattleUnit): { ok: true } {
  const mpRec = Math.max(BALANCE.combat.restMpMin, Math.round(unit.maxMp * BALANCE.combat.restMpRatio));
  const hpRec = Math.max(BALANCE.combat.restHpMin, Math.round(unit.maxHp * BALANCE.combat.restHpRatio));
  unit.mp = Math.min(unit.maxMp, unit.mp + mpRec);
  unit.hp = Math.min(unit.maxHp, unit.hp + hpRec);
  unit.stamina = Math.min(unit.maxStamina, unit.stamina + BALANCE.combat.restStaminaGain);
  unit.acted = true;
  battle.logs.unshift(
    t('ui.name_meditates_restoring_hp_hp_mp_mp_and_st', {
      name: t(unit.name),
      hp: hpRec,
      mp: mpRec,
      st: BALANCE.combat.restStaminaGain,
    })
  );
  battle.vfxQueue.push({ type: 'heal', x: unit.x, y: unit.y, text: t('ui.rest_2'), color: '#8fd3ff' });
  return { ok: true };
}

export function runAiTurn(battle: BattleState): { done: true } {
  const unit = getActiveUnit(battle);
  if (!unit) return { done: true };

  const allies = getLivingUnits(battle, unit.team);
  const foes = getLivingUnits(battle, unit.team === 'ally' ? 'enemy' : 'ally');
  if (foes.length === 0) return { done: true };

  let nearestFoe = foes[0];
  let bestDist = manhattan(unit, nearestFoe);
  for (const f of foes) {
    const d = manhattan(unit, f);
    if (d < bestDist) {
      bestDist = d;
      nearestFoe = f;
    }
  }

  const healSkillEntry = unit.skills.find((s) => {
    const sd = SKILLS_RECORD[s.id];
    return sd && sd.category === 'medical' && unit.mp >= sd.mpCost;
  });
  const healSkillDef = healSkillEntry ? SKILLS_RECORD[healSkillEntry.id] : null;
  const woundedAlly = allies.find((a) => a.hp < a.maxHp * 0.55);

  const reachable = getReachableForActive(battle);

  const attackSkills = unit.skills
    .map((s) => ({ entry: s, def: SKILLS_RECORD[s.id] }))
    .filter((x) => x.def && !x.def.passive && x.def.category !== 'medical' && unit.mp >= x.def.mpCost)
    .sort((a, b) => getSkillPowerAtLevel(b.def, b.entry.level) - getSkillPowerAtLevel(a.def, a.entry.level));

  if (healSkillDef && woundedAlly) {
    if (!unit.moved && reachable.size > 0) {
      let bestTile: Coord = { x: unit.x, y: unit.y };
      let bestScore = -9999;
      for (const node of reachable.values()) {
        const d = manhattan(node, woundedAlly);
        const inRangeBonus = d <= (healSkillDef.range || 3) ? 200 : 0;
        const score = inRangeBonus - d * 12 - node.cost * 0.5;
        if (score > bestScore) {
          bestScore = score;
          bestTile = { x: node.x, y: node.y };
        }
      }
      moveUnit(battle, unit, bestTile.x, bestTile.y);
    }
    if (manhattan(unit, woundedAlly) <= (healSkillDef.range || 3)) {
      executeSkill(battle, unit, healSkillDef.id, woundedAlly.x, woundedAlly.y);
      return { done: true };
    }
  }

  const candidateTiles: { x: number; y: number; cost: number }[] =
    !unit.moved && reachable.size > 0
      ? Array.from(reachable.values()).map((n) => ({ x: n.x, y: n.y, cost: n.cost }))
      : [{ x: unit.x, y: unit.y, cost: 0 }];

  const usableSkills =
    attackSkills.length > 0 ? attackSkills : [{ entry: { id: 'baseball_fist', level: 1, exp: 0 }, def: SKILLS.baseball_fist }];

  let bestPlan: { move: Coord; skill: SkillDef; target: Coord; score: number } | null = null;
  for (const tile of candidateTiles) {
    for (const sk of usableSkills) {
      const def = sk.def;
      const pwr = getSkillPowerAtLevel(def, sk.entry.level);
      const targets: Coord[] =
        def.pattern === 'self_aoe'
          ? [tile]
          : foes.filter((f) => manhattan(tile, f) <= def.range).map((f) => ({ x: f.x, y: f.y }));

      for (const tgt of targets) {
        const affected = getAffectedTiles(tile, tgt, def.pattern, def.range, def.radius, battle.width, battle.height);
        let hitFoes = 0;
        let lowHpBonus = 0;
        for (const af of affected) {
          const foe = foes.find((f) => f.x === af.x && f.y === af.y);
          if (!foe) continue;
          hitFoes += 1;
          if (foe.hp <= Math.max(40, pwr * 0.45)) lowHpBonus += 60;
        }
        if (hitFoes === 0) continue;
        const score = hitFoes * 240 + lowHpBonus + pwr * 0.25 - tile.cost * 2;
        if (!bestPlan || score > bestPlan.score) {
          bestPlan = { move: { x: tile.x, y: tile.y }, skill: def, target: tgt, score };
        }
      }
    }
  }

  if (bestPlan) {
    if (!unit.moved && (bestPlan.move.x !== unit.x || bestPlan.move.y !== unit.y)) {
      moveUnit(battle, unit, bestPlan.move.x, bestPlan.move.y);
    }
    executeSkill(battle, unit, bestPlan.skill.id, bestPlan.target.x, bestPlan.target.y);
    return { done: true };
  }

  // Fallback: close distance toward nearest foe and rest
  if (!unit.moved && reachable.size > 0) {
    let bestTile: Coord = { x: unit.x, y: unit.y };
    let bestDistTile = bestDist;
    for (const node of reachable.values()) {
      const d = manhattan(node, nearestFoe);
      if (d < bestDistTile) {
        bestDistTile = d;
        bestTile = { x: node.x, y: node.y };
      }
    }
    moveUnit(battle, unit, bestTile.x, bestTile.y);
  }
  executeRest(battle, unit);
  return { done: true };
}

function syncBackToParty(battle: BattleState, defeated = false): void {
  for (const unit of battle.units) {
    if (unit.team !== 'ally' || !unit.sourceRef) continue;
    const m = unit.sourceRef;
    if (defeated) {
      m.hp = Math.max(1, Math.round(m.maxHp * BALANCE.combat.defeatReviveHpRatio));
      m.mp = Math.max(
        BALANCE.combat.defeatReviveMpMin,
        Math.round(m.maxMp * BALANCE.combat.defeatReviveMpRatio)
      );
      m.poisonLevel = 0;
    } else {
      m.hp = Math.max(1, Math.min(m.maxHp, unit.hp));
      m.mp = Math.max(0, Math.min(m.maxMp, unit.mp));
      m.stamina = Math.max(10, unit.stamina);
      m.poisonLevel = unit.poisonLevel || 0;
    }
  }
}

function isRepeatableDrop(itemId: string): boolean {
  const itemType = ITEMS_RECORD[itemId]?.type;
  return itemType === 'consumable' || itemType === 'throwing';
}

function finalizeVictory(battle: BattleState): void {
  battle.phase = 'victory';
  syncBackToParty(battle, false);

  const gs = battle.gameState;
  const def = battle.def;
  const rewardLogs: string[] = [];
  const baseExp = def.expReward || BALANCE.progression.defaultVictoryExp;
  let victoryExp = baseExp;
  let silverEarned = def.silverReward || 0;

  if (def.isSparring) {
    if (!gs.sparringWins) gs.sparringWins = {};
    const priorWins = gs.sparringWins[def.id] ?? 0;
    gs.sparringWins[def.id] = priorWins + 1;

    victoryExp =
      priorWins === 0
        ? baseExp
        : Math.max(BALANCE.progression.minExpGain, Math.round(baseExp * BALANCE.sparring.repeatExpMultiplier));

    const silverMult = getSparringDecayMultiplier(priorWins, BALANCE.sparring.silverDecayMultipliers);
    silverEarned = Math.round((def.silverReward || 0) * silverMult);

    if (silverEarned > 0) {
      gs.silver += silverEarned;
      rewardLogs.push(t('ui.gained_silver_n', { n: silverEarned }));
    }
    if (def.moralityDelta) {
      const { departed } = applyMoralityChange(gs, def.moralityDelta);
      rewardLogs.push(t('ui.morality_delta', { delta: `${def.moralityDelta > 0 ? '+' : ''}${def.moralityDelta}` }));
      if (departed.length > 0) {
        rewardLogs.push(
          t('ui.righteous_companions_left_morality', {
            names: departed.map((m) => t(m.name)).join(t('ui.text')),
          })
        );
      }
    }
    if (def.onVictoryFlags) {
      for (const flag of def.onVictoryFlags) {
        gs.flags[flag] = true;
      }
    }

    const allDrops = def.drops || [];
    const firstClearOnly = [
      ...(def.firstClearDrops || []),
      ...allDrops.filter((d) => !isRepeatableDrop(d.id)),
    ];
    if (firstClearOnly.length > 0) {
      const ownedManualIds = new Set<string>();
      for (const entry of gs.inventory || []) {
        if (entry && entry.qty > 0) ownedManualIds.add(entry.id);
      }
      for (const m of [...gs.party, ...Object.values(gs.roster || {})]) {
        if (m.equippedManual) ownedManualIds.add(m.equippedManual);
      }
      for (const drop of firstClearOnly) {
        const isMissingManual =
          ITEMS_RECORD[drop.id]?.type === 'manual' && !ownedManualIds.has(drop.id);
        if (priorWins === 0 || isMissingManual) {
          const qty = drop.qty || 1;
          addItemToInventory(gs, drop.id, qty);
          if (ITEMS_RECORD[drop.id]?.type === 'manual') ownedManualIds.add(drop.id);
          const itemName = ITEMS_RECORD[drop.id] ? t(ITEMS_RECORD[drop.id].name) : drop.id;
          rewardLogs.push(t('ui.obtained_item_xqty', { item: itemName, qty }));
        }
      }
    }

    const repeatableDrops = allDrops.filter((d) => isRepeatableDrop(d.id));
    if (repeatableDrops.length > 0) {
      if (priorWins === 0) {
        for (const drop of repeatableDrops) {
          const qty = drop.qty || 1;
          addItemToInventory(gs, drop.id, qty);
          const itemName = ITEMS_RECORD[drop.id] ? t(ITEMS_RECORD[drop.id].name) : drop.id;
          rewardLogs.push(t('ui.obtained_item_xqty', { item: itemName, qty }));
        }
      } else {
        const consMult = getSparringDecayMultiplier(priorWins, BALANCE.sparring.consumableDecayMultipliers);
        let grantedCount = 0;
        for (const drop of repeatableDrops) {
          const scaledQty = Math.floor((drop.qty || 1) * consMult);
          if (scaledQty > 0) {
            addItemToInventory(gs, drop.id, scaledQty);
            const itemName = ITEMS_RECORD[drop.id] ? t(ITEMS_RECORD[drop.id].name) : drop.id;
            rewardLogs.push(t('ui.obtained_item_xqty', { item: itemName, qty: scaledQty }));
            grantedCount += scaledQty;
          }
        }
        if (grantedCount === 0) {
          const fallbackId = BALANCE.sparring.repeatFallbackConsumableId;
          addItemToInventory(gs, fallbackId, 1);
          const fallbackName = ITEMS_RECORD[fallbackId] ? t(ITEMS_RECORD[fallbackId].name) : fallbackId;
          rewardLogs.push(t('ui.obtained_item_xqty', { item: fallbackName, qty: 1 }));
        }
      }
    }
  } else {
    if (silverEarned) {
      gs.silver += silverEarned;
      rewardLogs.push(t('ui.gained_silver_n', { n: silverEarned }));
    }
    if (def.moralityDelta) {
      const { departed } = applyMoralityChange(gs, def.moralityDelta);
      rewardLogs.push(t('ui.morality_delta', { delta: `${def.moralityDelta > 0 ? '+' : ''}${def.moralityDelta}` }));
      if (departed.length > 0) {
        rewardLogs.push(
          t('ui.righteous_companions_left_morality', {
            names: departed.map((m) => t(m.name)).join(t('ui.text')),
          })
        );
      }
    }
    if (def.onVictoryFlags) {
      for (const flag of def.onVictoryFlags) {
        gs.flags[flag] = true;
      }
    }
    for (const drop of [...(def.firstClearDrops || []), ...(def.drops || [])]) {
      const itemDef = ITEMS_RECORD[drop.id];
      const isUniqueKeyOrBook = itemDef?.type === 'key' || itemDef?.type === 'book';
      if (isUniqueKeyOrBook && getItemQty(gs, drop.id) > 0) continue;
      const qty = drop.qty || 1;
      addItemToInventory(gs, drop.id, qty);
      const itemName = itemDef ? t(itemDef.name) : drop.id;
      rewardLogs.push(t('ui.obtained_item_xqty', { item: itemName, qty }));
    }
  }

  const enemyUnits = battle.units.filter((u) => u.team === 'enemy');
  const enemyProfiles = enemyUnits.map((u) => ({ level: u.level || 1, bossTier: u.bossTier }));
  const baseVictoryExp = victoryExp;
  const multiBossMult = calculateMultiBossExpMultiplier(enemyProfiles);
  if (multiBossMult > 1) {
    victoryExp = Math.round(victoryExp * multiBossMult);
  }
  const maxEnemyLevel =
    enemyUnits.length > 0 ? Math.max(...enemyUnits.map((u) => u.level || 1)) : undefined;
  const highestBossTier = enemyUnits.some((u) => u.bossTier === 'T0')
    ? 'T0'
    : enemyUnits.some((u) => u.bossTier === 'T1')
      ? 'T1'
      : undefined;
  const growthLogs: string[] = [];
  for (const member of gs.party) {
    applyExpAndCultivation(
      member,
      victoryExp,
      growthLogs,
      maxEnemyLevel,
      highestBossTier,
      enemyProfiles,
      baseVictoryExp
    );
  }

  battle.logs.unshift(t('ui.victory'));
  battle.result = {
    outcome: 'victory',
    silver: silverEarned,
    exp: victoryExp,
    rewards: rewardLogs,
    growth: growthLogs,
    openEndingAfter: Boolean(def.openEndingAfter),
  };
}
