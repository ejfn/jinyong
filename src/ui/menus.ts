import type {
  CharacterInstance,
  GameState,
  ItemDef,
  MenuTab,
  SfxName,
  SkillDef,
  StarterStats,
} from '../types.ts';
import { ITEMS } from '../data/items.ts';
import { SKILLS, getSkillPowerAtLevel, getSkillHealAtLevel } from '../data/skills.ts';
import { LOCATIONS, OVERWORLD_GRID } from '../data/overworld.ts';
import { OVERWORLD_SIZE, TILES, SKILL_CATEGORIES, ALIGNMENTS, ZUOYOU_HUBO_MAX_APTITUDE } from '../core/constants.ts';
import { generatePortraitSvg } from '../render/sprites.ts';
import { MINIMAP_COLORS } from '../render/renderer.ts';
import {
  getEffectiveStats,
  equipManual,
  equipGear,
  useConsumableOutsideBattle,
  dismissCompanion,
  expForNextLevel,
} from '../systems/progression.ts';
import { getBookJournalEntries } from '../systems/quest.ts';
import {
  getSaveSlotSummaries,
  saveGameToSlot,
  loadGameFromSlot,
  serializeState,
  deserializeState,
} from '../core/state.ts';
import { byId } from './dom.ts';

const ITEMS_RECORD: Record<string, ItemDef> = ITEMS;
const SKILLS_RECORD: Record<string, SkillDef> = SKILLS;

type InventoryFilter = 'all' | 'consumable' | 'gear' | 'throwing' | 'key';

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
    '小虾米'
  );

  const entries: [string, number, boolean?][] = [
    ['生命', stats.maxHp],
    ['内力', stats.maxMp],
    ['攻击', stats.atk],
    ['防御', stats.def],
    ['轻功', stats.spd],
    ['资质', stats.aptitude, true],
    ['拳掌', stats.fist],
    ['御剑', stats.sword],
    ['耍刀', stats.blade],
    ['奇门', stats.special],
    ['医术', stats.medical],
    ['道德', 50],
  ];

  grid.innerHTML = entries
    .map(
      ([k, v, hl]) =>
        `<div class="stat-chip ${hl ? 'highlight' : ''}"><span class="k">${k}</span><span class="v">${v}</span></div>`
    )
    .join('');

  if (stats.aptitude < ZUOYOU_HUBO_MAX_APTITUDE) {
    note.textContent = `当前资质 ${stats.aptitude}（＜45）：天赋憨厚纯真！前往桃花岛找周伯通可习得绝世奇功「左右互搏」，战斗时每次出招自动连击两次！`;
  } else if (stats.aptitude >= 75) {
    note.textContent = `当前资质 ${stats.aptitude}（极高）：悟性超群！修炼《独孤九剑》《太玄经》等高深秘籍升级飞快。`;
  } else {
    note.textContent = `当前资质 ${stats.aptitude}（中等）：根骨均衡，适合修习各类名门正宗绝学与野球拳。`;
  }
}

export type MenuCallbacks = {
  getState: () => GameState | null;
  setState: (loaded: GameState) => void;
  fastTravel: (locId: string) => void;
  showToast: (text: string, variant?: string) => void;
  onRefresh?: () => void;
  playSfx?: (name: SfxName) => void;
};

export class MenuUI {
  cb: MenuCallbacks;
  screen: HTMLElement;
  body: HTMLElement;
  tabsEl: HTMLElement;
  activeTab: MenuTab;
  selectedMemberId: string;
  selectedMapLocId: string | null;
  mapRegionFilter: string;
  inventoryFilter: InventoryFilter;

