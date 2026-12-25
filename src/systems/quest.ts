import type {
  BookJournalEntry,
  BookMeta,
  BookTier,
  ChestDef,
  Coord,
  DialogueShowOptions,
  EventStep,
  GameState,
  ItemDef,
  MoralityRoute,
  PortraitSpec,
  SfxName,
} from '../types.ts';
import { BALANCE, type SparringGateId } from '../config/balance.ts';
import { BOOKS, ITEMS } from '../data/items.ts';
import { LOCATION_MAP } from '../data/overworld.ts';
import { COMPANIONS, ENEMIES, NPC_PROFILES } from '../data/characters.ts';
import {
  addItemToInventory,
  removeItemFromInventory,
  hasItem,
  healParty,
  changeMorality,
  recruitCompanion,
} from './progression.ts';
import { t } from '../i18n/index.ts';
import { getMigratedWhereaboutsSummary, getNpcCurrentLocation } from './npcMigration.ts';
import { resolveSummitEnemies } from './battle.ts';

const ITEMS_RECORD: Record<string, ItemDef> = ITEMS;
const COMPANIONS_RECORD: Record<string, { name: string; title?: string; portrait?: PortraitSpec }> = COMPANIONS;
const ENEMIES_RECORD: Record<string, { name: string; title?: string; portrait?: PortraitSpec }> = ENEMIES;
const NPC_PROFILES_RECORD: Record<string, { name: string; title: string; portrait: PortraitSpec }> = NPC_PROFILES;

const DEFAULT_PORTRAIT: PortraitSpec = {
  robe: '#2f5d87',
  accent: '#e6b85c',
  hair: '#1d1714',
  style: 'youth',
  gender: 'm',
};

type DialogueStep = Extract<EventStep, { type: 'dialogue' }>;

export function resolveSpeakerVisual(step: DialogueStep): { name: string; title: string; portrait: PortraitSpec } {
  if (step.companionId && COMPANIONS_RECORD[step.companionId]) {
    const c = COMPANIONS_RECORD[step.companionId];
    return { name: c.name, title: c.title || '', portrait: c.portrait || DEFAULT_PORTRAIT };
  }
  if (step.enemyProfile && ENEMIES_RECORD[step.enemyProfile]) {
    const e = ENEMIES_RECORD[step.enemyProfile];
    return { name: e.name, title: e.title || '', portrait: e.portrait || DEFAULT_PORTRAIT };
  }
  if (step.profile && NPC_PROFILES_RECORD[step.profile]) {
    return NPC_PROFILES_RECORD[step.profile];
  }
  if (step.profile && ENEMIES_RECORD[step.profile]) {
    const e = ENEMIES_RECORD[step.profile];
    return { name: e.name, title: e.title || '', portrait: e.portrait || DEFAULT_PORTRAIT };
  }
  return {
    name: step.speaker || '小虾米',
    title: '',
    portrait: DEFAULT_PORTRAIT,
  };
}

export type EventRunnerHandlers = {
  showDialogue: (opts: DialogueShowOptions) => void;
  hideDialogue?: () => void;
  showToast: (text: string, variant?: string) => void;
  startBattle: (battleId: string) => void;
  openEnding: () => void;
  onStateChange: () => void;
  playSfx?: (name: SfxName) => void;
};

export class EventRunner {
  handlers: EventRunnerHandlers;
  stack: EventStep[];
  running: boolean;
  lastSpeakerInfo: { speaker: string; role: string; portrait: PortraitSpec } | null;

  constructor(handlers: EventRunnerHandlers) {
    this.handlers = handlers;
    this.stack = [];
    this.running = false;
    this.lastSpeakerInfo = null;
  }

  run(steps: EventStep[], state: GameState): void {
    if (!steps || steps.length === 0) return;
    this.stack = [...steps];
    this.running = true;
    this.next(state);
  }

  cancel(): void {
    this.stack = [];
    this.running = false;
    this.lastSpeakerInfo = null;
    this.handlers.hideDialogue?.();
  }

  insertFront(steps: EventStep[]): void {
    if (!steps || steps.length === 0) return;
    this.stack = [...steps, ...this.stack];
  }

