import type { BossTier, SkillTier, SparringGateId } from './config/balance.ts';

export type TileId = number;
export type Grid = Uint8Array[];

export type SkillCategory = 'fist' | 'sword' | 'blade' | 'special' | 'medical' | 'poison';
export type SkillInnateScope = 'character' | 'sect' | 'enemy';
export type Alignment = 'neutral' | 'yin' | 'yang';
export type AoePattern = 'single' | 'line' | 'cross' | 'diamond' | 'self_aoe';
export type VfxType = 'palm' | 'taiji' | 'dragon' | 'fire' | 'ice' | 'poison' | 'slash' | 'heal';
export type Facing = 'n' | 's' | 'e' | 'w';
export type BookTier = 'early' | 'mid' | 'late';
export type MoralityRoute = 'righteous' | 'neutral' | 'evil';

export type Coord = {
  x: number;
  y: number;
};

export type DirDef = {
  name: Facing;
  dx: number;
  dy: number;
};

export type StatKey =
  | 'level'
  | 'exp'
  | 'hp'
  | 'maxHp'
  | 'mp'
  | 'maxMp'
  | 'stamina'
  | 'maxStamina'
  | 'atk'
  | 'def'
  | 'spd'
  | 'aptitude'
  | 'medical'
  | 'poison'
  | 'detox'
  | 'fist'
  | 'sword'
  | 'blade'
  | 'special';

export type StarterStats = Record<StatKey, number>;

export type SpriteSpec = {
  robe: string;
  trim: string;
  hair: string;
  skin: string;
  weapon: 'none' | 'sword' | 'blade' | 'staff';
};

export type PortraitSpec = {
  robe: string;
  accent: string;
  hair: string;
  style: 'youth' | 'hero' | 'scholar' | 'rogue' | 'lady' | 'maiden' | 'monk' | 'elder';
  gender: 'm' | 'f';
};

export type SkillDef = {
  id: string;
  name: string;
  category: SkillCategory;
  tier?: SkillTier;
  alignment: Alignment;
  mpCost: number;
  staminaCost: number;
  pattern: AoePattern;
  range: number;
  radius: number;
  basePower: number;
  maxPower: number;
  lv10Power?: number;
  poisonPower?: number;
  healPower?: number;
  maxHealPower?: number;
  mpDrain?: number;
  curePoison?: boolean;
  passive?: boolean;
  manualId?: string;
  innateOnly?: boolean;
  innateScope?: SkillInnateScope;
  vfxType: VfxType;
  description: string;
};

export type BookMeta = {
  id: string;
  char: string;
  name: string;
  locationId: string;
  tier: BookTier;
  hint: string;
  rumor: string;
  rumorSource: string;
  intel: string;
  relatedNpcId?: string;
};

export type ConsumableItem = {
  id: string;
  name: string;
  type: 'consumable';
  price: number;
  hpRestore?: number;
  mpRestore?: number;
  staminaRestore?: number;
  curePoison?: boolean;
  description: string;
};

export type ThrowingItem = {
  id: string;
  name: string;
  type: 'throwing';
  price: number;
  damage: number;
  range: number;
  radius?: number;
  poisonPower?: number;
  description: string;
};

export type WeaponItem = {
  id: string;
  name: string;
  type: 'weapon';
  price: number;
  atkBonus?: number;
  defBonus?: number;
  spdBonus?: number;
  synergySkillIds?: string[];
  synergyMultiplier?: number;
  description: string;
};

export type ArmorItem = {
  id: string;
  name: string;
  type: 'armor';
  price: number;
  atkBonus?: number;
  defBonus?: number;
  spdBonus?: number;
  reflectRatio?: number;
  description: string;
};

export type ManualItem = {
  id: string;
  name: string;
  type: 'manual';
  skillId: string;
  expPerBattle: number;
  statGrowth: Partial<Record<StatKey, number>>;
  minAptitude?: number;
  maxAptitude?: number;
  description: string;
};

export type KeyItem = {
  id: string;
  name: string;
  type: 'key';
  price: number;
  description: string;
};

