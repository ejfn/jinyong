import type { GameState, MenuTab, StarterStats } from '../types.ts';
import { ZUOYOU_HUBO_MAX_APTITUDE } from '../core/constants.ts';
import { generatePortraitSvg } from '../render/sprites.ts';
import { byId } from './dom.ts';
import { t } from '../i18n/index.ts';
import type { InventoryFilter, MenuCallbacks, MenuTabHost } from './menus/context.ts';
import { renderBooksTab } from './menus/books.ts';
import { renderInventoryTab } from './menus/inventory.ts';
import { currentMapLocation, renderMapTab } from './menus/map.ts';
import { renderMartialTab } from './menus/martial.ts';
import { renderPartyTab } from './menus/party.ts';
import { renderSaveTab } from './menus/save.ts';

export type { MenuCallbacks } from './menus/context.ts';

export function renderCharacterCreateStats(stats: StarterStats): void {
  const grid = byId('create-stats-grid');
  const note = byId('create-aptitude-note');
  const portraitEl = byId('create-portrait');

  portraitEl.innerHTML = generatePortraitSvg(
    {
      robe: '#2f5d87',
      accent: '#e6b85c',
      hair: '#1d1714',
      style: 'youth',
      gender: 'm',
    },
    'char.xiao_xiami.name'
  );

  const entries: [string, number, boolean?][] = [
    [t('ui.vitality'), stats.maxHp],
    [t('ui.mp'), stats.maxMp],
    [t('ui.atk'), stats.atk],
    [t('ui.def'), stats.def],
    [t('ui.qinggong'), stats.spd],
    [t('ui.aptitude'), stats.aptitude, true],
    [t('cat.fist.label'), stats.fist],
    [t('cat.sword.label'), stats.sword],
    [t('cat.blade.label'), stats.blade],
    [t('cat.special.label'), stats.special],
    [t('ui.medicine'), stats.medical],
    [t('ui.morality'), 50],
  ];

  grid.innerHTML = entries
    .map(
      ([k, v, hl]) =>
        `<div class="stat-chip ${hl ? 'highlight' : ''}"><span class="k">${k}</span><span class="v">${v}</span></div>`
    )
    .join('');

  if (stats.aptitude < ZUOYOU_HUBO_MAX_APTITUDE) {
    note.textContent = t('ui.aptitude_n_45_pure_and_guileless_visit_zhou', { n: stats.aptitude });
  } else if (stats.aptitude >= 75) {
    note.textContent = t('ui.aptitude_n_high_exceptional_insight_you_mast', { n: stats.aptitude });
  } else {
    note.textContent = t('ui.aptitude_n_balanced_well_rounded_foundation', { n: stats.aptitude });
  }
}

export class MenuUI implements MenuTabHost {
  cb: MenuCallbacks;
  screen: HTMLElement;
  body: HTMLElement;
  tabsEl: HTMLElement;
  activeTab: MenuTab;
  selectedMemberId: string;
  selectedMapLocId: string | null;
  mapRegionFilter: string;
  inventoryFilter: InventoryFilter;
  worldMapCache: HTMLCanvasElement | null;

  constructor(callbacks: MenuCallbacks) {
    this.cb = callbacks;
    this.screen = byId('menu-screen');
    this.body = byId('menu-body');
    this.tabsEl = byId('menu-tabs');
    this.activeTab = 'party';
    this.selectedMemberId = 'xiao_xiami';
    this.selectedMapLocId = null;
    this.mapRegionFilter = '';
    this.inventoryFilter = 'consumable';
    this.worldMapCache = null;

    this.tabsEl.querySelectorAll<HTMLButtonElement>('.menu-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab as MenuTab | undefined;
        if (!tab) return;
        this.activeTab = tab;
        if (tab === 'map') this.focusMapOnCurrentRegion();
        this.body.scrollTop = 0;
        this.render();
      });
    });

    byId('btn-close-menu').addEventListener('click', () => this.close());
  }

  isOpen(): boolean {
    return !this.screen.classList.contains('hidden');
  }

  open(tab: MenuTab = 'party', memberId: string | null = null): void {
    this.activeTab = tab;
    this.selectedMapLocId = null;
    const state = this.cb.getState();
    if (memberId && state?.party.some((m) => m.id === memberId)) {
      this.selectedMemberId = memberId;
    } else if (state?.party[0] && !state.party.some((m) => m.id === this.selectedMemberId)) {
      this.selectedMemberId = state.party[0].id;
    }
    if (tab === 'map') this.focusMapOnCurrentRegion();
    this.screen.classList.remove('hidden');
    this.body.scrollTop = 0;
    this.render();
  }

  private focusMapOnCurrentRegion(): void {
    const state = this.cb.getState();
    if (!state) return;
    const loc = currentMapLocation(state);
    this.selectedMapLocId = loc.id;
    this.mapRegionFilter = loc.region;
  }

  close(): void {
    this.screen.classList.add('hidden');
    this.cb.onRefresh?.();
  }

  invalidateWorldMapCache(): void {
    if (this.worldMapCache) {
      this.worldMapCache.width = 0;
      this.worldMapCache.height = 0;
      this.worldMapCache = null;
    }
    if (!this.screen.classList.contains('hidden') && this.activeTab === 'map') {
      this.render();
    }
  }

  render(): void {
    const state = this.cb.getState();
    if (!state) return;

    this.tabsEl.querySelectorAll<HTMLButtonElement>('.menu-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === this.activeTab);
    });

    switch (this.activeTab) {
      case 'party':
        renderPartyTab(this, state);
        break;
      case 'inventory':
        renderInventoryTab(this, state);
        break;
      case 'martial':
        renderMartialTab(this, state);
        break;
      case 'books':
        renderBooksTab(this, state);
        break;
      case 'map':
        renderMapTab(this, state);
        break;
      case 'save':
        renderSaveTab(this, state);
        break;
    }
  }
}
