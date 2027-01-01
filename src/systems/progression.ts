import type {
  ActionResult,
  ArmorItem,
  CharacterInstance,
  EffectiveStats,
  GameState,
  ItemDef,
  SkillDef,
  SkillEntry,
  SkillInnateScope,
  StatKey,
  WeaponItem,
} from '../types.ts';
import { ITEMS } from '../data/items.ts';
import { SKILLS } from '../data/skills.ts';
import { COMPANIONS } from '../data/characters.ts';
import { createCharacterInstance } from '../core/state.ts';
import { MAX_PARTY_SIZE, MAX_LEVEL, MAX_SKILL_LEVEL } from '../core/constants.ts';
import {
  BALANCE,
  calculateLowLevelSkillExpMultiplier,
  calculateMultiBossSkillExpMultiplier,
  getSkillExpForNextLevel,
  getZuoyouHuboTriggerRateForLevel,
} from '../config/balance.ts';
import type { EnemyExpProfile } from '../config/balance.ts';
import type { BossTier } from '../config/balance.ts';
import { clamp } from '../core/rng.ts';
import { t } from '../i18n/index.ts';

const ITEMS_RECORD: Record<string, ItemDef> = ITEMS;
const SKILLS_RECORD: Record<string, SkillDef> = SKILLS;

export type SkillCultivationStatus =
  | { status: 'cultivating'; manualId: string; manualName: string }
  | { status: 'maxed'; manualId?: string }
  | { status: 'ready'; manualId: string; manualName: string }
  | { status: 'aptitude_blocked'; manualId: string; manualName: string; reason: string }
  | { status: 'missing_manual'; manualId: string; manualName: string }
  | { status: 'innate_only'; scope: SkillInnateScope };

type StatHolder = Pick<CharacterInstance, 'atk' | 'def' | 'spd' | 'maxHp' | 'maxMp' | 'equippedWeapon' | 'equippedArmor'>;

export function hasPartyAura(party: readonly { hp: number; passiveAura: string | null }[], auraId: string): boolean {
  return (party || []).some((m) => m && m.hp > 0 && m.passiveAura === auraId);
}

export function getEffectiveStats(
  char: StatHolder,
  party: readonly { hp: number; passiveAura: string | null }[] = []
): EffectiveStats {
  let atk = char.atk || 20;
  let def = char.def || 15;
  let spd = char.spd || 20;
  const maxHp = char.maxHp || 60;
  const maxMp = char.maxMp || 40;

  if (char.equippedWeapon) {
    const w = ITEMS_RECORD[char.equippedWeapon];
    if (w && (w.type === 'weapon' || w.type === 'armor')) {
      atk += w.atkBonus || 0;
      def += w.defBonus || 0;
      spd += w.spdBonus || 0;
    }
  }
  if (char.equippedArmor) {
    const a = ITEMS_RECORD[char.equippedArmor];
    if (a && (a.type === 'weapon' || a.type === 'armor')) {
      atk += a.atkBonus || 0;
      def += a.defBonus || 0;
      spd += a.spdBonus || 0;
    }
  }

  // 王语嫣武学活字典光环：我方全体攻防 +15%
  const wuxueAura = hasPartyAura(party, 'wuxue_encyclopedia');
  if (wuxueAura) {
    atk = Math.round(atk * BALANCE.combat.wuxueAuraMultiplier);
    def = Math.round(def * BALANCE.combat.wuxueAuraMultiplier);
  }

  return { atk, def, spd, maxHp, maxMp, wuxueAura };
}

export function addItemToInventory(state: GameState, itemId: string, qty = 1): boolean {
  const itemDef = ITEMS_RECORD[itemId];
  if (!itemDef || qty <= 0) return false;
  if (itemDef.type === 'book' && itemDef.bookId) {
    if (!state.collectedBooks.includes(itemDef.bookId)) {
      state.collectedBooks.push(itemDef.bookId);
    }
  }
  const existing = state.inventory.find((i) => i.id === itemId);
  if (existing) {
    existing.qty += qty;
  } else {
    state.inventory.push({ id: itemId, qty });
  }
  return true;
}

