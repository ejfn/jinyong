import type {
  CharacterInstance,
  CharacterTemplate,
  Coord,
  GameState,
  SaveSlotSummary,
  SkillEntry,
  StarterStats,
} from '../types.ts';
import { clamp, randInt } from './rng.ts';
import {
  CURRENT_SAVE_VERSION,
  LEGACY_OVERWORLD_SIZE,
  MAX_SKILL_LEVEL,
  OVERWORLD_SIZE,
  SAVE_KEY_PREFIX,
  SAVE_SLOTS,
  WALKABLE_LAND,
} from './constants.ts';
import { ITEMS } from '../data/items.ts';
import { COMPANIONS } from '../data/characters.ts';
import { BALANCE } from '../config/balance.ts';
import { LOCATION_MAP, OVERWORLD_GRID, isNavigableSeaWater } from '../data/overworld.ts';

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
    title: template.title || 'ui.young_hero',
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
  const rawName = (playerName || '').trim();
  const cleanName =
    !rawName || rawName === 'char.xiao_xiami.name' || rawName === '小虾米' || rawName === '小蝦米'
      ? 'char.xiao_xiami.name'
      : rawName.slice(0, 8);

  const hero = createCharacterInstance(
    {
      id: 'xiao_xiami',
      name: cleanName,
      title: 'char.xiao_xiami.title',
      isHero: true,
      alignment: 'neutral',
      sprite: { robe: '#2f5d87', trim: '#e6b85c', hair: '#1d1714', skin: '#edd0b0', weapon: 'none' },
      portrait: { robe: '#2f5d87', accent: '#e6b85c', hair: '#1d1714', style: 'youth', gender: 'm' },
      skills: [{ id: 'baseball_fist', level: 1, exp: 0 }],
    },
    stats
  );

  return {
    version: CURRENT_SAVE_VERSION,
    playerName: cleanName,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    playtimeSec: 0,
    mode: 'scene',
    sceneId: 'xiaoxiami_home',
    scenePos: { x: 7, y: 9 },
    overworldPos: { x: LOCATION_MAP.xiaoxiami_home.x, y: LOCATION_MAP.xiaoxiami_home.y },
    facing: 's',
    morality: BALANCE.morality.initial,
    silver: 220,
    hasBoat: false,
    collectedBooks: [],
    unlockedIntel: [],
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
    audioMuted: false,
  };
}

function stripCharacterDisplayText(char: CharacterInstance): Omit<CharacterInstance, 'name' | 'title'> {
  const { name: _name, title: _title, ...rest } = char;
  void _name;
  void _title;
  return rest;
}

export function serializeState(state: GameState): string {
  const roster: Record<string, Omit<CharacterInstance, 'name' | 'title'>> = {};
  for (const [id, member] of Object.entries(state.roster || {})) {
    roster[id] = stripCharacterDisplayText(member);
  }
  return JSON.stringify({
    ...state,
    party: (state.party || []).map(stripCharacterDisplayText),
    roster,
    updatedAt: Date.now(),
  });
}