  next(state: GameState): void {
    while (this.stack.length > 0) {
      const step = this.stack.shift()!;
      switch (step.type) {
        case 'dialogue': {
          const visual = resolveSpeakerVisual(step);
          this.lastSpeakerInfo = {
            speaker: step.speaker || visual.name,
            role: visual.title || '',
            portrait: visual.portrait,
          };
          this.handlers.showDialogue({
            ...this.lastSpeakerInfo,
            text: t(step.text),
            choices: null,
            onAdvance: () => this.next(state),
          });
          return;
        }
        case 'choice': {
          const lastSpeaker = this.lastSpeakerInfo || {
            speaker: '抉择',
            role: '',
            portrait: NPC_PROFILES.nanxian.portrait,
          };
          this.handlers.showDialogue({
            speaker: lastSpeaker.speaker,
            role: lastSpeaker.role,
            portrait: lastSpeaker.portrait,
            text: t(step.prompt || '你将如何应对？'),
            choices: step.options.map((opt) => ({
              label: opt.label,
              onSelect: () => {
                this.insertFront(opt.actions || []);
                this.next(state);
              },
            })),
            onAdvance: null,
          });
          return;
        }
        case 'checkFlag': {
          const branch = state.flags[step.flag] ? step.onTrue : step.onFalse;
          this.insertFront(branch || []);
          break;
        }
        case 'checkBooks': {
          const ok = (state.collectedBooks || []).length >= (step.count || 14);
          this.insertFront((ok ? step.onTrue : step.onFalse) || []);
          break;
        }
        case 'checkMorality': {
          const ok = step.op === 'lt' ? state.morality < step.value : state.morality >= step.value;
          this.insertFront((ok ? step.onTrue : step.onFalse) || []);
          break;
        }
        case 'checkItem': {
          const ok = hasItem(state, step.itemId, step.qty || 1);
          this.insertFront((ok ? step.onTrue : step.onFalse) || []);
          break;
        }
        case 'checkParty': {
          const ok = state.party.some((m) => m.id === step.companionId);
          this.insertFront((ok ? step.onTrue : step.onFalse) || []);
          break;
        }
        case 'checkSparringGate': {
          const verdict = evaluateSparringGate(state, step.gateId);
          const branch =
            verdict === 'too_strong'
              ? step.onTooStrong
              : verdict === 'too_weak'
                ? step.onTooWeak
                : step.onAllowed;
          this.insertFront(branch || []);
          break;
        }
        case 'spendSilver': {
          if (state.silver >= step.amount) {
            state.silver -= step.amount;
            this.insertFront(step.onSuccess || []);
          } else {
            this.insertFront(step.onFail || []);
          }
          this.handlers.onStateChange();
          break;
        }
        case 'giveItem': {
          addItemToInventory(state, step.itemId, step.qty || 1);
          const item = ITEMS_RECORD[step.itemId];
          this.handlers.playSfx?.(item?.type === 'book' ? 'book' : 'chest');
          this.handlers.showToast(
            t('获得「{item}」×{qty}', { item: item ? t(item.name) : step.itemId, qty: step.qty || 1 }),
            item?.type === 'book' ? 'book' : ''
          );
          this.handlers.onStateChange();
          break;
        }
        case 'removeItem': {
          removeItemFromInventory(state, step.itemId, step.qty || 1);
          this.handlers.onStateChange();
          break;
        }
        case 'giveBook': {
          addItemToInventory(state, step.bookId, 1);
          this.handlers.playSfx?.('book');
          const bookDef = ITEMS_RECORD[step.bookId];
          this.handlers.showToast(
            t('天书入手：《{book}》', { book: bookDef ? t(bookDef.name) : step.bookId }),
            'book'
          );
          this.handlers.onStateChange();
          break;
        }
        case 'changeMorality': {
          changeMorality(state, step.delta || 0);
          this.handlers.showToast(t('道德 {delta}', { delta: `${step.delta >= 0 ? '+' : ''}${step.delta}` }));
          this.handlers.onStateChange();
          break;
        }
        case 'setFlag': {
          state.flags[step.flag] = step.value !== undefined ? step.value : true;
          this.handlers.onStateChange();
          break;
        }
        case 'recruit': {
          const res = recruitCompanion(state, step.companionId);
          if (res.ok) {
            this.handlers.playSfx?.('levelup');
            this.handlers.showToast(t('{name}加入队伍！', { name: t(res.member.name) }));
            this.insertFront(step.onSuccess || []);
          } else {
            this.handlers.showToast(res.reason);
            this.insertFront(step.onFail || []);
          }
          this.handlers.onStateChange();
          break;
        }
        case 'healParty': {
          healParty(state);
          this.handlers.playSfx?.('heal');
          this.handlers.onStateChange();
          break;
        }
        case 'giveBoat': {
          state.hasBoat = true;
          this.handlers.playSfx?.('chest');
          this.handlers.showToast(t('已获得渡海舟楫！可乘船前往东海诸岛。'));
          this.handlers.onStateChange();
          break;
        }
        case 'unlockLocation': {
          if (!state.discoveredLocations.includes(step.locationId)) {
            state.discoveredLocations.push(step.locationId);
          }
          this.handlers.onStateChange();
          break;
        }
        case 'toast': {
          this.handlers.showToast(t(step.text));
          break;
        }
        case 'startBattle': {
          this.running = false;
          this.stack = [];
          this.handlers.hideDialogue?.();
          this.handlers.startBattle(step.battleId);
          return;
        }
        case 'showRumor': {
          const rumor = getNextBookRumor(state);
          const visual = resolveSpeakerVisual({
            type: 'dialogue',
            speaker: step.speaker,
            profile: step.profile,
            text: '',
          });
          this.lastSpeakerInfo = {
            speaker: step.speaker || visual.name,
            role: visual.title || '',
            portrait: visual.portrait,
          };
          const text = rumor
            ? t('【{tier} · {book}】{text}\n（消息来源：{source}）', {
                tier: t(rumor.tierLabel),
                book: t(rumor.book.name),
                text: t(rumor.text),
                source: t(rumor.book.rumorSource),
              })
            : t('十四部天书已悉数现世！江湖中人都在传言，华山圣堂的时空之门即将开启！');
          this.handlers.showDialogue({
            ...this.lastSpeakerInfo,
            text,
            choices: null,
            onAdvance: () => this.next(state),
          });
          return;
        }
        case 'buyBookIntel': {
          const res = purchaseBookIntel(state, step.tier);
          const visual = resolveSpeakerVisual({
            type: 'dialogue',
            speaker: step.speaker,
            profile: step.profile,
            text: '',
          });
          this.lastSpeakerInfo = {
            speaker: step.speaker || visual.name,
            role: visual.title || '',
            portrait: visual.portrait,
          };
          let text: string;
          if (res.ok) {
            this.handlers.playSfx?.('chest');
            this.handlers.showToast(
              t('已购得《{book}》精准情报，已同步至天书图鉴！', { book: t(res.book.name) })
            );
            this.handlers.onStateChange();
            const coordStr = res.coord ? `(${res.coord.x}, ${res.coord.y})` : '';
            text = t('【{book} · {loc} {coord}】\n{intel}', {
              book: t(res.book.name),
              loc: t(res.locationName),
              coord: coordStr,
              intel: t(res.book.intel),
            });
          } else if (res.reason === 'all_unlocked') {
            text = step.tier
              ? t('该档位天书的精准情报你已尽数入手或收集，无需再破费银两啦！')
              : t('十四部天书的精准情报你已尽数入手或收集，无需再破费银两啦！');
          } else {
            text = t('这份情报作价 {price} 两银子，少侠囊中还差 {n} 两，攒够了再来吧。', {
              price: res.price || 0,
              n: res.shortfall || 0,
            });
          }
          this.handlers.showDialogue({
            ...this.lastSpeakerInfo,
            text,
            choices: null,
            onAdvance: () => this.next(state),
          });
          return;
        }
        case 'showWhereabouts': {
          const moved = getMigratedWhereaboutsSummary(state);
          const visual = resolveSpeakerVisual({
            type: 'dialogue',
            speaker: step.speaker,
            profile: step.profile,
            text: '',
          });
          this.lastSpeakerInfo = {
            speaker: step.speaker || visual.name,
            role: visual.title || '',
            portrait: visual.portrait,
          };
          const text =
            moved.length > 0
              ? moved
                  .map((info) => {
                    const coordStr = info.coord ? ` (${info.coord.x}, ${info.coord.y})` : '';
                    return t('· {name} → 「{scene}」{coord}：{note}', {
                      name: t(info.name),
                      scene: t(info.sceneName),
                      coord: coordStr,
                      note: info.whereaboutsNote ? t(info.whereaboutsNote) : '',
                    });
                  })
                  .join('\n')
              : t('眼下江湖诸位豪杰皆仍在故地未动，待你历练更深、破开天书或门派迷局后，自会有新的去向传闻。');
          this.handlers.showDialogue({
            ...this.lastSpeakerInfo,
            text,
            choices: null,
            onAdvance: () => this.next(state),
          });
          return;
        }
        case 'announceSummit': {
          const enemyIds = resolveSummitEnemies(state, step.battleId);
          const bosses = enemyIds.map((id) => t(ENEMIES_RECORD[id]?.name || id)).join(t('、'));
          const visual = resolveSpeakerVisual({
            type: 'dialogue',
            speaker: step.speaker,
            profile: step.profile,
            text: '',
          });
          this.lastSpeakerInfo = {
            speaker: step.speaker || visual.name,
            role: visual.title || '',
            portrait: visual.portrait,
          };
          this.handlers.showDialogue({
            ...this.lastSpeakerInfo,
            text: t(step.textTemplate, { bosses }),
            choices: null,
            onAdvance: () => this.next(state),
          });
          return;
        }
        case 'openEnding': {
          this.running = false;
          this.stack = [];
          this.handlers.hideDialogue?.();
          this.handlers.openEnding();
          return;
        }
        default: {
          const _never: never = step;
          void _never;
          break;
        }
      }
    }

    this.running = false;
    this.handlers.hideDialogue?.();
  }
}