export function removeItemFromInventory(state: GameState, itemId: string, qty = 1): boolean {
  const idx = state.inventory.findIndex((i) => i.id === itemId);
  if (idx < 0) return false;
  if (state.inventory[idx].qty < qty) return false;
  state.inventory[idx].qty -= qty;
  if (state.inventory[idx].qty <= 0) {
    state.inventory.splice(idx, 1);
  }
  return true;
}

export function hasItem(state: GameState, itemId: string, qty = 1): boolean {
  const entry = state.inventory.find((i) => i.id === itemId);
  return Boolean(entry && entry.qty >= qty);
}

export function getItemQty(state: GameState, itemId: string): number {
  const entry = state.inventory.find((i) => i.id === itemId);
  return entry ? entry.qty : 0;
}

export function canEquipManual(char: CharacterInstance, manualId: string): ActionResult {
  const item = ITEMS_RECORD[manualId];
  if (!item || item.type !== 'manual') return { ok: false, reason: t('ui.not_a_martial_arts_manual') };
  const learned = (char.skills || []).find((s) => s.id === item.skillId);
  if (learned && learned.level >= MAX_SKILL_LEVEL) {
    return { ok: false, reason: t('ui.already_at_max_level_no_further_training_nee') };
  }
  if (!learned) {
    if (item.minAptitude !== undefined && char.aptitude < item.minAptitude) {
      return { ok: false, reason: t('ui.requires_aptitude_n', { n: item.minAptitude }) };
    }
    if (item.maxAptitude !== undefined && char.aptitude >= item.maxAptitude) {
      return { ok: false, reason: t('ui.requires_aptitude_n_2', { n: item.maxAptitude }) };
    }
  }
  return { ok: true };
}

export function getCultivatingSkillId(
  char: Pick<CharacterInstance, 'equippedManual'> | null | undefined
): string | null {
  if (!char?.equippedManual) return null;
  const item = ITEMS_RECORD[char.equippedManual];
  if (!item || item.type !== 'manual') return null;
  return item.skillId || null;
}

export function getManualIdForSkill(skillId: string): string | null {
  const sk = SKILLS_RECORD[skillId];
  if (sk?.manualId) return sk.manualId;
  for (const item of Object.values(ITEMS_RECORD)) {
    if (item.type === 'manual' && item.skillId === skillId) return item.id;
  }
  return null;
}

export function getSkillCultivationStatus(
  state: Pick<GameState, 'inventory'>,
  char: CharacterInstance,
  skillId: string
): SkillCultivationStatus {
  const sk = SKILLS_RECORD[skillId];
  const learned = (char.skills || []).find((s) => s.id === skillId);
  const manualId = getManualIdForSkill(skillId);

  if (learned && learned.level >= MAX_SKILL_LEVEL) {
    return manualId ? { status: 'maxed', manualId } : { status: 'maxed' };
  }

  if (sk?.innateOnly) {
    return { status: 'innate_only', scope: sk.innateScope ?? 'character' };
  }

  if (manualId) {
    const manual = ITEMS_RECORD[manualId];
    const manualName = manual ? manual.name : manualId;
    if (getCultivatingSkillId(char) === skillId) {
      return { status: 'cultivating', manualId, manualName };
    }
    const ownsManual =
      char.equippedManual === manualId ||
      (state.inventory || []).some((entry) => entry.id === manualId && entry.qty > 0);
    if (!ownsManual) {
      return { status: 'missing_manual', manualId, manualName };
    }
    const check = canEquipManual(char, manualId);
    if (!check.ok) {
      return { status: 'aptitude_blocked', manualId, manualName, reason: check.reason };
    }
    return { status: 'ready', manualId, manualName };
  }

  return { status: 'innate_only', scope: 'character' };
}