  constructor(callbacks: MenuCallbacks) {
    this.cb = callbacks;
    this.screen = byId('menu-screen');
    this.body = byId('menu-body');
    this.tabsEl = byId('menu-tabs');
    this.activeTab = 'party';
    this.selectedMemberId = 'xiao_xiami';
    this.selectedMapLocId = null;
    this.mapRegionFilter = '全部';
    this.inventoryFilter = 'all';

    this.tabsEl.querySelectorAll<HTMLButtonElement>('.menu-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab as MenuTab | undefined;
        if (!tab) return;
        this.activeTab = tab;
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
    const state = this.cb.getState();
    if (memberId && state?.party.some((m) => m.id === memberId)) {
      this.selectedMemberId = memberId;
    } else if (state?.party[0] && !state.party.some((m) => m.id === this.selectedMemberId)) {
      this.selectedMemberId = state.party[0].id;
    }
    this.screen.classList.remove('hidden');
    this.body.scrollTop = 0;
    this.render();
  }

  close(): void {
    this.screen.classList.add('hidden');
    this.cb.onRefresh?.();
  }

  getSelectedMember(state: GameState): CharacterInstance {
    return state.party.find((m) => m.id === this.selectedMemberId) || state.party[0];
  }

  render(): void {
    const state = this.cb.getState();
    if (!state) return;

    this.tabsEl.querySelectorAll<HTMLButtonElement>('.menu-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === this.activeTab);
    });

    switch (this.activeTab) {
      case 'party':
        this.renderPartyTab(state);
        break;
      case 'inventory':
        this.renderInventoryTab(state);
        break;
      case 'martial':
        this.renderMartialTab(state);
        break;
      case 'books':
        this.renderBooksTab(state);
        break;
      case 'map':
        this.renderMapTab(state);
        break;
      case 'save':
        this.renderSaveTab(state);
        break;
    }
  }

  renderPartyTab(state: GameState): void {
    const member = this.getSelectedMember(state);
    const eff = getEffectiveStats(member, state.party);
    const listHtml = state.party
      .map(
        (m) => `<button type="button" class="list-item-btn ${m.id === member.id ? 'selected' : ''}" data-member="${m.id}">
          <div class="portrait-frame sm">${generatePortraitSvg(m.portrait, m.name)}</div>
          <div>
            <div style="font-weight:700;color:var(--gold-bright)">${m.name}</div>
            <div style="font-size:12px;color:var(--muted-text)">Lv.${m.level} · HP ${m.hp}/${m.maxHp}</div>
          </div>
        </button>`
      )
      .join('');

    const auraLine =
      member.passiveAura === 'wuxue_encyclopedia'
        ? `<div class="aptitude-note">被动光环【武学活字典】：上阵时我方全体攻击 +15%、防御 +15%！</div>`
        : eff.wuxueAura
          ? `<div class="aptitude-note">已受王语嫣【武学活字典】光环加持（攻防 +15%）。</div>`
          : '';

    const weaponName = member.equippedWeapon ? ITEMS_RECORD[member.equippedWeapon]?.name : '无';
    const armorName = member.equippedArmor ? ITEMS_RECORD[member.equippedArmor]?.name : '无';
    const manualName = member.equippedManual ? ITEMS_RECORD[member.equippedManual]?.name : '未修炼';

    this.body.innerHTML = `
      <div class="menu-split">
        <div class="list-col">${listHtml}</div>
        <div>
          <div class="panel-card">
            <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-bottom:12px">
              <div class="portrait-frame md">${generatePortraitSvg(member.portrait, member.name)}</div>
              <div style="flex:1;min-width:160px">
                <div style="font-size:20px;font-weight:700;color:var(--gold-bright)">${member.name} <span class="item-tag">${member.title || '侠客'}</span></div>
                <div style="font-size:13px;color:var(--muted-text);margin-top:4px">
                  等级 Lv.${member.level}（经验 ${member.exp}/${expForNextLevel(member.level)}） · 内力属性：${ALIGNMENTS[member.alignment]?.label || '调和'}
                </div>
                <div style="font-size:12px;color:var(--paper-soft);margin-top:4px">
                  兵器：${weaponName} ｜ 护甲：${armorName} ｜ 修炼中：${manualName}
                </div>
              </div>
              ${!member.isHero ? `<button type="button" class="wuxia-btn sm danger" id="btn-dismiss-member">请离队伍</button>` : ''}
            </div>
            <div class="stat-grid">
              <div class="stat-chip"><span class="k">气血</span><span class="v">${member.hp}/${member.maxHp}</span></div>
              <div class="stat-chip"><span class="k">内力</span><span class="v">${member.mp}/${member.maxMp}</span></div>
              <div class="stat-chip"><span class="k">体力</span><span class="v">${member.stamina}/${member.maxStamina}</span></div>
              <div class="stat-chip highlight"><span class="k">攻击</span><span class="v">${eff.atk}</span></div>
              <div class="stat-chip highlight"><span class="k">防御</span><span class="v">${eff.def}</span></div>
              <div class="stat-chip highlight"><span class="k">轻功</span><span class="v">${eff.spd}</span></div>
              <div class="stat-chip"><span class="k">资质</span><span class="v">${member.aptitude}</span></div>
              <div class="stat-chip"><span class="k">拳掌</span><span class="v">${member.fist}</span></div>
              <div class="stat-chip"><span class="k">御剑</span><span class="v">${member.sword}</span></div>
              <div class="stat-chip"><span class="k">耍刀</span><span class="v">${member.blade}</span></div>
              <div class="stat-chip"><span class="k">奇门</span><span class="v">${member.special}</span></div>
              <div class="stat-chip"><span class="k">医术 / 用毒</span><span class="v">${member.medical}/${member.poison}</span></div>
            </div>
            ${auraLine}
          </div>
        </div>
      </div>
    `;

    this.body.querySelectorAll<HTMLElement>('[data-member]').forEach((el) => {
      el.addEventListener('click', () => {
        if (el.dataset.member) this.selectedMemberId = el.dataset.member;
        this.renderPartyTab(state);
      });
    });

    const dismissBtn = this.body.querySelector<HTMLButtonElement>('#btn-dismiss-member');
    if (dismissBtn) {
      dismissBtn.addEventListener('click', () => {
        const res = dismissCompanion(state, member.id);
        if (res.ok) {
          this.cb.showToast(`${member.name}已暂离队伍。`);
          this.selectedMemberId = state.party[0].id;
          this.renderPartyTab(state);
        }
      });
    }
  }