export type ChestMoralityEval = {
  isStealing: boolean;
  moralityDelta: number;
  unlockedByOwner: boolean;
};

export function evaluateChestMorality(state: GameState, chest: ChestDef): ChestMoralityEval {
  if (chest.owner === 'unowned' || chest.owner === 'cave' || chest.owner === 'villain') {
    return { isStealing: false, moralityDelta: 0, unlockedByOwner: false };
  }

  const basePenalty =
    chest.moralityDelta < 0
      ? chest.moralityDelta
      : chest.stealing
        ? chest.owner === 'sect'
          ? BALANCE.chests.sectStealingMoralityPenalty
          : BALANCE.chests.defaultStealingMoralityPenalty
        : 0;

  if (!chest.stealing && basePenalty >= 0) {
    return { isStealing: false, moralityDelta: chest.moralityDelta || 0, unlockedByOwner: false };
  }

  const flagUnlocked = Boolean(chest.unlockFlag && state.flags?.[chest.unlockFlag]);
  const companionUnlocked = Boolean(
    chest.unlockCompanionId &&
      (state.party.some((m) => m.id === chest.unlockCompanionId) ||
        Boolean(state.roster?.[chest.unlockCompanionId]))
  );
  if (flagUnlocked || companionUnlocked) {
    return { isStealing: false, moralityDelta: 0, unlockedByOwner: true };
  }

  return {
    isStealing: basePenalty < 0,
    moralityDelta: basePenalty,
    unlockedByOwner: false,
  };
}