export interface LearnedSkillWithStatus {
  entry: SkillEntry;
  status: SkillCultivationStatus;
}

const SKILL_CULTIVATION_SORT_RANK: Record<SkillCultivationStatus['status'], number> = {
  cultivating: 0,
  maxed: 1,
  ready: 2,
  missing_manual: 3,
  aptitude_blocked: 4,
  innate_only: 5,
};

export function getSortedLearnedSkills(
  state: Pick<GameState, 'inventory'>,
  char: CharacterInstance
): LearnedSkillWithStatus[] {
  return (char.skills || [])
    .map((entry, index) => ({
      entry,
      status: getSkillCultivationStatus(state, char, entry.id),
      index,
    }))
    .sort((a, b) => SKILL_CULTIVATION_SORT_RANK[a.status.status] - SKILL_CULTIVATION_SORT_RANK[b.status.status] || a.index - b.index)
    .map(({ entry, status }) => ({ entry, status }));
}

export function equipManual(char: CharacterInstance, manualId: string | null): ActionResult {
  if (!manualId) {
    char.equippedManual = null;
    return { ok: true, message: t('ui.manual_unequipped') };
  }
  const check = canEquipManual(char, manualId);
  if (!check.ok) return check;
  const item = ITEMS_RECORD[manualId];
  if (!item || item.type !== 'manual') return { ok: false, reason: t('ui.not_a_martial_arts_manual') };
  char.equippedManual = manualId;
  char.manualExp = 0;

  if (item.skillId && item.skillId in SKILLS) {
    const existing = char.skills.find((s) => s.id === item.skillId);
    const startLevel = item.skillId === 'zuoyou_hubo' ? MAX_SKILL_LEVEL : 1;
    if (!existing) {
      char.skills.push({ id: item.skillId, level: startLevel, exp: 0 });
    }
    char.manualLevel = existing ? existing.level : startLevel;
    if (item.skillId === 'zuoyou_hubo') {
      char.equippedManual = null;
      char.manualExp = 0;
      char.manualLevel = MAX_SKILL_LEVEL;
      return { ok: true, message: t('ui.char_learned_left_right_combat', { char: t(char.name) }) };
    }
  }
  return { ok: true, message: t('ui.char_begins_training_manual', { char: t(char.name), manual: t(item.name) }) };
}

export function equipGear(state: GameState, char: CharacterInstance, itemId: string): ActionResult {
  const item = ITEMS_RECORD[itemId];
  if (!item || !hasItem(state, itemId)) return { ok: false, reason: t('ui.item_not_found') };
  if (item.type === 'weapon') {
    if (char.equippedWeapon) addItemToInventory(state, char.equippedWeapon, 1);
    removeItemFromInventory(state, itemId, 1);
    char.equippedWeapon = itemId;
    return { ok: true, message: t('ui.char_equipped_item', { char: t(char.name), item: t(item.name) }) };
  }
  if (item.type === 'armor') {
    if (char.equippedArmor) addItemToInventory(state, char.equippedArmor, 1);
    removeItemFromInventory(state, itemId, 1);
    char.equippedArmor = itemId;
    return { ok: true, message: t('ui.char_donned_item', { char: t(char.name), item: t(item.name) }) };
  }
  return { ok: false, reason: t('ui.cannot_equip_this_item') };
}

export function unequipGear(
  state: GameState,
  char: CharacterInstance,
  slot: 'weapon' | 'armor'
): ActionResult {
  if (slot === 'weapon') {
    const prevId = char.equippedWeapon;
    if (!prevId) return { ok: false, reason: t('ui.no_weapon_equipped') };
    const item = ITEMS_RECORD[prevId];
    addItemToInventory(state, prevId, 1);
    char.equippedWeapon = null;
    return { ok: true, message: t('ui.char_unequipped_item', { char: t(char.name), item: item ? t(item.name) : prevId }) };
  }
  const prevId = char.equippedArmor;
  if (!prevId) return { ok: false, reason: t('ui.no_armour_equipped') };
  const item = ITEMS_RECORD[prevId];
  addItemToInventory(state, prevId, 1);
  char.equippedArmor = null;
  return { ok: true, message: t('ui.char_unequipped_item', { char: t(char.name), item: item ? t(item.name) : prevId }) };
}

