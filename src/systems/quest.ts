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
import {
  BALANCE,
  evaluateSparringGate,
  type SparringGateVerdict,
} from '../config/balance.ts';

export { evaluateSparringGate, type SparringGateVerdict };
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
    name: step.speaker || '小蝦米',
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
            speaker: '抉擇',
            role: '',
            portrait: NPC_PROFILES.nanxian.portrait,
          };
          const basePrompt = t(step.prompt || '你將如何應對？');
          const promptText = step.showSilver
            ? t('{prompt}（當前銀兩：{n} 兩）', { prompt: basePrompt, n: state.silver })
            : basePrompt;
          this.handlers.showDialogue({
            speaker: lastSpeaker.speaker,
            role: lastSpeaker.role,
            portrait: lastSpeaker.portrait,
            text: promptText,
            choices: step.options.map((opt) => ({
              label: opt.label,
              onSelect: () => {
                if (step.repeat && !opt.exitLoop) {
                  this.insertFront([...(opt.actions || []), step]);
                } else {
                  this.insertFront(opt.actions || []);
                }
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
            t('獲得「{item}」×{qty}', { item: item ? t(item.name) : step.itemId, qty: step.qty || 1 }),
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
            t('天書入手：《{book}》', { book: bookDef ? t(bookDef.name) : step.bookId }),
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
            this.handlers.showToast(t('{name}加入隊伍！', { name: t(res.member.name) }));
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
          this.handlers.showToast(t('已獲得渡海舟楫！可乘船前往東海諸島。'));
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
            ? t('【{tier} · {book}】{text}\n（訊息來源：{source}）', {
                tier: t(rumor.tierLabel),
                book: t(rumor.book.name),
                text: t(rumor.text),
                source: t(rumor.book.rumorSource),
              })
            : t('十四部天書已悉數現世！江湖中人都在傳言，華山聖堂的時空之門即將開啟！');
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
              t('已購得《{book}》精準情報，已同步至天書圖鑑！', { book: t(res.book.name) })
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
            const collectedSet = new Set(state.collectedBooks || []);
            const unlockedSet = new Set(state.unlockedIntel || []);
            const pendingWithIntel = BOOKS.filter(
              (b) => !collectedSet.has(b.id) && unlockedSet.has(b.id) && (!step.tier || b.tier === step.tier)
            );
            if (pendingWithIntel.length > 0) {
              const names = pendingWithIntel.map((b) => t('《{name}》', { name: t(b.name) })).join(t('、'));
              text = step.tier
                ? t('該檔位尚未入手的天書情報（{books}）你早已買過啦，開啟「天書圖鑑」即可重溫，不必再破費銀兩！', {
                    books: names,
                  })
                : t('其餘尚未入手的天書情報（{books}）你早已買過啦，開啟「天書圖鑑」即可重溫，不必再破費銀兩！', {
                    books: names,
                  });
            } else {
              text = step.tier
                ? t('該檔位天書你已全部集齊，無需再破費銀兩啦！')
                : t('十四部天書你已全部集齊，無需再破費銀兩啦！');
            }
          } else {
            text = t('這份情報作價 {price} 兩銀子，少俠囊中還差 {n} 兩，攢夠了再來吧。', {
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
              : t('眼下江湖諸位豪傑皆仍在故地未動，待你歷練更深、破開天書或門派迷局後，自會有新的去向傳聞。');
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
  late: '後期',
};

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
        relatedNpcNote = t('人物去向：{name}已遷至「{scene}」', {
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