export type BookItem = {
  id: string;
  name: string;
  type: 'book';
  bookId: string;
  description: string;
};

export type ItemDef =
  | ConsumableItem
  | ThrowingItem
  | WeaponItem
  | ArmorItem
  | ManualItem
  | KeyItem
  | BookItem;

export type SkillEntry = {
  id: string;
  level: number;
  exp: number;
};

export type SkillSeed = string | { id: string; level?: number; exp?: number };

export type CharacterTemplate = {
  id: string;
  name: string;
  title?: string;
  isHero?: boolean;
  alignment?: Alignment;
  bossTier?: BossTier;
  passiveAura?: string | null;
  level?: number;
  maxHp?: number;
  maxMp?: number;
  atk?: number;
  def?: number;
  spd?: number;
  aptitude?: number;
  medical?: number;
  poison?: number;
  detox?: number;
  fist?: number;
  sword?: number;
  blade?: number;
  special?: number;
  equippedWeapon?: string | null;
  equippedArmor?: string | null;
  equippedManual?: string | null;
  skills?: SkillSeed[];
  sprite?: SpriteSpec;
  portrait?: PortraitSpec;
};

export type NpcProfile = {
  name: string;
  title: string;
  sprite: SpriteSpec;
  portrait: PortraitSpec;
};

export type CharacterInstance = {
  id: string;
  name: string;
  title: string;
  isHero: boolean;
  alignment: Alignment;
  bossTier?: BossTier;
  passiveAura: string | null;
  sprite: SpriteSpec;
  portrait: PortraitSpec;
  level: number;
  exp: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  stamina: number;
  maxStamina: number;
  atk: number;
  def: number;
  spd: number;
  aptitude: number;
  medical: number;
  poison: number;
  detox: number;
  fist: number;
  sword: number;
  blade: number;
  special: number;
  poisonLevel: number;
  equippedWeapon: string | null;
  equippedArmor: string | null;
  equippedManual: string | null;
  manualExp: number;
  manualLevel: number;
  skills: SkillEntry[];
  lastBattleSkillId?: string | null;
};

export type InventoryEntry<Id extends string = string> = {
  id: Id;
  qty: number;
};

export type GameState = {
  version: number;
  playerName: string;
  createdAt: number;
  updatedAt: number;
  playtimeSec: number;
  mode: 'overworld' | 'scene';
  sceneId: string;
  scenePos: Coord;
  overworldPos: Coord;
  facing: Facing;
  morality: number;
  silver: number;
  hasBoat: boolean;
  collectedBooks: string[];
  unlockedIntel: string[];
  discoveredLocations: string[];
  openedChests: string[];
  flags: Record<string, boolean>;
  sparringWins: Record<string, number>;
  dismissedMembers: string[];
  party: CharacterInstance[];
  roster: Record<string, CharacterInstance>;
  inventory: InventoryEntry[];
  endingReached: boolean;
  activeEndingStats: Record<string, unknown> | null;
  audioMuted?: boolean;
};

export type SaveSlotSummary =
  | { slot: number; empty: true; label: string }
  | {
      slot: number;
      empty: false;
      label: string;
      playerName: string;
      books: number;
      morality: number;
      silver: number;
      sceneId: string;
      mode: 'overworld' | 'scene';
      level: number;
      updatedAt: number;
    };

export type LocationDef = {
  id: string;
  name: string;
  region: string;
  x: number;
  y: number;
  sceneId: string;
  roofColor: string;
  icon: string;
  requiresBoat?: boolean;
  fastTravelHub?: boolean;
  bookId?: string;
  hidden?: boolean;
  revealFlag?: string;
};

export type ChestOwner = 'unowned' | 'villain' | 'cave' | 'sect' | 'civilian';

export type ChestDef = {
  id: string;
  x: number;
  y: number;
  silver: number;
  items: InventoryEntry[];
  moralityDelta: number;
  label: string;
  owner: ChestOwner;
  stealing?: boolean;
  unlockFlag?: string;
  unlockCompanionId?: string;
  lockedUntilUnlocked?: boolean;
};