export type GearListEntry =
  | { kind: 'equipped'; slot: 'weapon' | 'armor'; id: string; item: WeaponItem | ArmorItem }
  | { kind: 'backpack'; id: string; qty: number; item: WeaponItem | ArmorItem };

export function getSortedGearEntries(
  state: Pick<GameState, 'inventory'>,
  char: Pick<CharacterInstance, 'equippedWeapon' | 'equippedArmor'>
): GearListEntry[] {
  const entries: GearListEntry[] = [];
  if (char.equippedWeapon) {
    const def = ITEMS_RECORD[char.equippedWeapon];
    if (def && def.type === 'weapon') {
      entries.push({ kind: 'equipped', slot: 'weapon', id: def.id, item: def });
    }
  }
  if (char.equippedArmor) {
    const def = ITEMS_RECORD[char.equippedArmor];
    if (def && def.type === 'armor') {
      entries.push({ kind: 'equipped', slot: 'armor', id: def.id, item: def });
    }
  }
  for (const inv of state.inventory || []) {
    if (inv.qty <= 0) continue;
    const def = ITEMS_RECORD[inv.id];
    if (def && (def.type === 'weapon' || def.type === 'armor')) {
      entries.push({ kind: 'backpack', id: def.id, qty: inv.qty, item: def });
    }
  }
  return entries;
}


function consumableWouldHelp(char: CharacterInstance, item: Extract<ItemDef, { type: 'consumable' }>): boolean {
  if (item.hpRestore && char.hp < char.maxHp) return true;
  if (item.mpRestore && char.mp < char.maxMp) return true;
  if (item.staminaRestore && char.stamina < char.maxStamina) return true;
  if (item.curePoison && (char.poisonLevel || 0) > 0) return true;
  return false;
}

export function useConsumableOutsideBattle(state: GameState, char: CharacterInstance, itemId: string): ActionResult {
  const item = ITEMS_RECORD[itemId];
  if (!item || item.type !== 'consumable' || !hasItem(state, itemId)) {
    return { ok: false, reason: t('ui.cannot_use_this_item') };
  }
  const vitals = {
    char: t(char.name),
    item: t(item.name),
    hp: char.hp,
    maxHp: char.maxHp,
    mp: char.mp,
    maxMp: char.maxMp,
  };
  if (!consumableWouldHelp(char, item)) {
    return { ok: false, reason: t('ui.char_stats_already_full_cannot_use_item', vitals) };
  }
  removeItemFromInventory(state, itemId, 1);
  const wasPoisoned = (char.poisonLevel || 0) > 0;
  if (item.hpRestore) char.hp = Math.min(char.maxHp, char.hp + item.hpRestore);
  if (item.mpRestore) char.mp = Math.min(char.maxMp, char.mp + item.mpRestore);
  if (item.staminaRestore) char.stamina = Math.min(char.maxStamina, char.stamina + item.staminaRestore);
  if (item.curePoison) char.poisonLevel = 0;
  return {
    ok: true,
    message: t(wasPoisoned && item.curePoison ? 'ui.char_took_item_cured' : 'ui.char_took_item', {
      char: t(char.name),
      item: t(item.name),
      hp: char.hp,
      maxHp: char.maxHp,
      mp: char.mp,
      maxMp: char.maxMp,
    }),
  };
}

export function expForNextLevel(level: number): number {
  return BALANCE.progression.levelUpExpBase + level * BALANCE.progression.levelUpExpPerLevel;
}

