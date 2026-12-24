import type {
  CharacterInstance,
  CharacterTemplate,
  GameState,
  SaveSlotSummary,
  SkillEntry,
  StarterStats,
} from '../types.ts';
import { randInt } from './rng.ts';
import { SAVE_KEY_PREFIX, SAVE_SLOTS } from './constants.ts';
import { BALANCE } from '../config/balance.ts';

const memoryStorage = new Map<string, string>();

export function storageGet(key: string): string | null {
  try {
    if (typeof localStorage !== 'undefined' && localStorage) {
      return localStorage.getItem(key);
    }
  } catch {
    // Fallback for sandboxed iframes (Gemini Canvas / side pane)
  }
  return memoryStorage.has(key) ? memoryStorage.get(key)! : null;
}

export function storageSet(key: string, value: string): boolean {
  try {
    if (typeof localStorage !== 'undefined' && localStorage) {
      localStorage.setItem(key, value);
      return true;
    }
  } catch {
    // Fallback below
  }
  memoryStorage.set(key, String(value));
  return true;
}

export function storageRemove(key: string): boolean {
  try {
    if (typeof localStorage !== 'undefined' && localStorage) {
      localStorage.removeItem(key);
      return true;
    }
  } catch {
    // Fallback below
  }
  memoryStorage.delete(key);
  return true;
}

export function rollStarterStats(): StarterStats {
  const maxHp = randInt(40, 60);
  const maxMp = randInt(30, 60);
  return {
    level: 1,
    exp: 0,
    hp: maxHp,
    maxHp,
    mp: maxMp,
    maxMp,
    stamina: 100,
    maxStamina: 100,
    atk: randInt(22, 32),
    def: randInt(20, 30),
    spd: randInt(22, 35),
    aptitude: randInt(30, 95),
    medical: randInt(15, 30),
    poison: randInt(10, 25),
    detox: randInt(15, 30),
    fist: randInt(18, 35),
    sword: randInt(15, 32),
    blade: randInt(15, 32),
    special: randInt(15, 32),
  };
}

export function createCharacterInstance(
  template: CharacterTemplate,
  overrides: Partial<CharacterInstance> = {}
): CharacterInstance {
  const skills: SkillEntry[] = (template.skills || []).map((s) =>
    typeof s === 'string'
      ? { id: s, level: 1, exp: 0 }
      : { id: s.id, level: s.level || 1, exp: s.exp || 0 }
  );
  return {
    id: template.id,
    name: overrides.name || template.name,
    title: template.title || '江湖少侠',
    isHero: Boolean(template.isHero),
    alignment: template.alignment || 'neutral',
    passiveAura: template.passiveAura || null,
    sprite: template.sprite || { robe: '#3a5f8a', trim: '#e0b354', hair: '#1c1816', skin: '#e8c4a0', weapon: 'none' },
    portrait: template.portrait || { robe: '#3a5f8a', accent: '#e0b354', hair: '#1c1816', style: 'youth', gender: 'm' },
    level: overrides.level ?? template.level ?? 1,
    exp: overrides.exp ?? 0,
    hp: overrides.hp ?? template.maxHp ?? 60,
    maxHp: overrides.maxHp ?? template.maxHp ?? 60,
    mp: overrides.mp ?? template.maxMp ?? 40,
    maxMp: overrides.maxMp ?? template.maxMp ?? 40,
    stamina: overrides.stamina ?? 100,
    maxStamina: overrides.maxStamina ?? 100,
    atk: overrides.atk ?? template.atk ?? 25,
    def: overrides.def ?? template.def ?? 20,
    spd: overrides.spd ?? template.spd ?? 25,
    aptitude: overrides.aptitude ?? template.aptitude ?? 60,
    medical: overrides.medical ?? template.medical ?? 15,
    poison: overrides.poison ?? template.poison ?? 10,
    detox: overrides.detox ?? template.detox ?? 15,
    fist: overrides.fist ?? template.fist ?? 20,
    sword: overrides.sword ?? template.sword ?? 15,
    blade: overrides.blade ?? template.blade ?? 15,
    special: overrides.special ?? template.special ?? 15,
    poisonLevel: 0,
    equippedWeapon: template.equippedWeapon || null,
    equippedArmor: template.equippedArmor || null,
    equippedManual: template.equippedManual || null,
    manualExp: 0,
    manualLevel: 1,
    skills,
  };
}