export type NpcDef = {
  id: string;
  name: string;
  x: number;
  y: number;
  eventId: string;
  profile?: string;
  companionId?: string;
  enemyProfile?: string;
  facing?: Facing;
};

export type SceneDef = {
  id: string;
  name: string;
  width: number;
  height: number;
  spawn: Coord;
  exit: Coord;
  grid: Grid;
  chests: ChestDef[];
  npcs: NpcDef[];
};

export type BattleArena = 'plains' | 'inn' | 'temple' | 'snow' | 'desert' | 'island' | 'peach' | 'cliff' | 'summit';

export type BattleDef = {
  id: string;
  name: string;
  arena: BattleArena;
  enemies: string[];
  silverReward: number;
  expReward: number;
  isSparring?: boolean;
  drops?: InventoryEntry[];
  firstClearDrops?: InventoryEntry[];
  onVictoryFlags?: string[];
  moralityDelta?: number;
  openEndingAfter?: boolean;
};

/** Authoring-time ID bag. Defaults stay `string` so runners and saves stay loose. */
export type EventIds = {
  item: string;
  battle: string;
  flag: string;
  location: string;
  companion: string;
};

export type EventChoiceOption<I extends EventIds = EventIds> = {
  label: string;
  actions: EventStep<I>[];
  exitLoop?: boolean;
  dynamicBookIntel?: boolean;
  hideWhenAllBooksCollected?: boolean;
};

export type EventStep<I extends EventIds = EventIds> =
  | {
      type: 'dialogue';
      speaker?: string;
      profile?: string;
      companionId?: I['companion'];
      enemyProfile?: string;
      text: string;
    }
  | {
      type: 'choice';
      prompt?: string;
      repeat?: boolean;
      showSilver?: boolean;
      options: EventChoiceOption<I>[];
    }
  | {
      type: 'checkFlag';
      flag: I['flag'];
      onTrue?: EventStep<I>[];
      onFalse?: EventStep<I>[];
    }
  | {
      type: 'checkBooks';
      count: number;
      onTrue?: EventStep<I>[];
      onFalse?: EventStep<I>[];
    }
  | {
      type: 'checkMorality';
      op?: 'lt' | 'gte';
      value: number;
      onTrue?: EventStep<I>[];
      onFalse?: EventStep<I>[];
    }
  | {
      type: 'checkItem';
      itemId: I['item'];
      qty?: number;
      onTrue?: EventStep<I>[];
      onFalse?: EventStep<I>[];
    }
  | {
      type: 'checkParty';
      companionId: I['companion'];
      onTrue?: EventStep<I>[];
      onFalse?: EventStep<I>[];
    }
  | {
      type: 'checkSparringGate';
      gateId: SparringGateId;
      onAllowed?: EventStep<I>[];
      onTooWeak?: EventStep<I>[];
      onTooStrong?: EventStep<I>[];
    }
  | {
      type: 'spendSilver';
      amount: number;
      onSuccess?: EventStep<I>[];
      onFail?: EventStep<I>[];
    }
  | {
      type: 'giveItem';
      itemId: I['item'];
      qty?: number;
    }
  | {
      type: 'removeItem';
      itemId: I['item'];
      qty?: number;
    }
  | {
      type: 'giveBook';
      bookId: I['item'];
    }
  | {
      type: 'changeMorality';
      delta: number;
    }
  | {
      type: 'setFlag';
      flag: I['flag'];
      value?: boolean;
    }
  | {
      type: 'recruit';
      companionId: I['companion'];
      onSuccess?: EventStep<I>[];
      onFail?: EventStep<I>[];
    }
  | {
      type: 'dismiss';
      companionId: I['companion'];
    }
  | {
      type: 'healParty';
    }
  | {
      type: 'giveBoat';
    }
  | {
      type: 'unlockLocation';
      locationId: I['location'];
    }
  | {
      type: 'toast';
      text: string;
    }
  | {
      type: 'startBattle';
      battleId: I['battle'];
    }
  | {
      type: 'showRumor';
      speaker?: string;
      profile?: string;
    }
  | {
      type: 'buyBookIntel';
      tier?: BookTier;
      speaker?: string;
      profile?: string;
    }
  | {
      type: 'showWhereabouts';
      speaker?: string;
      profile?: string;
    }
  | {
      type: 'announceSummit';
      battleId: I['battle'];
      textTemplate: string;
      speaker?: string;
      profile?: string;
    }
  | {
      type: 'openEnding';
    };