export function calculateManualExpGain(
  expPerBattle: number,
  battleExpGain: number,
  aptitude: number,
  multiplier: number = BALANCE.progression.manualExpMultiplier,
  decayMultiplier = 1.0
): number {
  const manualAptBonus =
    BALANCE.progression.manualAptitudeBase + (aptitude || 50) / BALANCE.progression.manualAptitudeDivisor;
  const base =
    ((expPerBattle || BALANCE.progression.manualDefaultExpPerBattle) +
      battleExpGain * BALANCE.progression.manualBattleExpScale) *
    manualAptBonus;
  return Math.max(0, Math.round(base * multiplier * decayMultiplier));
}

export function applyExpAndCultivation(
  char: CharacterInstance,
  expGain: number,
  logs: string[] = [],
  enemyLevel?: number,
  bossTier?: BossTier,
  enemies?: readonly EnemyExpProfile[],
  baseBattleExpForManual?: number
): { realExp: number; leveledUp: number } {
  const aptBonus =
    BALANCE.progression.aptitudeExpBase + (char.aptitude || 50) / BALANCE.progression.aptitudeExpDivisor;
  const realExp = Math.max(
    BALANCE.progression.minExpGain,
    Math.round(expGain * BALANCE.progression.expMultiplier * aptBonus)
  );
  let leveledUp = 0;
  if (char.level < MAX_LEVEL) {
    char.exp = (char.exp || 0) + realExp;
    while (char.level < MAX_LEVEL && char.exp >= expForNextLevel(char.level)) {
      char.exp -= expForNextLevel(char.level);
      char.level += 1;
      leveledUp += 1;
      const hpInc =
        BALANCE.progression.levelUpHpBase +
        Math.round((char.aptitude || 50) / BALANCE.progression.levelUpHpAptDivisor);
      const mpInc =
        BALANCE.progression.levelUpMpBase +
        Math.round((char.aptitude || 50) / BALANCE.progression.levelUpMpAptDivisor);
      char.maxHp += hpInc;
      char.maxMp += mpInc;
      char.hp = char.maxHp;
      char.mp = char.maxMp;
      char.atk += BALANCE.progression.levelUpAtkGain;
      char.def += BALANCE.progression.levelUpDefGain;
      char.spd += BALANCE.progression.levelUpSpdGain;
    }
  }
  if (char.level >= MAX_LEVEL) {
    char.exp = 0;
  }
  if (leveledUp > 0) {
    logs.push(t('ui.char_reached_lv_lv', { char: t(char.name), lv: char.level }));
  }

  // Cultivate equipped manual
  if (char.equippedManual) {
    const manual = ITEMS_RECORD[char.equippedManual];
    if (manual && manual.type === 'manual') {
      const skillEntry = char.skills.find((s) => s.id === manual.skillId);
      if (skillEntry && skillEntry.level >= MAX_SKILL_LEVEL) {
        skillEntry.exp = 0;
        char.equippedManual = null;
      } else if (skillEntry && skillEntry.level < MAX_SKILL_LEVEL) {
        const skDef = (SKILLS as Record<string, SkillDef | undefined>)[manual.skillId];
        const tier = skDef?.tier ?? 'common';
        const decay =
          enemies && enemies.length > 0
            ? calculateMultiBossSkillExpMultiplier(char.level, enemies)
            : calculateLowLevelSkillExpMultiplier(char.level, enemyLevel, bossTier);
        const mGain = calculateManualExpGain(
          manual.expPerBattle,
          baseBattleExpForManual ?? expGain,
          char.aptitude,
          BALANCE.progression.manualExpMultiplier,
          decay
        );
        skillEntry.exp = (skillEntry.exp || 0) + mGain;
        let skillLeveled = false;
        while (
          skillEntry.level < MAX_SKILL_LEVEL &&
          skillEntry.exp >= getSkillExpForNextLevel(skillEntry.level, tier)
        ) {
          skillEntry.exp -= getSkillExpForNextLevel(skillEntry.level, tier);
          skillEntry.level += 1;
          skillLeveled = true;
          for (const [k, v] of Object.entries(manual.statGrowth) as [StatKey, number][]) {
            char[k] = (char[k] || 0) + v;
            if (k === 'maxHp') char.hp = Math.min(char.maxHp, char.hp + v);
            if (k === 'maxMp') char.mp = Math.min(char.maxMp, char.mp + v);
          }
        }
        char.manualLevel = skillEntry.level;
        if (skillEntry.level >= MAX_SKILL_LEVEL) {
          skillEntry.exp = 0;
          char.equippedManual = null;
        }
        const skName = t(skDef?.name || manual.name);
        if (skillLeveled) {
          logs.push(
            t('ui.char_s_skill_reached_lv_lv', {
              char: t(char.name),
              skill: skName,
              lv: skillEntry.level,
            })
          );
        } else if (mGain > 0 && skillEntry.level < MAX_SKILL_LEVEL) {
          const remain = Math.max(0, getSkillExpForNextLevel(skillEntry.level, tier) - skillEntry.exp);
          logs.push(
            t('ui.char_trained_skill_gain_remain_to_lv_next', {
              char: t(char.name),
              skill: skName,
              gain: mGain,
              next: skillEntry.level + 1,
              remain,
            })
          );
        }
      }
    }
  }
  return { realExp, leveledUp };
}

