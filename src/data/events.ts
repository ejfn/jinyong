import type { EventStep } from '../types.ts';
import { BOOK_EVENTS } from './events/books.ts';
import { HOME_EVENTS } from './events/home.ts';
import { INN_EVENTS } from './events/inns.ts';
import { LANDMARK_EVENTS } from './events/landmarks.ts';
import { NANXIAN_EVENTS } from './events/nanxian.ts';
import { RECRUIT_EVENTS } from './events/recruit.ts';
import { SECT_EVENTS } from './events/sects.ts';
import { SUMMIT_EVENTS } from './events/summit.ts';
import { TRIAL_EVENTS } from './events/trials.ts';

export { BATTLES, type BattleId } from './events/battles.ts';
export type { GameEventIds } from './events/ids.ts';
import type { GameEventIds } from './events/ids.ts';

export const EVENTS = {
  ...HOME_EVENTS,
  ...NANXIAN_EVENTS,
  ...INN_EVENTS,
  ...RECRUIT_EVENTS,
  ...SECT_EVENTS,
  ...BOOK_EVENTS,
  ...SUMMIT_EVENTS,
  ...LANDMARK_EVENTS,
  ...TRIAL_EVENTS,
} satisfies Record<string, EventStep<GameEventIds>[]>;

export type EventId = keyof typeof EVENTS;
