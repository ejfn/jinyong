import type { CharacterInstance, GameState, SfxName } from '../../types.ts';

export type InventoryFilter = 'all' | 'consumable' | 'gear' | 'throwing' | 'key';

export type MenuCallbacks = {
  getState: () => GameState | null;
  setState: (loaded: GameState) => void;
  pathfindTo: (locId: string) => void;
  fastTravelTo: (locId: string) => void;
  showToast: (text: string, variant?: string) => void;
  onRefresh?: () => void;
  playSfx?: (name: SfxName) => void;
};

export type MenuTabHost = {
  body: HTMLElement;
  cb: MenuCallbacks;
  selectedMemberId: string;
  inventoryFilter: InventoryFilter;
  selectedMapLocId: string | null;
  mapRegionFilter: string;
  worldMapCache: HTMLCanvasElement | null;
  render(): void;
  close(): void;
};

export function selectedMember(host: MenuTabHost, state: GameState): CharacterInstance {
  return state.party.find((m) => m.id === host.selectedMemberId) || state.party[0];
}