export function healParty(state: GameState): void {
  for (const m of state.party) {
    m.hp = m.maxHp;
    m.mp = m.maxMp;
    m.stamina = m.maxStamina;
    m.poisonLevel = 0;
  }
}

export function getCompanionLeaveMoralityThreshold(companionId: string): number | null {
  const thresholds = BALANCE.morality.righteousLeaveThresholds;
  return Object.prototype.hasOwnProperty.call(thresholds, companionId) ? thresholds[companionId] : null;
}

export function applyMoralityChange(
  state: GameState,
  delta: number
): { morality: number; departed: CharacterInstance[] } {
  state.morality = clamp(
    (state.morality ?? BALANCE.morality.initial) + delta,
    BALANCE.morality.min,
    BALANCE.morality.max
  );
  if (state.morality < BALANCE.morality.evilThreshold) {
    if (!state.flags) state.flags = {};
    state.flags.fallen_to_evil = true;
  }

  const departed: CharacterInstance[] = [];
  if (delta < 0) {
    for (const member of [...state.party]) {
      if (member.isHero) continue;
      const threshold = getCompanionLeaveMoralityThreshold(member.id);
      if (threshold !== null && state.morality < threshold) {
        const res = dismissCompanion(state, member.id);
        if (res.ok) departed.push(res.member);
      }
    }
  }
  return { morality: state.morality, departed };
}

export function changeMorality(state: GameState, delta: number): number {
  return applyMoralityChange(state, delta).morality;
}

const CONDOR_COUPLE = {
  yang: 'yang_guo',
  long: 'xiao_longnv',
} as const;

export function condorCoupleBondActive(state: GameState): boolean {
  return Boolean(state.flags?.book_10_done);
}

function inParty(state: GameState, id: string): boolean {
  return state.party.some((m) => m.id === id);
}