const BOOK_TIER_ORDER: Record<BookTier, number> = { early: 0, mid: 1, late: 2 };

export const BOOK_TIER_LABELS: Record<BookTier, string> = {
  early: '前期',
  mid: '中期',
  late: '后期',
};

export type SparringGateVerdict = 'allowed' | 'too_weak' | 'too_strong';

type SparringGateConfig = {
  minAvgLevel?: number;
  maxAvgLevel?: number;
  minBooks?: number;
  maxBooks?: number;
  bondCompanions?: readonly string[];
  requireFlag?: string;
  requireFlagForTooStrong?: string;
  bypassFlag?: string;
};

/**
 * Evaluate whether the party is appropriately matched for a sparring NPC.
 * Keeps NPCs visible while gating extreme level mismatches (with bond/progress bypasses).
 */
export function evaluateSparringGate(state: GameState, gateId: SparringGateId): SparringGateVerdict {
  const cfg = BALANCE.sparring.gates[gateId] as SparringGateConfig;
  const party = state.party || [];
  const avgLevel =
    party.length > 0 ? party.reduce((sum, m) => sum + (m.level || 1), 0) / party.length : 1;
  const books = (state.collectedBooks || []).length;
  const flags = state.flags || {};

  if (cfg.maxAvgLevel !== undefined) {
    const levelTooHigh = avgLevel >= cfg.maxAvgLevel;
    const booksOk = cfg.maxBooks === undefined || books >= cfg.maxBooks;
    const flagOk = !cfg.requireFlagForTooStrong || Boolean(flags[cfg.requireFlagForTooStrong]);
    if (levelTooHigh && booksOk && flagOk) return 'too_strong';
    return 'allowed';
  }

  if (cfg.minAvgLevel !== undefined) {
    if (cfg.bypassFlag && flags[cfg.bypassFlag]) return 'allowed';
    if (cfg.requireFlag && !flags[cfg.requireFlag]) return 'too_weak';
    const hasBond = Boolean(cfg.bondCompanions?.some((id) => party.some((m) => m.id === id)));
    const levelOk = avgLevel >= cfg.minAvgLevel;
    const booksOk = cfg.minBooks !== undefined && books >= cfg.minBooks;
    if (levelOk || booksOk || hasBond) return 'allowed';
    return 'too_weak';
  }

  return 'allowed';
}

