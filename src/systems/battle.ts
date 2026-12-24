import type {
  BattleArena,
  BattleDef,
  BattleState,
  BattleUnit,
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
  hasZuoyouHubo,
  applyExpAndCultivation,
  addItemToInventory,
  removeItemFromInventory,
  changeMorality,
} from './progression.ts';
import { BALANCE, getSparringDecayMultiplier } from '../config/balance.ts';
import { clamp } from '../core/rng.ts';

const SKILLS_RECORD: Record<string, SkillDef> = SKILLS;
const ITEMS_RECORD: Record<string, ItemDef> = ITEMS;
const ENEMIES_RECORD: Record<string, (typeof ENEMIES)[keyof typeof ENEMIES]> = ENEMIES;

function buildArenaGrid(arena: BattleArena = 'plains'): Grid {
  const size = BATTLE_GRID_SIZE;
  const floorMap: Record<BattleArena, TileId> = {
    plains: TILES.GRASS,
    inn: TILES.WOOD_FLOOR,
    temple: TILES.STONE_FLOOR,
    snow: TILES.SNOW,
    desert: TILES.DESERT,
    island: TILES.FLOWER,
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
    { x: 11, y: 5 }, { x: 11, y: 11 },
  ];
  battleDef.enemies.forEach((eid, idx) => {
    const tpl = ENEMIES_RECORD[eid];
    if (!tpl) return;
    const inst = createCharacterInstance(tpl);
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
      passiveAura: null,
      level: inst.level,
      hp: inst.maxHp,
      maxHp: inst.maxHp,
      mp: inst.maxMp,
      maxMp: inst.maxMp,
      stamina: 100,
      maxStamina: 100,
      atk: inst.atk,
      def: inst.def,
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
    logs: [`战斗开始：${battleDef.name}`],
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

export function isBattleTileWalkable(
  battle: BattleState,
  x: number,
  y: number,
  moverUid: string | null = null
): boolean {
  if (x < 0 || y < 0 || x >= battle.width || y >= battle.height) return false;
  const t = battle.grid[y][x];
  if (t === TILES.MOUNTAIN || t === TILES.PILLAR || t === TILES.FOREST || t === TILES.BAMBOO || t === TILES.WALL) {
    return false;
  }
  const occ = getUnitAt(battle, x, y);
  if (occ && occ.uid !== moverUid) return false;
  return true;
}

export function getUnitMoveRange(unit: BattleUnit): number {
  const spd = unit.spd || 25;
  return clamp(
    Math.floor(BALANCE.combat.moveRangeBase + spd / BALANCE.combat.moveRangeSpdDivisor),
    BALANCE.combat.moveRangeMin,
    BALANCE.combat.moveRangeMax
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
    battle.logs.unshift('全队不敌，暂且撤回休整…');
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
    battle.logs.unshift(`${active.name}毒发，流失 ${tick} 点气血！`);
    battle.vfxQueue.push({ type: 'poison', x: active.x, y: active.y, text: `-${tick} 毒`, color: '#6ee07e' });
    if (active.hp <= 0) {
      battle.logs.unshift(`${active.name}毒发身亡！`);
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

export function calculateSkillDamage(
  attacker: BattleUnit,
  defender: BattleUnit,
  skill: SkillDef,
  skillLevel: number,
  attackerTeamUnits: BattleUnit[],
  defenderTeamUnits: BattleUnit[]
): { dmg: number; isCrit: boolean } {
  const aStats = getEffectiveStats(attacker, attackerTeamUnits);
  const dStats = getEffectiveStats(defender, defenderTeamUnits);
  const rawPower = getSkillPowerAtLevel(skill, skillLevel);
  const mastery = attacker[skill.category] ?? 20;
  const alignMatch =
    skill.alignment !== 'neutral' && skill.alignment === attacker.alignment
      ? BALANCE.combat.alignmentMatchMultiplier
      : 1.0;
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
    Math.round(base * alignMatch * staminaMod * variance * critMod)
  );
  return { dmg, isCrit };
}

type SkillHit =
  | { target: string; heal: number; dmg?: undefined; isCrit?: undefined; ko?: undefined }
  | { target: string; dmg: number; isCrit: boolean; ko: boolean; heal?: undefined };

export function executeSkill(
  battle: BattleState,
  attacker: BattleUnit,
  skillId: string,
  targetX: number,
  targetY: number
): { ok: true; strikes: number; hits: SkillHit[] } | { ok: false; reason: string } {
  const skill = SKILLS_RECORD[skillId];
  if (!skill || skill.passive) return { ok: false, reason: '无效武功' };
  const learned = attacker.skills.find((s) => s.id === skillId);
  const level = learned ? learned.level : 1;

  if (attacker.mp < skill.mpCost) return { ok: false, reason: '内力不足' };
  const dist = manhattan(attacker, { x: targetX, y: targetY });
  if (skill.pattern !== 'self_aoe' && dist > skill.range) return { ok: false, reason: '超出攻击范围' };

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

  // 左右互搏：资质<45且习得左右互搏者，自动连击两次
  const strikes = hasZuoyouHubo(attacker) && skill.category !== 'medical' ? 2 : 1;
  const hits: SkillHit[] = [];

  for (let s = 0; s < strikes; s++) {
    if (s === 1) {
      battle.logs.unshift(`${attacker.name}发动「左右互搏」连击！`);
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
      battle.logs.unshift(`${attacker.name}施展「${skill.name}」，救治了 ${hits.length} 名同伴！`);
      continue;
    }

    for (const tile of affected) {
      const target = getUnitAt(battle, tile.x, tile.y);
      if (!target || target.team === attacker.team || target.hp <= 0) continue;
      const { dmg, isCrit } = calculateSkillDamage(attacker, target, skill, level, attackerTeam, enemyTeam);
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
      hits.push({ target: target.name, dmg, isCrit, ko: target.hp <= 0 });
      battle.vfxQueue.push({
        type: skill.vfxType || 'palm',
        x: target.x,
        y: target.y,
        text: isCrit ? `暴击 -${dmg}` : `-${dmg}`,
        color: isCrit ? '#ffd166' : '#ff7b6b',
        shake: isCrit || dmg >= 140 ? 7 : 3,
      });
    }

    if (skill.healPower) {
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + skill.healPower);
    }

    if (hits.length === 0) {
      battle.vfxQueue.push({ type: skill.vfxType || 'palm', x: targetX, y: targetY, text: skill.name, color: '#f4d27a' });
    }
  }

  if (skill.category !== 'medical') {
    const total = hits.reduce((acc, h) => acc + (h.dmg || 0), 0);
    battle.logs.unshift(`${attacker.name}使出「${skill.name}(Lv.${level})」造成 ${total} 点总伤害！`);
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
  if (!item) return { ok: false, reason: '无效物品' };
  const gs = battle.gameState;
  const invEntry = gs.inventory.find((i) => i.id === itemId);
  if (!invEntry || invEntry.qty <= 0) return { ok: false, reason: '物品已用尽' };

  const target = getUnitAt(battle, targetX, targetY);

  if (item.type === 'consumable') {
    const recipient = target && target.team === user.team ? target : user;
    removeItemFromInventory(gs, itemId, 1);
    if (item.hpRestore) recipient.hp = Math.min(recipient.maxHp, recipient.hp + item.hpRestore);
    if (item.mpRestore) recipient.mp = Math.min(recipient.maxMp, recipient.mp + item.mpRestore);
    if (item.staminaRestore) recipient.stamina = Math.min(recipient.maxStamina, recipient.stamina + item.staminaRestore);
    if (item.curePoison) recipient.poisonLevel = 0;
    user.acted = true;
    battle.logs.unshift(`${user.name}对${recipient.name}使用了「${item.name}」！`);
    battle.vfxQueue.push({ type: 'heal', x: recipient.x, y: recipient.y, text: item.name, color: '#7be8b4' });
    return { ok: true };
  }

  if (item.type === 'throwing') {
    if (manhattan(user, { x: targetX, y: targetY }) > (item.range || 4)) {
      return { ok: false, reason: '超出暗器射程' };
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
        victim.hp = Math.max(0, victim.hp - item.damage);
        if (item.poisonPower) {
          victim.poisonLevel = clamp((victim.poisonLevel || 0) + item.poisonPower, 0, 100);
        }
        battle.vfxQueue.push({ type: 'fire', x: victim.x, y: victim.y, text: `-${item.damage}`, color: '#ffad5a', shake: 4 });
      }
    }
    user.acted = true;
    battle.logs.unshift(`${user.name}掷出「${item.name}」！`);
    return { ok: true };
  }

  return { ok: false, reason: '无法在战斗中使用' };
}

export function executeRest(battle: BattleState, unit: BattleUnit): { ok: true } {
  const mpRec = Math.max(BALANCE.combat.restMpMin, Math.round(unit.maxMp * BALANCE.combat.restMpRatio));
  const hpRec = Math.max(BALANCE.combat.restHpMin, Math.round(unit.maxHp * BALANCE.combat.restHpRatio));
  unit.mp = Math.min(unit.maxMp, unit.mp + mpRec);
  unit.hp = Math.min(unit.maxHp, unit.hp + hpRec);
  unit.stamina = Math.min(unit.maxStamina, unit.stamina + BALANCE.combat.restStaminaGain);
  unit.acted = true;
  battle.logs.unshift(`${unit.name}调息休整，恢复气血 ${hpRec}、内力 ${mpRec}、体力 ${BALANCE.combat.restStaminaGain}。`);
  battle.vfxQueue.push({ type: 'heal', x: unit.x, y: unit.y, text: '调息', color: '#8fd3ff' });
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

  const chosenSkill = attackSkills[0]?.def || SKILLS.baseball_fist;

  if (!unit.moved && reachable.size > 0) {
    let bestTile: Coord = { x: unit.x, y: unit.y };
    let bestScore = -9999;

    for (const node of reachable.values()) {
      const target = healSkillDef && woundedAlly ? woundedAlly : nearestFoe;
      const d = manhattan(node, target);
      const maxRange = healSkillDef && woundedAlly ? healSkillDef.range || 3 : chosenSkill.range || 1;
      const inRangeBonus = d <= maxRange ? 200 : 0;
      const score = inRangeBonus - d * 12 - node.cost * 0.5;
      if (score > bestScore) {
        bestScore = score;
        bestTile = { x: node.x, y: node.y };
      }
    }
    moveUnit(battle, unit, bestTile.x, bestTile.y);
  }

  if (healSkillDef && woundedAlly && manhattan(unit, woundedAlly) <= (healSkillDef.range || 3)) {
    executeSkill(battle, unit, healSkillDef.id, woundedAlly.x, woundedAlly.y);
  } else {
    const foeInRange = foes
      .filter((f) => manhattan(unit, f) <= (chosenSkill.pattern === 'self_aoe' ? chosenSkill.radius : chosenSkill.range))
      .sort((a, b) => a.hp - b.hp)[0];

    if (foeInRange) {
      executeSkill(battle, unit, chosenSkill.id, foeInRange.x, foeInRange.y);
    } else {
      executeRest(battle, unit);
    }
  }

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

    if (priorWins > 0) {
      rewardLogs.push(`切磋第 ${priorWins + 1} 胜（经验与赏银按次调整）`);
    }
    if (silverEarned > 0) {
      gs.silver += silverEarned;
      rewardLogs.push(`获得银两 +${silverEarned}`);
    }
    if (def.moralityDelta) {
      changeMorality(gs, def.moralityDelta);
      rewardLogs.push(`道德 ${def.moralityDelta > 0 ? '+' : ''}${def.moralityDelta}`);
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
      if (priorWins === 0) {
        for (const drop of firstClearOnly) {
          const qty = drop.qty || 1;
          addItemToInventory(gs, drop.id, qty);
          const itemName = ITEMS_RECORD[drop.id]?.name || drop.id;
          rewardLogs.push(`首次胜出获得 ${itemName} ×${qty}`);
        }
      } else {
        rewardLogs.push('秘籍与宝物仅首次胜出发放（此前已领取）');
      }
    }

    const repeatableDrops = allDrops.filter((d) => isRepeatableDrop(d.id));
    if (repeatableDrops.length > 0) {
      if (priorWins === 0) {
        for (const drop of repeatableDrops) {
          const qty = drop.qty || 1;
          addItemToInventory(gs, drop.id, qty);
          const itemName = ITEMS_RECORD[drop.id]?.name || drop.id;
          rewardLogs.push(`获得 ${itemName} ×${qty}`);
        }
      } else {
        const consMult = getSparringDecayMultiplier(priorWins, BALANCE.sparring.consumableDecayMultipliers);
        let grantedCount = 0;
        for (const drop of repeatableDrops) {
          const scaledQty = Math.floor((drop.qty || 1) * consMult);
          if (scaledQty > 0) {
            addItemToInventory(gs, drop.id, scaledQty);
            const itemName = ITEMS_RECORD[drop.id]?.name || drop.id;
            rewardLogs.push(`获得 ${itemName} ×${scaledQty}`);
            grantedCount += scaledQty;
          }
        }
        if (grantedCount === 0) {
          const fallbackId = BALANCE.sparring.repeatFallbackConsumableId;
          addItemToInventory(gs, fallbackId, 1);
          const fallbackName = ITEMS_RECORD[fallbackId]?.name || fallbackId;
          rewardLogs.push(`获得基础补给 ${fallbackName} ×1`);
        }
      }
    }
  } else {
    if (silverEarned) {
      gs.silver += silverEarned;
      rewardLogs.push(`获得银两 +${silverEarned}`);
    }
    if (def.moralityDelta) {
      changeMorality(gs, def.moralityDelta);
      rewardLogs.push(`道德 ${def.moralityDelta > 0 ? '+' : ''}${def.moralityDelta}`);
    }
    if (def.onVictoryFlags) {
      for (const flag of def.onVictoryFlags) {
        gs.flags[flag] = true;
      }
    }
    for (const drop of [...(def.firstClearDrops || []), ...(def.drops || [])]) {
      const qty = drop.qty || 1;
      addItemToInventory(gs, drop.id, qty);
      const itemName = ITEMS_RECORD[drop.id]?.name || drop.id;
      rewardLogs.push(`获得 ${itemName} ×${qty}`);
    }
  }

  const growthLogs: string[] = [];
  for (const member of gs.party) {
    applyExpAndCultivation(member, victoryExp, growthLogs);
  }

  battle.logs.unshift(`战斗胜利！获得经验 ${victoryExp}`);
  battle.result = {
    outcome: 'victory',
    silver: silverEarned,
    exp: victoryExp,
    rewards: rewardLogs,
    growth: growthLogs,
    openEndingAfter: Boolean(def.openEndingAfter),
  };
}