export function createNewGameState(playerName?: string, starterStats?: Partial<StarterStats>): GameState {
  const stats = starterStats || rollStarterStats();
  const cleanName = (playerName || '小虾米').trim().slice(0, 8) || '小虾米';

  const hero = createCharacterInstance(
    {
      id: 'xiao_xiami',
      name: cleanName,
      title: '初入江湖',
      isHero: true,
      alignment: 'neutral',
      sprite: { robe: '#2f5d87', trim: '#e6b85c', hair: '#1d1714', skin: '#edd0b0', weapon: 'none' },
      portrait: { robe: '#2f5d87', accent: '#e6b85c', hair: '#1d1714', style: 'youth', gender: 'm' },
      skills: [{ id: 'baseball_fist', level: 1, exp: 0 }],
    },
    stats
  );

  return {
    version: 1,
    playerName: cleanName,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    playtimeSec: 0,
    mode: 'scene',
    sceneId: 'xiaoxiami_home',
    scenePos: { x: 7, y: 9 },
    overworldPos: { x: 40, y: 42 },
    facing: 's',
    morality: BALANCE.morality.initial,
    silver: 220,
    hasBoat: false,
    collectedBooks: [],
    discoveredLocations: ['xiaoxiami_home', 'nanxian_house', 'heluo_inn'],
    openedChests: [],
    flags: {},
    sparringWins: {},
    dismissedMembers: [],
    party: [hero],
    roster: {},
    inventory: [
      { id: 'zhixue_cao', qty: 4 },
      { id: 'xiaohuan_dan', qty: 3 },
      { id: 'jiedu_san', qty: 2 },
      { id: 'feihuang_shi', qty: 5 },
      { id: 'jiachuan_jian', qty: 1 },
      { id: 'manual_baseball', qty: 1 },
    ],
    endingReached: false,
    activeEndingStats: null,
  };
}

export function serializeState(state: GameState): string {
  return JSON.stringify({
    ...state,
    updatedAt: Date.now(),
  });
}

export function deserializeState(json: string): GameState {
  const parsed: unknown = JSON.parse(json);
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !('party' in parsed) ||
    !Array.isArray(parsed.party) ||
    parsed.party.length === 0
  ) {
    throw new Error('存档数据格式无效');
  }
  const rawSparring = (parsed as { sparringWins?: unknown }).sparringWins;
  const sparringWins: Record<string, number> = {};
  if (rawSparring && typeof rawSparring === 'object' && !Array.isArray(rawSparring)) {
    for (const [k, v] of Object.entries(rawSparring as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        sparringWins[k] = Math.floor(v);
      }
    }
  }
  return {
    ...(parsed as GameState),
    sparringWins,
  };
}

export function saveGameToSlot(slot: number, state: GameState): boolean {
  if (slot < 0 || slot >= SAVE_SLOTS) return false;
  const payload = serializeState(state);
  return storageSet(`${SAVE_KEY_PREFIX}${slot}`, payload);
}

export function loadGameFromSlot(slot: number): GameState | null {
  const raw = storageGet(`${SAVE_KEY_PREFIX}${slot}`);
  if (!raw) return null;
  try {
    return deserializeState(raw);
  } catch {
    return null;
  }
}

export function getSaveSlotSummaries(): SaveSlotSummary[] {
  const summaries: SaveSlotSummary[] = [];
  for (let i = 0; i < SAVE_SLOTS; i++) {
    const data = loadGameFromSlot(i);
    if (!data) {
      summaries.push({ slot: i, empty: true, label: i === 0 ? '自动存档' : `存档位 ${i}` });
    } else {
      summaries.push({
        slot: i,
        empty: false,
        label: i === 0 ? '自动存档' : `存档位 ${i}`,
        playerName: data.playerName,
        books: (data.collectedBooks || []).length,
        morality: data.morality ?? BALANCE.morality.initial,
        silver: data.silver ?? 0,
        sceneId: data.sceneId,
        mode: data.mode,
        level: data.party?.[0]?.level || 1,
        updatedAt: data.updatedAt || Date.now(),
      });
    }
  }
  return summaries;
}

export function hasAnySave(): boolean {
  return getSaveSlotSummaries().some((s) => !s.empty);
}