export function getMoralityRoute(morality: number): MoralityRoute {
  if (morality >= BALANCE.morality.righteousThreshold) return 'righteous';
  if (morality < BALANCE.morality.evilThreshold) return 'evil';
  return 'neutral';
}

export function getNextBookRumor(
  state: GameState
): { book: BookMeta; tierLabel: string; text: string } | null {
  const collected = new Set(state.collectedBooks || []);
  const pending = BOOKS.filter((b) => !collected.has(b.id)).sort(
    (a, b) => BOOK_TIER_ORDER[a.tier] - BOOK_TIER_ORDER[b.tier]
  );
  const next = pending[0];
  if (!next) return null;
  return {
    book: next,
    tierLabel: BOOK_TIER_LABELS[next.tier],
    text: next.rumor,
  };
}

export function getBookIntelPrice(tier: BookTier): number {
  return BALANCE.intel.bookIntelPrice[tier];
}

export function getNextLockedIntelBook(state: GameState, tier?: BookTier): BookMeta | null {
  const collected = new Set(state.collectedBooks || []);
  const unlocked = new Set(state.unlockedIntel || []);
  const pending = BOOKS.filter(
    (b) => !collected.has(b.id) && !unlocked.has(b.id) && (!tier || b.tier === tier)
  ).sort((a, b) => BOOK_TIER_ORDER[a.tier] - BOOK_TIER_ORDER[b.tier]);
  return pending[0] || null;
}

export type IntelPurchaseResult =
  | { ok: true; book: BookMeta; price: number; locationName: string; coord: Coord | null }
  | { ok: false; reason: 'all_unlocked' | 'insufficient_silver'; price?: number; shortfall?: number; book?: BookMeta };

export function purchaseBookIntel(state: GameState, tier?: BookTier): IntelPurchaseResult {
  if (!Array.isArray(state.unlockedIntel)) state.unlockedIntel = [];
  const book = getNextLockedIntelBook(state, tier);
  if (!book) {
    return { ok: false, reason: 'all_unlocked' };
  }
  const price = getBookIntelPrice(book.tier);
  if (state.silver < price) {
    return { ok: false, reason: 'insufficient_silver', price, shortfall: price - state.silver, book };
  }
  state.silver -= price;
  if (!state.unlockedIntel.includes(book.id)) {
    state.unlockedIntel.push(book.id);
  }
  const loc = LOCATION_MAP[book.locationId];
  return {
    ok: true,
    book,
    price,
    locationName: loc?.name || book.locationId,
    coord: loc ? { x: loc.x, y: loc.y } : null,
  };
}

export function getBookJournalEntries(state: GameState): BookJournalEntry[] {
  const collected = new Set(state.collectedBooks || []);
  const unlocked = new Set(state.unlockedIntel || []);
  return BOOKS.map((b) => {
    const loc = LOCATION_MAP[b.locationId];
    let relatedNpcNote: string | null = null;
    if (b.relatedNpcId) {
      const npcLoc = getNpcCurrentLocation(b.relatedNpcId, state);
      if (npcLoc && npcLoc.migrated && !npcLoc.inParty) {
        relatedNpcNote = t('人物去向：{name}已迁至「{scene}」', {
          name: t(npcLoc.name),
          scene: t(npcLoc.sceneName),
        });
      }
    }
    return {
      ...b,
      collected: collected.has(b.id),
      intelUnlocked: unlocked.has(b.id),
      locationName: loc?.name || b.locationId,
      locationCoord: loc ? { x: loc.x, y: loc.y } : null,
      relatedNpcNote,
    };
  });
}
