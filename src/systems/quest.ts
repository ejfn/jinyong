import type {
  BookJournalEntry,
  ChestDef,
  DialogueShowOptions,
  EventStep,
  GameState,
  ItemDef,
  PortraitSpec,
  SfxName,
} from '../types.ts';
import { BALANCE } from '../config/balance.ts';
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
            text: step.text,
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
            text: step.prompt || '你将如何应对？',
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
          this.handlers.showToast(`获得「${item?.name || step.itemId}」×${step.qty || 1}`, item?.type === 'book' ? 'book' : '');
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
          this.handlers.showToast(`天书入手：《${ITEMS_RECORD[step.bookId]?.name || step.bookId}》`, 'book');
          this.handlers.onStateChange();
          break;
        }
        case 'changeMorality': {
          changeMorality(state, step.delta || 0);
          this.handlers.showToast(`道德 ${step.delta >= 0 ? '+' : ''}${step.delta}`);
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
            this.handlers.showToast(`${res.member.name}加入队伍！`);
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
          this.handlers.showToast('已获得渡海舟楫！可乘船前往东海诸岛。');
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
          this.handlers.showToast(step.text);
          break;
        }
        case 'startBattle': {
          this.running = false;
          this.stack = [];
          this.handlers.hideDialogue?.();
          this.handlers.startBattle(step.battleId);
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

export function getBookJournalEntries(state: GameState): BookJournalEntry[] {
  const collected = new Set(state.collectedBooks || []);
  return BOOKS.map((b) => ({
    ...b,
    collected: collected.has(b.id),
    locationName: LOCATION_MAP[b.locationId]?.name || b.locationId,
  }));
}