export type BattleUnit = {
  uid: string;
  team: 'ally' | 'enemy';
  sourceRef: CharacterInstance | null;
  id: string;
  name: string;
  sprite: SpriteSpec;
  portrait: PortraitSpec;
  alignment: Alignment;
  bossTier?: BossTier;
  passiveAura: string | null;
  level: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  stamina: number;
  maxStamina: number;
  atk: number;
  def: number;
  spd: number;
  aptitude: number;
  medical: number;
  poison: number;
  detox: number;
  fist: number;
  sword: number;
  blade: number;
  special: number;
  equippedWeapon: string | null;
  equippedArmor: string | null;
  poisonLevel: number;
  skills: SkillEntry[];
  lastBattleSkillId?: string | null;
  x: number;
  y: number;
  facing: Facing;
  moved: boolean;
  acted: boolean;
  lunge: number;
};

export type BattlePhase = 'move' | 'skill_target' | 'item_target' | 'busy' | 'victory' | 'defeat';

export type VfxEvent = {
  type: VfxType;
  x: number;
  y: number;
  text?: string;
  color?: string;
  shake?: number;
};

export type BattleResult =
  | {
      outcome: 'victory';
      silver: number;
      exp: number;
      rewards: string[];
      growth: string[];
      openEndingAfter: boolean;
    }
  | {
      outcome: 'defeat';
      openEndingAfter?: boolean;
    };

export type BattleState = {
  def: BattleDef;
  gameState: GameState;
  width: number;
  height: number;
  grid: Grid;
  units: BattleUnit[];
  round: number;
  turnQueue: string[];
  activeUid: string | null;
  phase: BattlePhase;
  selectedSkillId: string | null;
  selectedItemId: string | null;
  autoBattle: boolean;
  logs: string[];
  vfxQueue: VfxEvent[];
  result: BattleResult | null;
};

export type BgmTheme = 'title' | 'overworld' | 'scene' | 'battle' | 'victory';
export type SfxName =
  | 'click'
  | 'step'
  | 'slash'
  | 'palm'
  | 'fire'
  | 'poison'
  | 'heal'
  | 'chest'
  | 'levelup'
  | 'book'
  | 'gallop';

export type ActionResult = { ok: true; message?: string } | { ok: false; reason: string };

export type ReachableNode = {
  x: number;
  y: number;
  cost: number;
  prev: Coord | null;
};

export type EffectiveStats = {
  atk: number;
  def: number;
  spd: number;
  maxHp: number;
  maxMp: number;
  wuxueAura: boolean;
};

export type DialogueChoice = {
  label: string;
  onSelect: () => void;
};

export type DialogueShowOptions = {
  speaker: string;
  role: string;
  portrait: PortraitSpec;
  text: string;
  choices: DialogueChoice[] | null;
  onAdvance: (() => void) | null;
};

export type BookJournalEntry = BookMeta & {
  collected: boolean;
  intelUnlocked: boolean;
  locationName: string;
  locationRegion: string | null;
  locationCoord: Coord | null;
  relatedNpcNote?: string | null;
};

export type MenuTab = 'party' | 'inventory' | 'martial' | 'books' | 'map' | 'save';

export type InteractTarget =
  | { kind: 'landmark'; loc: LocationDef; label?: string }
  | { kind: 'exit'; label?: string }
  | { kind: 'npc'; npc: NpcDef; label?: string }
  | { kind: 'chest'; chest: ChestDef; label?: string };