  renderInventoryTab(state: GameState): void {
    const member = this.getSelectedMember(state);
    const typeLabels: Record<ItemDef['type'], string> = {
      consumable: '丹药',
      throwing: '暗器',
      weapon: '兵器',
      armor: '防具',
      manual: '秘籍',
      key: '信物',
      book: '天书',
    };
    const memberSelect = state.party
      .map((m) => `<option value="${m.id}" ${m.id === member.id ? 'selected' : ''}>${m.name} (HP ${m.hp}/${m.maxHp})</option>`)
      .join('');

    // Exclude manuals (managed in 武功修炼) and Heavenly Books (managed in 天书图鉴)
    const backpackEntries = state.inventory.filter((entry) => {
      const def = ITEMS_RECORD[entry.id];
      return def && def.type !== 'manual' && def.type !== 'book';
    });

    const filterTabs: { id: InventoryFilter; label: string; match: (t: ItemDef['type']) => boolean }[] = [
      { id: 'all', label: '全部', match: () => true },
      { id: 'consumable', label: '丹药', match: (t) => t === 'consumable' },
      { id: 'gear', label: '装备', match: (t) => t === 'weapon' || t === 'armor' },
      { id: 'throwing', label: '暗器', match: (t) => t === 'throwing' },
      { id: 'key', label: '信物', match: (t) => t === 'key' },
    ];

    const activeFilter = filterTabs.find((f) => f.id === this.inventoryFilter) || filterTabs[0];

    const filterBarHtml = filterTabs
      .map((tab) => {
        const count = backpackEntries.filter((entry) => {
          const def = ITEMS_RECORD[entry.id];
          return def && tab.match(def.type);
        }).length;
        return `<button type="button" class="inv-filter-btn ${tab.id === activeFilter.id ? 'active' : ''}" data-inv-filter="${tab.id}">${tab.label} <span>(${count})</span></button>`;
      })
      .join('');

    const visibleEntries = backpackEntries.filter((entry) => {
      const def = ITEMS_RECORD[entry.id];
      return def && activeFilter.match(def.type);
    });

    const cards = visibleEntries
      .map((entry) => {
        const def = ITEMS_RECORD[entry.id];
        if (!def) return '';
        let actionBtn = '';
        if (def.type === 'consumable') {
          actionBtn = `<button type="button" class="wuxia-btn sm primary" data-use="${def.id}">服用</button>`;
        } else if (def.type === 'weapon' || def.type === 'armor') {
          actionBtn = `<button type="button" class="wuxia-btn sm" data-equip="${def.id}">装备</button>`;
        }
        return `<div class="item-card">
          <div class="item-card-top">
            <span class="item-name">${def.name}</span>
            <span class="item-tag">${typeLabels[def.type] || '杂物'} ×${entry.qty}</span>
          </div>
          <div class="item-desc">${def.description}</div>
          ${actionBtn ? `<div style="margin-top:4px">${actionBtn}</div>` : ''}
        </div>`;
      })
      .join('');

    const emptyText = backpackEntries.length === 0 ? '行囊空空如也。' : '此分类暂无物品。';

    this.body.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px">
        <div style="font-size:14px;color:var(--gold-bright)">当前对象：
          <select id="inv-member-select" class="wuxia-input" style="width:auto;display:inline-block;padding:4px 10px;font-size:14px">${memberSelect}</select>
        </div>
        <div style="font-size:13px;color:var(--muted-text)">银两：${state.silver} 两</div>
      </div>
      <div class="inv-filter-bar">${filterBarHtml}</div>
      <div class="item-grid">${cards || `<div class="hint-text">${emptyText}</div>`}</div>
    `;

    const selectEl = this.body.querySelector<HTMLSelectElement>('#inv-member-select');
    selectEl?.addEventListener('change', (e) => {
      this.selectedMemberId = (e.target as HTMLSelectElement).value;
      this.renderInventoryTab(state);
    });

    this.body.querySelectorAll<HTMLButtonElement>('[data-inv-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.invFilter as InventoryFilter | undefined;
        if (!next) return;
        this.inventoryFilter = next;
        this.renderInventoryTab(state);
      });
    });

    this.body.querySelectorAll<HTMLButtonElement>('[data-use]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = useConsumableOutsideBattle(state, this.getSelectedMember(state), btn.dataset.use || '');
        this.cb.showToast(res.ok ? res.message || '' : res.reason);
        this.cb.onRefresh?.();
        this.renderInventoryTab(state);
      });
    });

    this.body.querySelectorAll<HTMLButtonElement>('[data-equip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = equipGear(state, this.getSelectedMember(state), btn.dataset.equip || '');
        this.cb.showToast(res.ok ? res.message || '' : res.reason);
        this.cb.onRefresh?.();
        this.renderInventoryTab(state);
      });
    });
  }

  renderMartialTab(state: GameState): void {
    const member = this.getSelectedMember(state);
    const listHtml = state.party
      .map(
        (m) => `<button type="button" class="list-item-btn ${m.id === member.id ? 'selected' : ''}" data-member="${m.id}">
          <div class="portrait-frame sm">${generatePortraitSvg(m.portrait, m.name)}</div>
          <div>
            <div style="font-weight:700;color:var(--gold-bright)">${m.name}</div>
            <div style="font-size:12px;color:var(--muted-text)">资质 ${m.aptitude}</div>
          </div>
        </button>`
      )
      .join('');

    const learnedHtml = (member.skills || [])
      .map((entry) => {
        const sk = SKILLS_RECORD[entry.id];
        if (!sk) return '';
        const pwr =
          sk.category === 'medical'
            ? `治疗 ${getSkillHealAtLevel(sk, entry.level)}`
            : sk.passive
              ? '被动双连击'
              : `威力 ${getSkillPowerAtLevel(sk, entry.level)}`;
        return `<div class="item-card">
          <div class="item-card-top">
            <span class="item-name">${sk.name}</span>
            <span class="item-tag">Lv.${entry.level}/10 · ${SKILL_CATEGORIES[sk.category]?.label || ''}</span>
          </div>
          <div class="item-desc">${pwr} ｜ 内力 ${sk.mpCost} ｜ ${ALIGNMENTS[sk.alignment]?.label || '调和'}</div>
          <div class="item-desc">${sk.description}</div>
        </div>`;
      })
      .join('');

    const manuals = state.inventory.filter((i) => ITEMS_RECORD[i.id]?.type === 'manual');
    const manualsHtml = manuals
      .map((entry) => {
        const m = ITEMS_RECORD[entry.id];
        if (!m || m.type !== 'manual') return '';
        const isCurrent = member.equippedManual === m.id;
        return `<div class="item-card">
          <div class="item-card-top">
            <span class="item-name">${m.name}</span>
            <span class="item-tag">${isCurrent ? '修炼中' : '可装备'}</span>
          </div>
          <div class="item-desc">${m.description}</div>
          <button type="button" class="wuxia-btn sm ${isCurrent ? 'ghost' : 'primary'}" data-train="${m.id}">
            ${isCurrent ? '正在修炼' : '设为修炼秘籍'}
          </button>
        </div>`;
      })
      .join('');

    this.body.innerHTML = `
      <div class="menu-split">
        <div class="list-col">${listHtml}</div>
        <div>
          <div class="panel-card">
            <div class="panel-title">${member.name} · 已掌握武学</div>
            <div class="item-grid">${learnedHtml}</div>
          </div>
          <div class="panel-card">
            <div class="panel-title">行囊武学秘籍（战斗胜利自动涨经验升级）</div>
            <div class="item-grid">${manualsHtml || '<div class="hint-text">暂无秘籍，可在宝箱、门派或任务中获取。</div>'}</div>
          </div>
        </div>
      </div>
    `;

    this.body.querySelectorAll<HTMLElement>('[data-member]').forEach((el) => {
      el.addEventListener('click', () => {
        if (el.dataset.member) this.selectedMemberId = el.dataset.member;
        this.renderMartialTab(state);
      });
    });

    this.body.querySelectorAll<HTMLButtonElement>('[data-train]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = equipManual(member, btn.dataset.train || null);
        this.cb.showToast(res.ok ? res.message || '' : res.reason);
        this.renderMartialTab(state);
      });
    });
  }

  renderBooksTab(state: GameState): void {
    const entries = getBookJournalEntries(state);
    const count = entries.filter((e) => e.collected).length;
    const cards = entries
      .map(
        (b) => `<div class="book-card ${b.collected ? 'collected' : ''}">
          <div style="margin-bottom:5px">
            <span class="book-char">${b.char}</span>
            <strong style="color:${b.collected ? 'var(--gold-bright)' : 'var(--muted-text)'}">${b.name}</strong>
          </div>
          <div class="item-desc">${b.collected ? '✓ 已入手，铭刻于圣堂之卷' : b.hint}</div>
        </div>`
      )
      .join('');

    this.body.innerHTML = `
      <div class="book-poem-banner">飞雪连天射白鹿 · 笑书神侠倚碧鸳（${count} / 14）</div>
      <div class="book-grid">${cards}</div>
      ${count >= 14 ? '<div class="aptitude-note" style="margin-top:14px;text-align:center">十四部天书已全部集齐！请前往【华山圣堂】开启华山论剑归乡终章！</div>' : ''}
    `;
  }

  renderMapTab(state: GameState): void {
    const collected = new Set(state.collectedBooks || []);
    const regions = ['全部', ...Array.from(new Set(LOCATIONS.map((l) => l.region)))];
    const selectedLoc =
      LOCATIONS.find((l) => l.id === this.selectedMapLocId) ||
      LOCATIONS.find((l) => l.bookId && !collected.has(l.bookId)) ||
      LOCATIONS[0];
    this.selectedMapLocId = selectedLoc.id;

    const filtered =
      this.mapRegionFilter === '全部'
        ? LOCATIONS
        : LOCATIONS.filter((loc) => loc.region === this.mapRegionFilter);

    const selDiscovered = state.discoveredLocations.includes(selectedLoc.id);
    const selLockedBoat = Boolean(selectedLoc.requiresBoat && !state.hasBoat);
    const selBookMark = selectedLoc.bookId
      ? collected.has(selectedLoc.bookId)
        ? ' · 天书已得 ✓'
        : ' · 藏有天书 ✦'
      : '';

    const regionTabsHtml = regions
      .map(
        (r) =>
          `<button type="button" class="map-filter-pill ${this.mapRegionFilter === r ? 'active' : ''}" data-region="${r}">${r}</button>`
      )
      .join('');

    const cards = filtered
      .map((loc) => {
        const discovered = state.discoveredLocations.includes(loc.id);
        const bookMark = loc.bookId ? (collected.has(loc.bookId) ? ' · 天书✓' : ' · ✦有天书') : '';
        const lockedBoat = Boolean(loc.requiresBoat && !state.hasBoat);
        const isSel = loc.id === selectedLoc.id;
        return `<div class="map-loc-card ${discovered ? 'discovered' : ''} ${isSel ? 'selected' : ''}" data-select-loc="${loc.id}">
        <div class="item-card-top">
          <strong style="color:var(--gold-bright);font-size:14px">${loc.name}</strong>
          <span class="item-tag">${loc.region}</span>
        </div>
        <div class="item-desc">坐标 (${loc.x}, ${loc.y})${bookMark}</div>
        <button type="button" class="wuxia-btn sm ${discovered && !lockedBoat ? 'primary' : 'ghost'}" data-travel="${loc.id}" ${lockedBoat ? 'disabled' : ''}>
          ${lockedBoat ? '需船契渡海' : discovered ? '驿马速达' : '标记出发'}
        </button>
      </div>`;
      })
      .join('');

    this.body.innerHTML = `
      <div class="world-map-hero">
        <div class="world-map-canvas-wrap">
          <canvas id="world-map-canvas" width="440" height="440"></canvas>
          <div class="world-map-legend">
            <span><i class="legend-dot player"></i>当前位置</span>
            <span><i class="legend-dot book"></i>未得天书</span>
            <span><i class="legend-dot discovered"></i>已探访</span>
            <span><i class="legend-dot unknown"></i>未探访</span>
          </div>
        </div>
        <div class="world-map-sidebar">
          <div class="panel-card" style="margin-bottom:10px">
            <div class="panel-title">江湖舆图 · 选中地标</div>
            <div style="font-size:18px;font-weight:700;color:var(--gold-bright);margin-bottom:4px">${selectedLoc.name}</div>
            <div class="item-desc" style="margin-bottom:8px">
              区域：${selectedLoc.region} ｜ 坐标 (${selectedLoc.x}, ${selectedLoc.y})${selBookMark}
            </div>
            <div class="item-desc" style="margin-bottom:12px">
              ${selLockedBoat ? '此地位于东海海外，需先前往「南贤居」领取船契方可渡海。' : selDiscovered ? '已记录驿站路线，可点击下方按钮立刻驿马速达。' : '尚未亲临此地，点击按钮即可直接启程前往。'}
            </div>
            <button type="button" class="wuxia-btn sm primary" data-travel="${selectedLoc.id}" ${selLockedBoat ? 'disabled' : ''}>
              ${selLockedBoat ? '需船契渡海' : selDiscovered ? '驿马速达' : '启程前往'}
            </button>
          </div>
          <div class="hint-text" style="text-align:left">点击左侧舆图上的任意地标点，或从下方列表筛选快速前往。</div>
        </div>
      </div>
      <div class="map-filter-bar">${regionTabsHtml}</div>
      <div class="world-map-grid">${cards}</div>
    `;

    const mapCanvas = this.body.querySelector<HTMLCanvasElement>('#world-map-canvas');
    if (mapCanvas) {
      this.drawWorldMapCanvas(mapCanvas, state, selectedLoc.id);
      mapCanvas.addEventListener('click', (e) => {
        const rect = mapCanvas.getBoundingClientRect();
        const gx = ((e.clientX - rect.left) / rect.width) * OVERWORLD_SIZE;
        const gy = ((e.clientY - rect.top) / rect.height) * OVERWORLD_SIZE;
        let bestId: string | null = null;
        let bestDist = 4.5;
        for (const loc of LOCATIONS) {
          const d = Math.hypot(loc.x - gx, loc.y - gy);
          if (d < bestDist) {
            bestDist = d;
            bestId = loc.id;
          }
        }
        if (bestId) {
          this.selectedMapLocId = bestId;
          this.renderMapTab(state);
        }
      });
    }

    this.body.querySelectorAll<HTMLButtonElement>('[data-region]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.mapRegionFilter = btn.dataset.region || '全部';
        this.renderMapTab(state);
      });
    });

    this.body.querySelectorAll<HTMLElement>('[data-select-loc]').forEach((card) => {
      card.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        const id = card.dataset.selectLoc;
        if (id && id !== this.selectedMapLocId) {
          this.selectedMapLocId = id;
          this.renderMapTab(state);
        }
      });
    });

    this.body.querySelectorAll<HTMLButtonElement>('[data-travel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const locId = btn.dataset.travel;
        if (!locId) return;
        this.close();
        this.cb.fastTravel(locId);
      });
    });
  }

  private drawWorldMapCanvas(canvas: HTMLCanvasElement, state: GameState, selectedLocId: string): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const cw = canvas.width;
    const scale = cw / OVERWORLD_SIZE;
    ctx.clearRect(0, 0, cw, cw);

    const isWater = (t: number | undefined): boolean => t === TILES.WATER || t === TILES.DEEP_WATER;

    // Terrain + coastline
    for (let y = 0; y < OVERWORLD_SIZE; y++) {
      for (let x = 0; x < OVERWORLD_SIZE; x++) {
        const t = OVERWORLD_GRID[y][x];
        ctx.fillStyle = MINIMAP_COLORS[t] || '#557840';
        ctx.fillRect(x * scale, y * scale, Math.ceil(scale), Math.ceil(scale));
        if (!isWater(t)) {
          if (
            isWater(OVERWORLD_GRID[y - 1]?.[x]) ||
            isWater(OVERWORLD_GRID[y + 1]?.[x]) ||
            isWater(OVERWORLD_GRID[y]?.[x - 1]) ||
            isWater(OVERWORLD_GRID[y]?.[x + 1])
          ) {
            ctx.fillStyle = 'rgba(20, 14, 10, 0.42)';
            ctx.fillRect(x * scale, y * scale, Math.ceil(scale), Math.ceil(scale));
          }
        }
      }
    }

    // Antique scroll vignette & subtle grid
    ctx.strokeStyle = 'rgba(244, 210, 122, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const pos = (cw / 4) * i;
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, cw);
      ctx.moveTo(0, pos);
      ctx.lineTo(cw, pos);
      ctx.stroke();
    }

    const vig = ctx.createRadialGradient(cw / 2, cw / 2, cw * 0.28, cw / 2, cw / 2, cw * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(16, 10, 6, 0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, cw, cw);

    // Region calligraphy watermarks
    ctx.font = '16px "WuxiaBrush", "WuxiaKaiti", serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 244, 214, 0.34)';
    const regionLabels: [string, number, number][] = [
      ['北国雪原', 40, 11],
      ['西域大漠', 12, 34],
      ['中原腹地', 41, 41],
      ['西南群山', 18, 63],
      ['东海诸岛', 70, 50],
    ];
    for (const [label, rx, ry] of regionLabels) {
      ctx.fillText(label, rx * scale, ry * scale);
    }

    // Location pins
    const collected = new Set(state.collectedBooks || []);
    const discovered = new Set(state.discoveredLocations || []);

    for (const loc of LOCATIONS) {
      const lx = loc.x * scale;
      const ly = loc.y * scale;
      const hasBook = Boolean(loc.bookId && !collected.has(loc.bookId));
      const isDisc = discovered.has(loc.id);
      const isSel = loc.id === selectedLocId;

      if (isSel) {
        ctx.strokeStyle = '#fff5d6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(lx, ly, 8.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (hasBook) {
        ctx.fillStyle = 'rgba(255, 224, 102, 0.32)';
        ctx.beginPath();
        ctx.arc(lx, ly, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = hasBook ? '#ffe066' : isDisc ? '#6ee0a8' : '#d7cbb4';
      ctx.beginPath();
      ctx.arc(lx, ly, isSel ? 4.4 : 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1b120c';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      if (isSel || hasBook) {
        ctx.font = `${isSel ? 'bold 11px' : '10px'} "WuxiaKaiti", serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(14, 9, 6, 0.9)';
        ctx.strokeText(loc.name, lx, ly - 8);
        ctx.fillStyle = isSel ? '#fff3cc' : '#ffe599';
        ctx.fillText(loc.name, lx, ly - 8);
      }
    }

    // Player current position beacon
    const px = state.overworldPos.x * scale;
    const py = state.overworldPos.y * scale;
    ctx.strokeStyle = 'rgba(255, 92, 74, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(px, py, 7.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }

  renderSaveTab(state: GameState): void {
    const slots = getSaveSlotSummaries();
    const html = slots
      .map((s) => {
        const info = s.empty
          ? '<span class="item-desc">空存档位</span>'
          : `<span class="item-desc">${s.playerName} · Lv.${s.level} · 天书 ${s.books}/14 · 银两 ${s.silver} · ${new Date(s.updatedAt).toLocaleString()}</span>`;
        return `<div class="save-slot-card">
          <div>
            <div style="font-weight:700;color:var(--gold-bright)">${s.label}</div>
            ${info}
          </div>
          <div style="display:flex;gap:6px">
            <button type="button" class="wuxia-btn sm primary" data-save="${s.slot}">保存</button>
            <button type="button" class="wuxia-btn sm" data-load="${s.slot}" ${s.empty ? 'disabled' : ''}>读取</button>
          </div>
        </div>`;
      })
      .join('');

    this.body.innerHTML = `
      ${html}
      <div class="panel-card">
        <div class="panel-title">导出 / 导入 JSON 存档</div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px">
          <button type="button" class="wuxia-btn sm" id="btn-export-json">复制存档代码</button>
          <button type="button" class="wuxia-btn sm" id="btn-import-json">从下方代码导入</button>
        </div>
        <textarea id="save-json-area" class="wuxia-input" style="height:80px;text-align:left;font-size:12px;font-family:monospace" placeholder="导出时会显示存档 JSON，或在此粘贴存档代码点击导入"></textarea>
      </div>
    `;

    this.body.querySelectorAll<HTMLButtonElement>('[data-save]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = Number(btn.dataset.save);
        saveGameToSlot(slot, state);
        this.cb.showToast(`已保存至存档位 ${slot === 0 ? '自动存档' : slot}。`);
        this.renderSaveTab(state);
      });
    });

    this.body.querySelectorAll<HTMLButtonElement>('[data-load]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = Number(btn.dataset.load);
        const loaded = loadGameFromSlot(slot);
        if (loaded) {
          this.cb.setState(loaded);
          this.close();
          this.cb.showToast(`已读取存档：${loaded.playerName}`);
        }
      });
    });

    this.body.querySelector<HTMLButtonElement>('#btn-export-json')?.addEventListener('click', () => {
      const area = this.body.querySelector<HTMLTextAreaElement>('#save-json-area');
      if (!area) return;
      const json = serializeState(state);
      area.value = json;
      area.select();
      try {
        navigator.clipboard?.writeText(json);
        this.cb.showToast('存档代码已复制到剪贴板！');
      } catch {
        this.cb.showToast('存档代码已生成，请手动复制。');
      }
    });

    this.body.querySelector<HTMLButtonElement>('#btn-import-json')?.addEventListener('click', () => {
      const area = this.body.querySelector<HTMLTextAreaElement>('#save-json-area');
      const raw = area?.value.trim() || '';
      if (!raw) return;
      try {
        const loaded = deserializeState(raw);
        this.cb.setState(loaded);
        this.close();
        this.cb.showToast(`已导入存档：${loaded.playerName}`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this.cb.showToast(`导入失败：${msg}`);
      }
    });
  }
}