export function recruitCompanion(
  state: GameState,
  companionId: string
): { ok: true; member: CharacterInstance } | { ok: false; reason: string } {
  if (state.party.some((m) => m.id === companionId)) {
    return { ok: false, reason: t('ui.this_companion_is_already_in_the_party') };
  }
  if (
    companionId === CONDOR_COUPLE.long &&
    condorCoupleBondActive(state) &&
    !inParty(state, CONDOR_COUPLE.yang)
  ) {
    return { ok: false, reason: t('ui.xiaolongnv_only_leaves_with_yang_guo') };
  }
  if (state.party.length >= MAX_PARTY_SIZE) {
    return {
      ok: false,
      reason: t('ui.party_is_full_max_n_dismiss_a_companion_in_t', { n: MAX_PARTY_SIZE }),
    };
  }
  let member: CharacterInstance;
  if (state.roster && state.roster[companionId]) {
    member = state.roster[companionId];
    delete state.roster[companionId];
  } else {
    const tpl = (COMPANIONS as Record<string, (typeof COMPANIONS)[keyof typeof COMPANIONS] | undefined>)[companionId];
    if (!tpl) return { ok: false, reason: t('ui.character_not_found') };
    member = createCharacterInstance(tpl);
  }
  state.party.push(member);
  return { ok: true, member };
}

function removeCompanion(state: GameState, memberId: string): CharacterInstance | null {
  const idx = state.party.findIndex((m) => m.id === memberId);
  if (idx < 0) return null;
  const member = state.party[idx];
  if (member.isHero) return null;
  if (!state.roster) state.roster = {};
  state.roster[memberId] = member;
  state.party.splice(idx, 1);
  return member;
}

export function dismissCompanion(
  state: GameState,
  memberId: string
):
  | {
      ok: true;
      member: CharacterInstance;
      followed?: CharacterInstance;
      followText?: string;
    }
  | { ok: false; reason: string } {
  const idx = state.party.findIndex((m) => m.id === memberId);
  if (idx < 0) return { ok: false, reason: t('ui.member_is_not_in_the_party') };
  const member = state.party[idx];
  if (member.isHero) return { ok: false, reason: t('ui.the_protagonist_cannot_leave_the_party') };
  const removed = removeCompanion(state, memberId);
  if (!removed) return { ok: false, reason: t('ui.member_is_not_in_the_party') };

  if (!condorCoupleBondActive(state)) return { ok: true, member: removed };

  const partnerId =
    memberId === CONDOR_COUPLE.yang
      ? CONDOR_COUPLE.long
      : memberId === CONDOR_COUPLE.long
        ? CONDOR_COUPLE.yang
        : null;
  if (!partnerId || !inParty(state, partnerId)) return { ok: true, member: removed };

  const followed = removeCompanion(state, partnerId);
  if (!followed) return { ok: true, member: removed };
  return {
    ok: true,
    member: removed,
    followed,
    followText:
      partnerId === CONDOR_COUPLE.long
        ? 'ui.xiaolongnv_leaves_with_yang_guo'
        : 'ui.yang_guo_leaves_with_xiaolongnv',
  };
}

/** After Heartless Valley, the couple will not leave the valley with only one of them. */
export function releaseLoneCondorCouple(
  state: GameState
): { member: CharacterInstance; text: string } | null {
  if (!condorCoupleBondActive(state)) return null;
  const yang = inParty(state, CONDOR_COUPLE.yang);
  const long = inParty(state, CONDOR_COUPLE.long);
  if (yang === long) return null;
  const id = yang ? CONDOR_COUPLE.yang : CONDOR_COUPLE.long;
  const member = removeCompanion(state, id);
  if (!member) return null;
  return {
    member,
    text: yang ? 'ui.yang_guo_will_not_leave_valley_alone' : 'ui.xiaolongnv_will_not_leave_valley_alone',
  };
}

export function hasZuoyouHubo(char: { aptitude?: number; skills?: { id: string }[] } | null | undefined): boolean {
  if (!char) return false;
  return (char.skills || []).some((s) => s.id === 'zuoyou_hubo');
}

export function getZuoyouHuboTriggerChance(
  char: { skills?: { id: string; level?: number }[] } | null | undefined
): number {
  if (!char) return 0;
  const entry = (char.skills || []).find((s) => s.id === 'zuoyou_hubo');
  if (!entry) return 0;
  return getZuoyouHuboTriggerRateForLevel(entry.level ?? MAX_SKILL_LEVEL);
}
