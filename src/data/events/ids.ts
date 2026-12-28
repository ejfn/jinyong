import type { CompanionId } from '../characters.ts';
import type { FlagId } from '../flags.ts';
import type { ItemId } from '../items.ts';
import type { LocationId } from '../overworld.ts';
import type { BattleId } from './battles.ts';

export type GameEventIds = {
  item: ItemId;
  battle: BattleId;
  flag: FlagId;
  location: LocationId;
  companion: CompanionId;
};