export function migrateOverworldPos(
  pos: { x?: number; y?: number } | undefined,
  hasBoat: boolean,
  fromVersion: number
): Coord {
  const home = LOCATION_MAP.xiaoxiami_home;
  const fallback: Coord = { x: home.x, y: home.y + 1 };
  if (!pos || typeof pos.x !== 'number' || typeof pos.y !== 'number' || !Number.isFinite(pos.x) || !Number.isFinite(pos.y)) {
    return fallback;
  }
  const scale = fromVersion < CURRENT_SAVE_VERSION ? OVERWORLD_SIZE / LEGACY_OVERWORLD_SIZE : 1;
  const x = clamp(Math.round(pos.x * scale), 0, OVERWORLD_SIZE - 1);
  const y = clamp(Math.round(pos.y * scale), 0, OVERWORLD_SIZE - 1);

  const startTile = OVERWORLD_GRID[y]?.[x];
  if (WALKABLE_LAND.has(startTile) || (hasBoat && isNavigableSeaWater(x, y))) {
    return { x, y };
  }

  // BFS outward to nearest walkable land tile
  const maxRadius = 20;
  const visited = new Set<string>([`${x},${y}`]);
  const queue: { x: number; y: number; dist: number }[] = [{ x, y, dist: 0 }];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.dist >= maxRadius) continue;
    for (const [dx, dy] of [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= OVERWORLD_SIZE || ny >= OVERWORLD_SIZE) continue;
      const key = `${nx},${ny}`;
      if (visited.has(key)) continue;
      visited.add(key);
      if (WALKABLE_LAND.has(OVERWORLD_GRID[ny][nx])) {
        return { x: nx, y: ny };
      }
      queue.push({ x: nx, y: ny, dist: cur.dist + 1 });
    }
  }
  return fallback;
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
    throw new Error('ui.invalid_save_data_format');
  }
  const raw = parsed as Partial<GameState> & { version?: unknown; overworldPos?: { x?: number; y?: number }; hasBoat?: unknown };
  const fromVersion = typeof raw.version === 'number' && Number.isFinite(raw.version) ? raw.version : 1;
  const hasBoat = Boolean(raw.hasBoat);
  const overworldPos = migrateOverworldPos(raw.overworldPos, hasBoat, fromVersion);

  const rawSparring = (parsed as { sparringWins?: unknown }).sparringWins;
  const sparringWins: Record<string, number> = {};
  if (rawSparring && typeof rawSparring === 'object' && !Array.isArray(rawSparring)) {
    for (const [k, v] of Object.entries(rawSparring as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        sparringWins[k] = Math.floor(v);
      }
    }
  }
  const rawIntel = (parsed as { unlockedIntel?: unknown }).unlockedIntel;
  const unlockedIntel: string[] = Array.isArray(rawIntel)
    ? Array.from(new Set(rawIntel.filter((x): x is string => typeof x === 'string' && x.length > 0)))
    : [];
  const audioMuted = Boolean((parsed as { audioMuted?: unknown }).audioMuted);

  const state: GameState = {
    ...(parsed as GameState),
    version: CURRENT_SAVE_VERSION,
    overworldPos,
    unlockedIntel,
    sparringWins,
    audioMuted,
  };

  // Backfill Spirit Snake Island discovery for legacy saves that already met Nanxian
  if (state.flags?.nanxian_met && Array.isArray(state.discoveredLocations) && !state.discoveredLocations.includes('lingshe_island')) {
    state.discoveredLocations = [...state.discoveredLocations, 'lingshe_island'];
  }
  // Backfill Gaochang Maze reveal flag for legacy saves that already discovered it
  if (Array.isArray(state.discoveredLocations) && state.discoveredLocations.includes('gaochang_maze')) {
    if (!state.flags) state.flags = {};
    state.flags.gaochang_discovered = true;
  }
  // Backfill fallen_to_evil flag for legacy saves already on the evil path
  if (state.morality < BALANCE.morality.evilThreshold) {
    if (!state.flags) state.flags = {};
    state.flags.fallen_to_evil = true;
  }

  // Hydrate character display keys strictly from immutable IDs (legacy saves with Simplified/Traditional names migrate once)
  const LEGACY_HERO_NAMES = new Set(['', '小虾米', '小蝦米', 'Xiao Xiami']);
  const rawPlayerName = typeof state.playerName === 'string' ? state.playerName.trim() : '';
  state.playerName = LEGACY_HERO_NAMES.has(rawPlayerName) ? 'char.xiao_xiami.name' : rawPlayerName;

  const allMembers: CharacterInstance[] = [
    ...state.party,
    ...(state.roster && typeof state.roster === 'object' ? Object.values(state.roster) : []),
  ];
  const companionsRecord = COMPANIONS as Record<string, { name: string; title: string } | undefined>;
  for (const m of allMembers) {
    if (m.id === 'xiao_xiami' || m.isHero) {
      m.name = state.playerName;
      m.title = 'char.xiao_xiami.title';
    } else {
      const def = companionsRecord[m.id];
      if (def) {
        m.name = def.name;
        m.title = def.title;
      }
    }
  }
  const ownedGear = new Set<string>();
  for (const inv of state.inventory || []) {
    if (inv && typeof inv.id === 'string' && inv.qty > 0) ownedGear.add(inv.id);
  }
  for (const m of allMembers) {
    if (m.equippedWeapon) ownedGear.add(m.equippedWeapon);
    if (m.equippedArmor) ownedGear.add(m.equippedArmor);
  }
  const signatureBackfill: { charId: string; slot: 'equippedWeapon' | 'equippedArmor'; itemId: string }[] = [
    { charId: 'huang_rong', slot: 'equippedWeapon', itemId: 'dagou_stick' },
    { charId: 'huang_rong', slot: 'equippedArmor', itemId: 'ruanwei_armor' },
    { charId: 'yang_guo', slot: 'equippedWeapon', itemId: 'xuantie_jian' },
    { charId: 'hu_fei', slot: 'equippedWeapon', itemId: 'lengyue_dao' },
  ];
  for (const rule of signatureBackfill) {
    if (ownedGear.has(rule.itemId)) continue;
    const target = allMembers.find((m) => m.id === rule.charId);
    if (target && !target[rule.slot]) {
      target[rule.slot] = rule.itemId;
      ownedGear.add(rule.itemId);
    }
  }

  // Backfill newly introduced manuals for legacy saves that already opened the source chest
  if (!Array.isArray(state.inventory)) state.inventory = [];
  const ownedManuals = new Set<string>();
  for (const inv of state.inventory) {
    if (inv && typeof inv.id === 'string' && inv.qty > 0) ownedManuals.add(inv.id);
  }
  for (const m of allMembers) {
    if (m.equippedManual) ownedManuals.add(m.equippedManual);
  }
  const openedChests = new Set(Array.isArray(state.openedChests) ? state.openedChests : []);
  const grantManualIfMissing = (itemId: string) => {
    if (!ownedManuals.has(itemId)) {
      state.inventory.push({ id: itemId, qty: 1 });
      ownedManuals.add(itemId);
    }
  };
  const manualChestBackfill: { chestId: string; items: string[] }[] = [
    { chestId: 'chest_jueqing_swords', items: ['manual_anran_palm', 'manual_yunv_sword', 'manual_yunv_heart'] },
    { chestId: 'chest_wudang', items: ['manual_taiji_sword', 'manual_wudang_sword'] },
    { chestId: 'chest_wuliang', items: ['manual_tianshan_zhemei', 'manual_tianshan_liuyang'] },
    { chestId: 'chest_yaowang', items: ['manual_healing', 'manual_detox_art'] },
    { chestId: 'chest_leigu', items: ['manual_lingbo', 'manual_tianshan_liuyang'] },
    { chestId: 'chest_miao', items: ['manual_hujia', 'manual_miaojia_sword'] },
    { chestId: 'chest_tangshi', items: ['manual_shenzhao'] },
    { chestId: 'chest_taohua', items: ['manual_dragon_palm', 'manual_dog_beating'] },
    { chestId: 'chest_heimu', items: ['manual_sunflower', 'manual_xixing'] },
    { chestId: 'chest_heimu_secret', items: ['manual_xixing'] },
    { chestId: 'chest_xueshan', items: ['manual_blood_blade', 'manual_flame_blade'] },
    { chestId: 'chest_motian', items: ['manual_shenzhao', 'manual_miaojia_sword'] },
    { chestId: 'chest_shendiao', items: ['manual_xuantie_sword'] },
  ];
  for (const rule of manualChestBackfill) {
    if (openedChests.has(rule.chestId)) {
      for (const itemId of rule.items) grantManualIfMissing(itemId);
    }
  }
  const manualFlagBackfill: { flag: string; itemId: string }[] = [
    { flag: 'book_03_done', itemId: 'manual_blood_blade' },
    { flag: 'book_08_done', itemId: 'manual_xixing' },
    { flag: 'book_10_done', itemId: 'manual_xuantie_sword' },
    { flag: 'xueshan_spar_won', itemId: 'manual_flame_blade' },
    { flag: 'shaolin_spar_won', itemId: 'manual_yinyang_palm' },
    { flag: 'wudang_spar_won', itemId: 'manual_taiji_fist' },
    { flag: 'feng_qingyang_won', itemId: 'manual_dugu' },
    { flag: 'zhou_botong_spar_won', itemId: 'manual_jiuyin' },
    { flag: 'taohua_duo_trial_won', itemId: 'manual_jiuyin' },
    { flag: 'huang_yaoshi_trial_won', itemId: 'manual_tanzhi_finger' },
    { flag: 'hong_qigong_trial_won', itemId: 'manual_dog_beating' },
    { flag: 'leigu_done', itemId: 'manual_six_meridian' },
  ];
  for (const rule of manualFlagBackfill) {
    if (state.flags?.[rule.flag]) {
      grantManualIfMissing(rule.itemId);
    }
  }
  const manualSparringBackfill: { battleId: string; itemId: string }[] = [
    { battleId: 'shaolin_spar', itemId: 'manual_yinyang_palm' },
    { battleId: 'wudang_spar', itemId: 'manual_taiji_fist' },
    { battleId: 'feng_qingyang_spar', itemId: 'manual_dugu' },
    { battleId: 'zhou_botong_spar', itemId: 'manual_jiuyin' },
    { battleId: 'taohua_duo_trial', itemId: 'manual_jiuyin' },
    { battleId: 'huang_yaoshi_trial', itemId: 'manual_tanzhi_finger' },
    { battleId: 'hong_qigong_trial', itemId: 'manual_dog_beating' },
  ];
  for (const rule of manualSparringBackfill) {
    if ((state.sparringWins?.[rule.battleId] || 0) > 0) {
      grantManualIfMissing(rule.itemId);
    }
  }
  const hasTianBoguang =
    Boolean(state.flags?.recruited_tian_boguang) || allMembers.some((m) => m.id === 'tian_boguang');
  if (hasTianBoguang) {
    grantManualIfMissing('manual_kuangfeng_blade');
  }

  // Migrate legacy saves where extorting Lin Pingzhi set fuwei_done instead of fuwei_extorted
  if (state.flags?.fuwei_done && !state.flags?.fuwei_extorted) {
    let bixieCopies = 0;
    for (const inv of state.inventory) {
      if (inv && inv.id === 'manual_bixie' && inv.qty > 0) bixieCopies += inv.qty;
    }
    for (const m of allMembers) {
      if (m.equippedManual === 'manual_bixie') bixieCopies += 1;
    }
    const knowsBixie = allMembers.some((m) => (m.skills || []).some((s) => s.id === 'bixie_sword'));
    const looksExtorted =
      (!openedChests.has('chest_fuwei_bixie') && (bixieCopies > 0 || knowsBixie)) ||
      bixieCopies >= 2;
    if (looksExtorted) {
      state.flags.fuwei_extorted = true;
      state.flags.fuwei_done = false;
    }
  }

  // Left-Right Combat is learned at max level; lift legacy mid-level copies
  for (const m of allMembers) {
    const hubo = (m.skills || []).find((s) => s.id === 'zuoyou_hubo');
    if (hubo && hubo.level < MAX_SKILL_LEVEL) {
      hubo.level = MAX_SKILL_LEVEL;
      hubo.exp = 0;
    }
  }

  // Stop cultivating manuals whose skill has already reached MAX_SKILL_LEVEL
  const itemsRecord = ITEMS as Record<string, { type?: string; skillId?: string } | undefined>;
  for (const m of allMembers) {
    if (!m.equippedManual) continue;
    const manual = itemsRecord[m.equippedManual];
    if (manual?.type === 'manual' && manual.skillId) {
      const sk = (m.skills || []).find((s) => s.id === manual.skillId);
      if (sk && sk.level >= MAX_SKILL_LEVEL) {
        sk.exp = 0;
        m.equippedManual = null;
      }
    }
  }

  return state;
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
      summaries.push({ slot: i, empty: true, label: i === 0 ? 'ui.autosave' : `ui.save_slot_${i}` });
    } else {
      summaries.push({
        slot: i,
        empty: false,
        label: i === 0 ? 'ui.autosave' : `ui.save_slot_${i}`,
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
