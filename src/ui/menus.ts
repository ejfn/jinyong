import type {
  ArmorItem,
  CharacterInstance,
  GameState,
  ItemDef,
  MenuTab,
  SfxName,
  SkillDef,
  StarterStats,
  WeaponItem,
} from '../types.ts';
import { ITEMS } from '../data/items.ts';
import { SKILLS, getSkillPowerAtLevel, getSkillHealAtLevel } from '../data/skills.ts';
import { LOCATIONS, LOCATION_MAP, MAINLAND_HARBORS, OVERWORLD_GRID } from '../data/overworld.ts';
import { OVERWORLD_SIZE, TILES, SKILL_CATEGORIES, ALIGNMENTS, MAX_LEVEL, MAX_SKILL_LEVEL, ZUOYOU_HUBO_MAX_APTITUDE } from '../core/constants.ts';
import { BALANCE, getSkillExpForNextLevel } from '../config/balance.ts';
import { hash2D } from '../core/rng.ts';
import { generatePortraitSvg } from '../render/sprites.ts';
import {
  getEffectiveStats,
  getSkillCultivationStatus,
  canEquipManual,
  equipManual,
  equipGear,
  unequipGear,
  useConsumableOutsideBattle,
  dismissCompanion,
  expForNextLevel,
} from '../systems/progression.ts';
import { BOOK_TIER_LABELS, getBookJournalEntries, getMoralityRoute, getNextBookRumor } from '../systems/quest.ts';
import { getFastTravelInfo, getPathfindInfo } from '../systems/travel.ts';
import {
  getSaveSlotSummaries,
  saveGameToSlot,
  loadGameFromSlot,
  serializeState,
  deserializeState,
} from '../core/state.ts';
import { byId } from './dom.ts';
import { LANGS, getLang, setLang, t, type Lang } from '../i18n/index.ts';

const ITEMS_RECORD: Record<string, ItemDef> = ITEMS;
const SKILLS_RECORD: Record<string, SkillDef> = SKILLS;

// Antique silk-scroll ink-wash palette for the World Map tab
const SCROLL_MAP_COLORS: Record<number, string> = {
  [TILES.GRASS]: '#b6b888',
  [TILES.FLOWER]: '#c2bd8e',
  [TILES.ROAD]: '#b9935e',
  [TILES.FOREST]: '#8c9c70',
  [TILES.BAMBOO]: '#92a47a',
  [TILES.MOUNTAIN]: '#978c7a',
  [TILES.SNOW]: '#e4ded0',
  [TILES.DESERT]: '#d9be8b',
  [TILES.WATER]: '#7f9fa8',
  [TILES.DEEP_WATER]: '#60818e',
  [TILES.BRIDGE]: '#9c7246',
  [TILES.DOCK]: '#9c7448',
  [TILES.LANDMARK]: '#d8b468',
};

const RELAY_ROUTES: [string, string][] = [
  ['xiaoxiami_home', 'nanxian_house'],
  ['xiaoxiami_home', 'heluo_inn'],
  ['nanxian_house', 'wudang_mountain'],
  ['nanxian_house', 'shaolin_temple'],
  ['heluo_inn', 'yuelai_inn'],
  ['heluo_inn', 'yaowang_valley'],
  ['yaowang_valley', 'pili_hall'],
  ['pili_hall', 'fuwei_agency'],
  ['yaowang_valley', 'jueqing_valley'],
  ['wudang_mountain', 'huashan_sect'],
  ['shaolin_temple', 'leigu_mountain'],
  ['yuelai_inn', 'miaorenfeng_home'],
  ['miaorenfeng_home', 'beichou_house'],
  ['beichou_house', 'heimu_cliff'],
  ['miaorenfeng_home', 'heimu_cliff'],
  ['huashan_sect', 'hui_tribe'],
  ['hui_tribe', 'bright_peak'],
  ['bright_peak', 'jueqing_valley'],
];

const SEA_LANES: [[number, number], string][] = [
  [MAINLAND_HARBORS[0], 'shenlong_island'],
  [MAINLAND_HARBORS[0], 'binghuo_island'],
  [MAINLAND_HARBORS[1], 'lingshe_island'],
  [MAINLAND_HARBORS[1], 'taohua_island'],
  [MAINLAND_HARBORS[2], 'yuanyang_island'],
  [MAINLAND_HARBORS[2], 'xiake_island'],
  [[73, 78], 'yanziwu'],
];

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
    '小蝦米'
  );

  const entries: [string, number, boolean?][] = [
    [t('生命'), stats.maxHp],
    [t('內力'), stats.maxMp],
    [t('攻擊'), stats.atk],
    [t('防禦'), stats.def],
    [t('輕功'), stats.spd],
    [t('資質'), stats.aptitude, true],
    [t('拳掌'), stats.fist],
    [t('御劍'), stats.sword],
    [t('耍刀'), stats.blade],
    [t('奇門'), stats.special],
    [t('醫術'), stats.medical],
    [t('道德'), 50],
  ];

  grid.innerHTML = entries
    .map(
      ([k, v, hl]) =>
        `<div class="stat-chip ${hl ? 'highlight' : ''}"><span class="k">${k}</span><span class="v">${v}</span></div>`
    )
    .join('');

  if (stats.aptitude < ZUOYOU_HUBO_MAX_APTITUDE) {
    note.textContent = t(
      '當前資質 {n}（＜45）：天賦憨厚純真！前往桃花島找周伯通可習得絕世奇功「左右互搏」，戰鬥時每次出招自動連擊兩次！',
      { n: stats.aptitude }
    );
  } else if (stats.aptitude >= 75) {
    note.textContent = t(
      '當前資質 {n}（極高）：悟性超群！修煉《獨孤九劍》《太玄經》等高深秘籍升級飛快。',
      { n: stats.aptitude }
    );
  } else {
    note.textContent = t(
      '當前資質 {n}（中等）：根骨均衡，適合修習各類名門正宗絕學與野球拳。',
      { n: stats.aptitude }
    );
  }
}

export type MenuCallbacks = {
  getState: () => GameState | null;
  setState: (loaded: GameState) => void;
  pathfindTo: (locId: string) => void;
  fastTravelTo: (locId: string) => void;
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
  worldMapCache: HTMLCanvasElement | null;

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
    this.worldMapCache = null;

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
    this.selectedMapLocId = null;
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
            <div style="font-weight:700;color:var(--gold-bright)">${t(m.name)}</div>
            <div class="list-item-sub">Lv.${m.level} · HP ${m.hp}/${m.maxHp}</div>
          </div>
        </button>`
      )
      .join('');

    const auraLine =
      member.passiveAura === 'wuxue_encyclopedia'
        ? `<div class="aptitude-note">${t('被動光環【武學活字典】：上陣時我方全體攻擊 +15%、防禦 +15%！')}</div>`
        : eff.wuxueAura
          ? `<div class="aptitude-note">${t('已受王語嫣【武學活字典】光環加持（攻防 +15%）。')}</div>`
          : '';
    const hasYangLongBond =
      (member.id === 'yang_guo' || member.id === 'xiao_longnv') &&
      state.party.some((m) => m.id === 'yang_guo') &&
      state.party.some((m) => m.id === 'xiao_longnv');
    const coupleLine = hasYangLongBond
      ? `<div class="aptitude-note">${t('同隊羈絆【雙劍合璧】：楊過與小龍女並肩作戰時，專屬絕學傷害 +{pct}%！', {
          pct: Math.round((BALANCE.combat.yangLongSynergyMultiplier - 1) * 100),
        })}</div>`
      : '';

    const weaponName = member.equippedWeapon && ITEMS_RECORD[member.equippedWeapon] ? t(ITEMS_RECORD[member.equippedWeapon].name) : t('無');
    const armorName = member.equippedArmor && ITEMS_RECORD[member.equippedArmor] ? t(ITEMS_RECORD[member.equippedArmor].name) : t('無');
    const manualName = member.equippedManual && ITEMS_RECORD[member.equippedManual] ? t(ITEMS_RECORD[member.equippedManual].name) : t('未修煉');
    const expLabel =
      member.level >= MAX_LEVEL
        ? t('已滿級')
        : t('經驗 {exp}/{next}', { exp: member.exp, next: expForNextLevel(member.level) });
    const route = getMoralityRoute(state.morality);
    const routeLabel = route === 'righteous' ? t('正道') : route === 'evil' ? t('邪道') : t('中立');

    this.body.innerHTML = `
      <div class="party-meta-bar">
        <span>${t('道德：<strong>{n}</strong>（{route}）', { n: state.morality, route: routeLabel })}</span>
        <span>${t('銀兩：<strong>{n}</strong> 兩', { n: state.silver })}</span>
        <span>${t('天書：<strong>{n} / 14</strong>', { n: (state.collectedBooks || []).length })}</span>
      </div>
      <div class="menu-split">
        <div class="list-col">${listHtml}</div>
        <div>
          <div class="panel-card">
            <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-bottom:12px">
              <div class="portrait-frame md">${generatePortraitSvg(member.portrait, member.name)}</div>
              <div style="flex:1;min-width:160px">
                <div style="font-size:20px;font-weight:700;color:var(--gold-bright)">${t(member.name)} <span class="item-tag">${t(member.title || '俠客')}</span></div>
                <div class="party-meta-line">
                  ${t('等級 Lv.{lv}（{exp}） · 內力屬性：{align}', { lv: member.level, exp: expLabel, align: t(ALIGNMENTS[member.alignment]?.label || '調和') })}
                </div>
                <div class="party-gear-line">
                  ${t('兵器：{w} ｜ 護甲：{a} ｜ 修煉中：{m}', { w: weaponName, a: armorName, m: manualName })}
                </div>
              </div>
              ${!member.isHero ? `<button type="button" class="wuxia-btn sm danger" id="btn-dismiss-member">${t('請離隊伍')}</button>` : ''}
            </div>
            <div class="stat-grid">
              <div class="stat-chip"><span class="k">${t('氣血')}</span><span class="v">${member.hp}/${member.maxHp}</span></div>
              <div class="stat-chip"><span class="k">${t('內力')}</span><span class="v">${member.mp}/${member.maxMp}</span></div>
              <div class="stat-chip"><span class="k">${t('體力')}</span><span class="v">${member.stamina}/${member.maxStamina}</span></div>
              <div class="stat-chip highlight"><span class="k">${t('攻擊')}</span><span class="v">${eff.atk}</span></div>
              <div class="stat-chip highlight"><span class="k">${t('防禦')}</span><span class="v">${eff.def}</span></div>
              <div class="stat-chip highlight"><span class="k">${t('輕功')}</span><span class="v">${eff.spd}</span></div>
              <div class="stat-chip"><span class="k">${t('資質')}</span><span class="v">${member.aptitude}</span></div>
              <div class="stat-chip"><span class="k">${t('拳掌')}</span><span class="v">${member.fist}</span></div>
              <div class="stat-chip"><span class="k">${t('御劍')}</span><span class="v">${member.sword}</span></div>
              <div class="stat-chip"><span class="k">${t('耍刀')}</span><span class="v">${member.blade}</span></div>
              <div class="stat-chip"><span class="k">${t('奇門')}</span><span class="v">${member.special}</span></div>
              <div class="stat-chip"><span class="k">${t('醫術 / 用毒')}</span><span class="v">${member.medical}/${member.poison}</span></div>
            </div>
            ${auraLine}${coupleLine}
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
          this.cb.showToast(t('{name}已暫離隊伍。', { name: t(member.name) }));
          this.selectedMemberId = state.party[0].id;
          this.renderPartyTab(state);
        }
      });
    }
  }

  renderInventoryTab(state: GameState): void {
    const member = this.getSelectedMember(state);
    const typeLabels: Record<ItemDef['type'], string> = {
      consumable: t('丹藥'),
      throwing: t('暗器'),
      weapon: t('兵器'),
      armor: t('防具'),
      manual: t('秘籍'),
      key: t('信物'),
      book: t('天書'),
    };
    const memberSkillIds = new Set((member.skills || []).map((s) => s.id));

    const formatGearBonuses = (def: WeaponItem | ArmorItem): string => {
      const parts: string[] = [];
      if (def.atkBonus) parts.push(`${t('攻')} ${def.atkBonus > 0 ? '+' : ''}${def.atkBonus}`);
      if (def.defBonus) parts.push(`${t('防')} ${def.defBonus > 0 ? '+' : ''}${def.defBonus}`);
      if (def.spdBonus) parts.push(`${t('速')} ${def.spdBonus > 0 ? '+' : ''}${def.spdBonus}`);
      return parts.join(' · ');
    };

    const buildGearTraitLine = (def: WeaponItem | ArmorItem): { traitLine: string; isSynergyMatch: boolean } => {
      if (def.type === 'weapon' && def.synergySkillIds && def.synergySkillIds.length > 0) {
        const pct = Math.round(((def.synergyMultiplier ?? BALANCE.combat.weaponSynergyDefaultMultiplier) - 1) * 100);
        const skills = def.synergySkillIds
          .map((skId) => (SKILLS_RECORD[skId] ? t(SKILLS_RECORD[skId].name) : skId))
          .join(' / ');
        const isMatch = def.synergySkillIds.some((skId) => memberSkillIds.has(skId));
        const key = isMatch ? '✦ 契合當前武學（+{pct}%）：{skills}' : '✦ 專屬契合（+{pct}%）：{skills}';
        return {
          traitLine: `<div class="item-trait">${t(key, { pct, skills })}</div>`,
          isSynergyMatch: isMatch,
        };
      }
      if (def.type === 'armor' && def.reflectRatio && def.reflectRatio > 0) {
        return {
          traitLine: `<div class="item-trait">${t('✦ 護甲特效：受擊反彈 {pct}% 傷害', { pct: Math.round(def.reflectRatio * 100) })}</div>`,
          isSynergyMatch: false,
        };
      }
      return { traitLine: '', isSynergyMatch: false };
    };

    const buildGearDeltaRow = (candidate: WeaponItem | ArmorItem, current: WeaponItem | ArmorItem): string => {
      const specs: { label: string; delta: number }[] = [
        { label: t('攻'), delta: (candidate.atkBonus || 0) - (current.atkBonus || 0) },
        { label: t('防'), delta: (candidate.defBonus || 0) - (current.defBonus || 0) },
        { label: t('速'), delta: (candidate.spdBonus || 0) - (current.spdBonus || 0) },
      ];
      const spans = specs
        .filter((s) => s.delta !== 0)
        .map((s) => {
          const cls = s.delta > 0 ? 'delta-pos' : 'delta-neg';
          const sign = s.delta > 0 ? '+' : '';
          return `<span class="${cls}">${s.label} ${sign}${s.delta}</span>`;
        });
      if (spans.length === 0) {
        return `<div class="gear-delta-row"><span class="delta-zero">${t('屬性持平')}</span></div>`;
      }
      return `<div class="gear-delta-row">${spans.join('')}</div>`;
    };

    const listHtml = state.party
      .map((m) => {
        const wDef = m.equippedWeapon ? ITEMS_RECORD[m.equippedWeapon] : null;
        const aDef = m.equippedArmor ? ITEMS_RECORD[m.equippedArmor] : null;
        const gearNames = [wDef ? t(wDef.name) : '', aDef ? t(aDef.name) : ''].filter(Boolean);
        const gearSummary = gearNames.length > 0 ? gearNames.join(' · ') : t('未裝備');
        return `<button type="button" class="list-item-btn ${m.id === member.id ? 'selected' : ''}" data-member="${m.id}">
          <div class="portrait-frame sm">${generatePortraitSvg(m.portrait, m.name)}</div>
          <div style="min-width:0">
            <div style="font-weight:700;color:var(--gold-bright)">${t(m.name)}</div>
            <div class="list-item-sub">${gearSummary}</div>
          </div>
        </button>`;
      })
      .join('');

    const equippedWeaponDef = (() => {
      const def = member.equippedWeapon ? ITEMS_RECORD[member.equippedWeapon] : null;
      return def && def.type === 'weapon' ? def : null;
    })();
    const equippedArmorDef = (() => {
      const def = member.equippedArmor ? ITEMS_RECORD[member.equippedArmor] : null;
      return def && def.type === 'armor' ? def : null;
    })();

    const renderEquippedSlot = (slot: 'weapon' | 'armor'): string => {
      const def = slot === 'weapon' ? equippedWeaponDef : equippedArmorDef;
      const slotLabel = slot === 'weapon' ? t('兵器') : t('防具');
      if (!def) {
        const emptyLabel = slot === 'weapon' ? t('未裝備兵器') : t('未穿戴防具');
        return `<div class="item-card equipped-slot-empty">
          <div class="item-card-top">
            <span class="item-name" style="color:var(--muted-text)">${emptyLabel}</span>
            <span class="item-tag">${slotLabel}</span>
          </div>
          <div class="item-desc">${t('無')}</div>
        </div>`;
      }
      const bonuses = formatGearBonuses(def);
      const { traitLine, isSynergyMatch } = buildGearTraitLine(def);
      const synergyBadge = isSynergyMatch
        ? ` <span class="item-tag synergy-match-badge">${t('✦ 契合')}</span>`
        : '';
      return `<div class="item-card${isSynergyMatch ? ' cultivating' : ''}">
        <div class="item-card-top">
          <span class="item-name">${t(def.name)}${synergyBadge}</span>
          <span class="item-tag">${slotLabel}</span>
        </div>
        ${bonuses ? `<div class="item-desc" style="color:var(--paper-soft)">${bonuses}</div>` : ''}
        <div class="item-desc">${t(def.description)}</div>
        ${traitLine}
        <div style="margin-top:auto;padding-top:4px">
          <button type="button" class="wuxia-btn sm ghost" data-unequip="${slot}">${t('卸下')}</button>
        </div>
      </div>`;
    };

    // Exclude manuals (managed in 武功修炼) and Heavenly Books (managed in 天书图鉴)
    const backpackEntries = state.inventory.filter((entry) => {
      const def = ITEMS_RECORD[entry.id];
      return def && def.type !== 'manual' && def.type !== 'book';
    });

    const filterTabs: { id: InventoryFilter; label: string; match: (tp: ItemDef['type']) => boolean }[] = [
      { id: 'all', label: t('全部'), match: () => true },
      { id: 'consumable', label: t('丹藥'), match: (tp) => tp === 'consumable' },
      { id: 'gear', label: t('裝備'), match: (tp) => tp === 'weapon' || tp === 'armor' },
      { id: 'throwing', label: t('暗器'), match: (tp) => tp === 'throwing' },
      { id: 'key', label: t('信物'), match: (tp) => tp === 'key' },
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
        let traitLine = '';
        let deltaHtml = '';
        let synergyBadge = '';
        let highlightClass = '';
        if (def.type === 'consumable') {
          actionBtn = `<button type="button" class="wuxia-btn sm primary" data-use="${def.id}">${t('服用')}</button>`;
        } else if (def.type === 'weapon' || def.type === 'armor') {
          const curGear = def.type === 'weapon' ? equippedWeaponDef : equippedArmorDef;
          const btnLabel = curGear
            ? t('替換（{name}）', { name: t(curGear.name) })
            : t('裝備');
          actionBtn = `<button type="button" class="wuxia-btn sm" data-equip="${def.id}">${btnLabel}</button>`;
          if (curGear) {
            deltaHtml = buildGearDeltaRow(def, curGear);
          }
          const trait = buildGearTraitLine(def);
          traitLine = trait.traitLine;
          if (trait.isSynergyMatch) {
            synergyBadge = ` <span class="item-tag synergy-match-badge">${t('✦ 契合')}</span>`;
            highlightClass = ' cultivating';
          }
        }
        return `<div class="item-card${highlightClass}">
          <div class="item-card-top">
            <span class="item-name">${t(def.name)}${synergyBadge}</span>
            <span class="item-tag">${typeLabels[def.type] || t('雜物')} ×${entry.qty}</span>
          </div>
          <div class="item-desc">${t(def.description)}</div>
          ${deltaHtml}
          ${traitLine}
          ${actionBtn ? `<div style="margin-top:auto;padding-top:4px">${actionBtn}</div>` : ''}
        </div>`;
      })
      .join('');

    const emptyText = backpackEntries.length === 0 ? t('行囊空空如也。') : t('此分類暫無物品。');

    this.body.innerHTML = `
      <div class="menu-split">
        <div class="list-col">${listHtml}</div>
        <div>
          <div class="panel-card">
            <div class="panel-title panel-title-row">
              <span>${t('{name} · 當前裝備', { name: t(member.name) })}</span>
              <span class="panel-title-meta">${t('銀兩：{n} 兩', { n: state.silver })}</span>
            </div>
            <div class="item-grid">${renderEquippedSlot('weapon')}${renderEquippedSlot('armor')}</div>
          </div>
          <div class="panel-card">
            <div class="panel-title">${t('行囊物品')}</div>
            <div class="inv-filter-bar">${filterBarHtml}</div>
            <div class="item-grid">${cards || `<div class="hint-text">${emptyText}</div>`}</div>
          </div>
        </div>
      </div>
    `;

    this.body.querySelectorAll<HTMLElement>('[data-member]').forEach((el) => {
      el.addEventListener('click', () => {
        if (el.dataset.member) this.selectedMemberId = el.dataset.member;
        this.renderInventoryTab(state);
      });
    });

    this.body.querySelectorAll<HTMLButtonElement>('[data-unequip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = btn.dataset.unequip === 'armor' ? 'armor' : 'weapon';
        const res = unequipGear(state, this.getSelectedMember(state), slot);
        this.cb.showToast(res.ok ? res.message || '' : res.reason);
        this.cb.onRefresh?.();
        this.renderInventoryTab(state);
      });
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
            <div style="font-weight:700;color:var(--gold-bright)">${t(m.name)}</div>
            <div class="list-item-sub">${t('資質 {n}', { n: m.aptitude })}</div>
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
            ? t('治療 {n}', { n: getSkillHealAtLevel(sk, entry.level) })
            : sk.passive
              ? t('被動雙連擊')
              : t('威力 {n}', { n: getSkillPowerAtLevel(sk, entry.level) });
        const status = getSkillCultivationStatus(state, member, entry.id);
        const isCultivating = status.status === 'cultivating';
        const isMaxed = status.status === 'maxed';
        const curExp = entry.exp || 0;
        const needExp = getSkillExpForNextLevel(entry.level, sk.tier ?? 'common');
        const remainExp = Math.max(0, needExp - curExp);
        let badgeHtml = '';
        let progressHtml = '';
        let actionHtml = '';
        switch (status.status) {
          case 'cultivating':
            badgeHtml = `<span class="item-tag cultivating-badge">${t('修煉中')}</span>`;
            progressHtml = `<div class="item-desc cultivating-progress">${t(
              '當前秘籍：{manual} · 經驗 {exp}/{need}（還差 {remain}）',
              { manual: t(status.manualName), exp: curExp, need: needExp, remain: remainExp }
            )}</div>`;
            break;
          case 'maxed':
            badgeHtml = `<span class="item-tag maxed-badge">${t('已滿級')}</span>`;
            progressHtml = `<div class="item-desc maxed-progress">${t('已臻化境（滿級）')}</div>`;
            break;
          case 'ready':
            badgeHtml = `<span class="item-tag">${t('可修煉')}</span>`;
            progressHtml = `<div class="item-desc">${t(
              '秘籍《{manual}》已在行囊 · 經驗 {exp}/{need}（還差 {remain}）',
              { manual: t(status.manualName), exp: curExp, need: needExp, remain: remainExp }
            )}</div>`;
            actionHtml = `<button type="button" class="wuxia-btn sm primary" data-train="${status.manualId}">${t('設為修煉秘籍')}</button>`;
            break;
          case 'missing_manual':
            badgeHtml = `<span class="item-tag muted-badge">${t('缺少秘籍')}</span>`;
            progressHtml = `<div class="item-desc status-muted">${t(
              '缺少秘籍《{manual}》· 獲取後可修煉（當前 {exp}/{need}）',
              { manual: t(status.manualName), exp: curExp, need: needExp }
            )}</div>`;
            break;
          case 'aptitude_blocked':
            badgeHtml = `<span class="item-tag warn-badge">${t('條件未滿足')}</span>`;
            progressHtml = `<div class="item-desc status-warn">${t('秘籍《{manual}》不可修煉：{reason}', {
              manual: t(status.manualName),
              reason: status.reason,
            })}</div>`;
            break;
          case 'innate_only':
            badgeHtml = `<span class="item-tag muted-badge">${
              status.scope === 'sect' ? t('門派專屬') : t('角色專屬')
            }</span>`;
            progressHtml = `<div class="item-desc status-muted">${
              status.scope === 'sect'
                ? t('門派專屬武功 · 無需秘籍，保持當前造詣')
                : t('角色專屬武功 · 無需秘籍，保持當前造詣')
            }</div>`;
            break;
        }
        return `<div class="item-card${isCultivating ? ' cultivating' : isMaxed ? ' maxed' : ''}">
          <div class="item-card-top">
            <span class="item-name">${t(sk.name)}${badgeHtml ? ` ${badgeHtml}` : ''}</span>
            <span class="item-tag">Lv.${entry.level}/10 · ${t(SKILL_CATEGORIES[sk.category]?.label || '')}</span>
          </div>
          <div class="item-desc">${t('{pwr} ｜ 內力 {mp} ｜ {align}', { pwr, mp: sk.mpCost, align: t(ALIGNMENTS[sk.alignment]?.label || '調和') })}</div>
          ${progressHtml}
          <div class="item-desc">${t(sk.description)}</div>
          ${actionHtml}
        </div>`;
      })
      .join('');

    const manuals = state.inventory.filter((i) => ITEMS_RECORD[i.id]?.type === 'manual');
    const manualsHtml = manuals
      .map((entry) => {
        const m = ITEMS_RECORD[entry.id];
        if (!m || m.type !== 'manual') return '';
        const sk = SKILLS_RECORD[m.skillId];
        const learned = (member.skills || []).find((s) => s.id === m.skillId);
        const isMaxed = Boolean(learned && learned.level >= MAX_SKILL_LEVEL);
        const isCurrent = !isMaxed && member.equippedManual === m.id;
        const equipCheck = canEquipManual(member, m.id);
        let manualProgressHtml = '';
        if (isMaxed) {
          manualProgressHtml = `<div class="item-desc maxed-progress">${t('已臻化境（滿級）')}</div>`;
        } else if (learned) {
          const curExp = learned.exp || 0;
          const needExp = getSkillExpForNextLevel(learned.level, sk?.tier ?? 'common');
          const remainExp = Math.max(0, needExp - curExp);
          manualProgressHtml = `<div class="item-desc${isCurrent ? ' cultivating-progress' : ''}">${t(
            '當前 Lv.{lv} · 下級經驗 {exp}/{need}（還差 {remain}）',
            { lv: learned.level, exp: curExp, need: needExp, remain: remainExp }
          )}</div>`;
        } else {
          const needExp = getSkillExpForNextLevel(1, sk?.tier ?? 'common');
          manualProgressHtml = `<div class="item-desc">${t('未習得 · Lv.1→2 需經驗 {need}', {
            need: needExp,
          })}</div>`;
        }
        const statusTag = isCurrent
          ? `<span class="item-tag cultivating-badge">${t('修煉中')}</span>`
          : isMaxed
            ? `<span class="item-tag maxed-badge">${t('已滿級')}</span>`
            : !equipCheck.ok
              ? `<span class="item-tag warn-badge">${t('條件未滿足')}</span>`
              : `<span class="item-tag">${t('可修煉')}</span>`;
        const blockedHint =
          !isCurrent && !isMaxed && !equipCheck.ok
            ? `<div class="item-desc status-warn">${t('不可修煉：{reason}', { reason: equipCheck.reason })}</div>`
            : '';
        const btnDisabled = isMaxed || (!isCurrent && !equipCheck.ok);
        const btnLabel = isCurrent
          ? t('正在修煉')
          : isMaxed
            ? t('已滿級')
            : !equipCheck.ok
              ? equipCheck.reason
              : t('設為修煉秘籍');
        return `<div class="item-card${isCurrent ? ' cultivating' : isMaxed ? ' maxed' : ''}">
          <div class="item-card-top">
            <span class="item-name">${t(m.name)}</span>
            ${statusTag}
          </div>
          ${manualProgressHtml}
          ${blockedHint}
          <div class="item-desc">${t(m.description)}</div>
          <button type="button" class="wuxia-btn sm ${isCurrent || btnDisabled ? 'ghost' : 'primary'}" data-train="${m.id}" ${btnDisabled ? 'disabled' : ''}>
            ${btnLabel}
          </button>
        </div>`;
      })
      .join('');

    this.body.innerHTML = `
      <div class="menu-split">
        <div class="list-col">${listHtml}</div>
        <div>
          <div class="panel-card">
            <div class="panel-title">${t('{name} · 已掌握武學', { name: t(member.name) })}</div>
            <div class="item-grid">${learnedHtml}</div>
          </div>
          <div class="panel-card">
            <div class="panel-title">${t('行囊武學秘籍（戰鬥勝利自動漲經驗升級）')}</div>
            <div class="item-grid">${manualsHtml || `<div class="hint-text">${t('暫無秘籍，可在寶箱、門派或任務中獲取。')}</div>`}</div>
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
    const route = getMoralityRoute(state.morality);
    const routeLabel = route === 'righteous' ? t('正道') : route === 'evil' ? t('邪道') : t('中立');
    const nextRumor = getNextBookRumor(state);

    const rumorBannerHtml = nextRumor
      ? `<div class="book-rumor-banner">
          <div class="book-rumor-head">
            <span>${t('江湖最新傳聞')}</span>
            <span class="book-tier-pill ${nextRumor.book.tier}">${t(nextRumor.tierLabel)} · ${t(nextRumor.book.name)}</span>
          </div>
          <div class="item-desc" style="color:var(--paper-soft)">${t(nextRumor.text)}</div>
          <div class="book-source-tag">${t('訊息來源：{source}', { source: t(nextRumor.book.rumorSource) })}</div>
        </div>`
      : '';

    const cards = entries
      .map(
        (b) => `<div class="book-card ${b.collected ? 'collected' : ''}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px">
            <div>
              <span class="book-char">${t(b.char)}</span>
              <strong style="color:${b.collected ? 'var(--gold-bright)' : 'var(--muted-text)'}">${t(b.name)}</strong>
            </div>
            <span class="book-tier-pill ${b.tier}">${t(BOOK_TIER_LABELS[b.tier])}</span>
          </div>
          <div class="item-desc">${
            b.collected
              ? t('✓ 已入手，銘刻於聖堂之卷')
              : b.intelUnlocked
                ? `${t('✓ 北醜精準情報')}${b.locationCoord ? ` · ${t('座標：{loc} ({x}, {y})', { loc: t(b.locationName), x: b.locationCoord.x, y: b.locationCoord.y })}` : ''}<br>${t(b.intel)}`
                : t(b.rumor)
          }</div>
          ${b.collected || b.intelUnlocked ? '' : `<div class="book-source-tag">${t('傳聞：{source}', { source: t(b.rumorSource) })}</div>`}
          ${b.relatedNpcNote ? `<div class="book-source-tag">${b.relatedNpcNote}</div>` : ''}
        </div>`
      )
      .join('');

    this.body.innerHTML = `
      <div class="book-poem-banner">${t('飛雪連天射白鹿 · 笑書神俠倚碧鴛（{count} / 14） · 當前路線：{route}（道德 {moral}）', { count, route: routeLabel, moral: state.morality })}</div>
      ${rumorBannerHtml}
      <div class="book-grid">${cards}</div>
      ${count >= 14 ? `<div class="aptitude-note" style="margin-top:14px;text-align:center">${t('十四部天書已全部集齊！請前往【華山聖堂】開啟華山論劍歸鄉終章！')}</div>` : ''}
    `;
  }

  renderMapTab(state: GameState): void {
    const collected = new Set(state.collectedBooks || []);
    const regions = ['全部', ...Array.from(new Set(LOCATIONS.map((l) => l.region)))];
    const currentSceneLoc =
      state.mode === 'scene' ? LOCATIONS.find((l) => l.sceneId === state.sceneId) : null;
    const nearestLoc = LOCATIONS.slice().sort(
      (a, b) =>
        Math.hypot(a.x - state.overworldPos.x, a.y - state.overworldPos.y) -
        Math.hypot(b.x - state.overworldPos.x, b.y - state.overworldPos.y)
    )[0];
    const selectedLoc =
      LOCATIONS.find((l) => l.id === this.selectedMapLocId) ||
      currentSceneLoc ||
      nearestLoc ||
      LOCATIONS[0];
    this.selectedMapLocId = selectedLoc.id;

    const filtered =
      this.mapRegionFilter === '全部'
        ? LOCATIONS
        : LOCATIONS.filter((loc) => loc.region === this.mapRegionFilter);

    const selDiscovered = state.discoveredLocations.includes(selectedLoc.id);
    const selPf = getPathfindInfo(state, selectedLoc);
    const selFt = getFastTravelInfo(state, selectedLoc);
    const selInsideHere = state.mode === 'scene' && state.sceneId === selectedLoc.sceneId;
    const selPfLabel = !selPf.available
      ? t('需船契渡海')
      : selInsideHere
        ? t('已在本地')
        : selPf.atCurrentLocation
          ? t('進入此地')
          : t('尋路前往');
    const selFtLabel = selFt.atCurrentLocation
      ? t('驛馬速達（免費）')
      : selFt.available
        ? t('驛馬速達（{fee}兩）', { fee: selFt.fee })
        : selFt.shortfall > 0
          ? t('驛馬（缺{n}兩）', { n: selFt.shortfall })
          : !selectedLoc.fastTravelHub
            ? t('未通驛馬')
            : t('尚未探訪');
    const selDesc = !selPf.available
      ? t('此地位於東海海外，需先前往「南賢居」領取船契方可渡海。')
      : selInsideHere
        ? t('當前正位於此地。')
        : selFt.available
          ? t('可免費尋路前往，或花費 {fee} 兩驛馬速達。', { fee: selFt.fee })
          : selFt.reason
            ? t('{reason}，可免費尋路前往。', { reason: selFt.reason })
            : t('可免費尋路前往。');
    const selBookMark =
      selectedLoc.bookId && collected.has(selectedLoc.bookId) ? t(' · 天書已得 ✓') : '';

    const regionTabsHtml = regions
      .map(
        (r) =>
          `<button type="button" class="map-filter-pill ${this.mapRegionFilter === r ? 'active' : ''}" data-region="${r}">${t(r)}</button>`
      )
      .join('');

    const cards = filtered
      .map((loc) => {
        const discovered = state.discoveredLocations.includes(loc.id);
        const bookMark = loc.bookId && collected.has(loc.bookId) ? t(' · 天書✓') : '';
        const pf = getPathfindInfo(state, loc);
        const ft = getFastTravelInfo(state, loc);
        const insideHere = state.mode === 'scene' && state.sceneId === loc.sceneId;
        const pfText = !pf.available ? t('需船契') : insideHere ? t('已在本地') : pf.atCurrentLocation ? t('進入') : t('尋路前往');
        const ftText = ft.atCurrentLocation
          ? t('驛馬(免)')
          : ft.available
            ? t('驛馬 {fee}兩', { fee: ft.fee })
            : ft.shortfall > 0
              ? t('差{n}兩', { n: ft.shortfall })
              : !loc.fastTravelHub
                ? t('無驛站')
                : t('未探訪');
        const isSel = loc.id === selectedLoc.id;
        return `<div class="map-loc-card ${discovered ? 'discovered' : ''} ${isSel ? 'selected' : ''}" data-select-loc="${loc.id}">
        <div class="item-card-top">
          <strong style="color:var(--gold-bright);font-size:14px">${t(loc.name)}</strong>
          <span class="item-tag">${t(loc.region)}</span>
        </div>
        <div class="item-desc">${t('座標 ({x}, {y})', { x: loc.x, y: loc.y })}${bookMark}</div>
        <div class="map-loc-actions">
          <button type="button" class="wuxia-btn sm ${pf.available && !insideHere ? '' : 'ghost'}" data-pathfind="${loc.id}" ${!pf.available || insideHere ? 'disabled' : ''}>
            ${pfText}
          </button>
          <button type="button" class="wuxia-btn sm ${ft.available ? 'primary' : 'ghost'}" data-fast-travel="${loc.id}" ${!ft.available ? 'disabled' : ''} title="${ft.reason || ''}">
            ${ftText}
          </button>
        </div>
      </div>`;
      })
      .join('');

    this.body.innerHTML = `
      <div class="world-map-hero">
        <div class="world-map-canvas-wrap">
          <canvas id="world-map-canvas" width="440" height="440"></canvas>
          <div class="world-map-legend">
            <span><i class="legend-dot player"></i>${t('當前位置')}</span>
            <span><i class="legend-dot discovered"></i>${t('已探訪')}</span>
            <span><i class="legend-dot unknown"></i>${t('未探訪')}</span>
          </div>
        </div>
        <div class="world-map-sidebar">
          <div class="panel-card" style="margin-bottom:10px">
            <div class="panel-title">${t('江湖輿圖 · 選中地標')}</div>
            <div style="font-size:18px;font-weight:700;color:var(--gold-bright);margin-bottom:4px">${t(selectedLoc.name)}</div>
            <div class="item-desc" style="margin-bottom:6px">
              ${t('區域：{region} ｜ 座標 ({x}, {y})', { region: t(selectedLoc.region), x: selectedLoc.x, y: selectedLoc.y })}${selBookMark}
            </div>
            <div class="item-desc" style="margin-bottom:6px">
              ${t('狀態：{status} ｜ {kind} ｜ 持有銀兩：{silver} 兩', {
                status: selDiscovered ? t('已探訪') : t('未探訪'),
                kind: selectedLoc.fastTravelHub ? t('驛馬據點') : selectedLoc.requiresBoat ? t('東海海島') : t('秘境險地'),
                silver: state.silver,
              })}
            </div>
            <div class="item-desc" style="margin-bottom:12px">${selDesc}</div>
            <div class="map-action-row">
              <button type="button" class="wuxia-btn sm ${selPf.available && !selInsideHere ? '' : 'ghost'}" data-pathfind="${selectedLoc.id}" ${!selPf.available || selInsideHere ? 'disabled' : ''}>
                ${selPfLabel}
              </button>
              <button type="button" class="wuxia-btn sm ${selFt.available ? 'primary' : 'ghost'}" data-fast-travel="${selectedLoc.id}" ${!selFt.available ? 'disabled' : ''} title="${selFt.reason || ''}">
                ${selFtLabel}
              </button>
            </div>
          </div>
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
          const d = Math.hypot(loc.x + 0.5 - gx, loc.y + 0.5 - gy);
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

    this.body.querySelectorAll<HTMLButtonElement>('[data-pathfind]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const locId = btn.dataset.pathfind;
        if (!locId) return;
        this.close();
        this.cb.pathfindTo(locId);
      });
    });

    this.body.querySelectorAll<HTMLButtonElement>('[data-fast-travel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const locId = btn.dataset.fastTravel;
        if (!locId) return;
        this.close();
        this.cb.fastTravelTo(locId);
      });
    });
  }

  private ensureWorldMapCache(cw: number): HTMLCanvasElement | null {
    if (this.worldMapCache && this.worldMapCache.width === cw) {
      return this.worldMapCache;
    }
    if (typeof document === 'undefined') return null;
    const off = document.createElement('canvas');
    off.width = cw;
    off.height = cw;
    const ctx = off.getContext('2d');
    if (!ctx) return null;

    const scale = cw / OVERWORLD_SIZE;
    const isWater = (tile: number | undefined): boolean => tile === TILES.WATER || tile === TILES.DEEP_WATER;

    // 1. Aged silk-scroll terrain base
    for (let y = 0; y < OVERWORLD_SIZE; y++) {
      for (let x = 0; x < OVERWORLD_SIZE; x++) {
        const tile = OVERWORLD_GRID[y][x];
        ctx.fillStyle = SCROLL_MAP_COLORS[tile] || '#b6b888';
        ctx.fillRect(x * scale, y * scale, Math.ceil(scale), Math.ceil(scale));

        // Subtle Xuan-paper pigment grain
        const grain = hash2D(x, y, 911);
        if (grain > 0.72) {
          ctx.fillStyle = 'rgba(255, 246, 224, 0.08)';
          ctx.fillRect(x * scale, y * scale, Math.ceil(scale), Math.ceil(scale));
        } else if (grain < 0.24) {
          ctx.fillStyle = 'rgba(64, 46, 24, 0.06)';
          ctx.fillRect(x * scale, y * scale, Math.ceil(scale), Math.ceil(scale));
        }

        // Ink-wash coastline outline & pale coastal wash
        const adjWater =
          isWater(OVERWORLD_GRID[y - 1]?.[x]) ||
          isWater(OVERWORLD_GRID[y + 1]?.[x]) ||
          isWater(OVERWORLD_GRID[y]?.[x - 1]) ||
          isWater(OVERWORLD_GRID[y]?.[x + 1]);
        if (!isWater(tile) && adjWater) {
          ctx.fillStyle = 'rgba(52, 36, 22, 0.34)';
          ctx.fillRect(x * scale, y * scale, Math.ceil(scale), Math.ceil(scale));
        } else if (isWater(tile)) {
          const adjLand =
            (OVERWORLD_GRID[y - 1]?.[x] !== undefined && !isWater(OVERWORLD_GRID[y - 1]?.[x])) ||
            (OVERWORLD_GRID[y + 1]?.[x] !== undefined && !isWater(OVERWORLD_GRID[y + 1]?.[x])) ||
            (OVERWORLD_GRID[y]?.[x - 1] !== undefined && !isWater(OVERWORLD_GRID[y]?.[x - 1])) ||
            (OVERWORLD_GRID[y]?.[x + 1] !== undefined && !isWater(OVERWORLD_GRID[y]?.[x + 1]));
          if (adjLand) {
            ctx.fillStyle = 'rgba(238, 228, 202, 0.28)';
            ctx.fillRect(x * scale, y * scale, Math.ceil(scale), Math.ceil(scale));
          }
        }
      }
    }

    // 2. Traditional Chinese ink-wash mountain chevrons (山水峰纹)
    ctx.strokeStyle = 'rgba(62, 50, 38, 0.42)';
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let y = 2; y < OVERWORLD_SIZE - 2; y += 2) {
      for (let x = 2; x < OVERWORLD_SIZE - 2; x += 2) {
        if (OVERWORLD_GRID[y][x] !== TILES.MOUNTAIN) continue;
        if (hash2D(x, y, 613) < 0.42) continue;
        const mx = (x + 0.5) * scale;
        const my = (y + 0.6) * scale;
        const h = 3.2 + hash2D(x, y, 719) * 2.2;
        ctx.beginPath();
        ctx.moveTo(mx - h * 1.1, my + h * 0.45);
        ctx.lineTo(mx, my - h * 0.65);
        ctx.lineTo(mx + h * 1.1, my + h * 0.45);
        ctx.stroke();
      }
    }

    // 3. Classical scalloped sea-wave motifs across the East Sea (海水波纹)
    ctx.strokeStyle = 'rgba(34, 58, 70, 0.24)';
    ctx.lineWidth = 0.9;
    for (let y = 5; y < OVERWORLD_SIZE - 4; y += 5) {
      for (let x = Math.floor(OVERWORLD_SIZE * 0.72); x < OVERWORLD_SIZE - 2; x += 6) {
        if (!isWater(OVERWORLD_GRID[y][x])) continue;
        const wx = (x + ((y % 10) === 0 ? 0.5 : 2.5)) * scale;
        const wy = y * scale;
        ctx.beginPath();
        ctx.arc(wx - 4, wy, 4, Math.PI * 1.15, Math.PI * 1.85);
        ctx.arc(wx + 4, wy, 4, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
    }

    // 4. Dotted post-horse relay routes (驿道) & East Sea shipping lanes (海路)
    ctx.save();
    ctx.strokeStyle = 'rgba(128, 52, 32, 0.45)';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([3.5, 3.5]);
    for (const [aId, bId] of RELAY_ROUTES) {
      const a = LOCATION_MAP[aId];
      const b = LOCATION_MAP[bId];
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo((a.x + 0.5) * scale, (a.y + 0.5) * scale);
      ctx.lineTo((b.x + 0.5) * scale, (b.y + 0.5) * scale);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(38, 68, 86, 0.42)';
    ctx.lineWidth = 1.05;
    ctx.setLineDash([2.5, 4]);
    for (const [[hx, hy], targetId] of SEA_LANES) {
      const target = LOCATION_MAP[targetId];
      if (!target) continue;
      ctx.beginPath();
      ctx.moveTo((hx + 0.5) * scale, (hy + 0.5) * scale);
      ctx.lineTo((target.x + 0.5) * scale, (target.y + 0.5) * scale);
      ctx.stroke();
    }
    ctx.restore();

    // 5. Warm aged Xuan-paper tea-stain washes & subtle silk weave
    const washes: [number, number, number, string][] = [
      [0.2, 0.2, 0.45, 'rgba(138, 96, 48, 0.1)'],
      [0.82, 0.78, 0.48, 'rgba(116, 78, 38, 0.11)'],
      [0.52, 0.48, 0.55, 'rgba(244, 232, 198, 0.08)'],
    ];
    for (const [wx, wy, wr, col] of washes) {
      const g = ctx.createRadialGradient(cw * wx, cw * wy, 8, cw * wx, cw * wy, cw * wr);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(138, 96, 48, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, cw, cw);
    }

    // Subtle silk-scroll horizontal fibers & cartographic grid
    ctx.strokeStyle = 'rgba(72, 50, 26, 0.09)';
    ctx.lineWidth = 0.8;
    for (let i = 1; i < 4; i++) {
      const pos = (cw / 4) * i;
      ctx.beginPath();
      ctx.moveTo(pos, 8);
      ctx.lineTo(pos, cw - 8);
      ctx.moveTo(8, pos);
      ctx.lineTo(cw - 8, pos);
      ctx.stroke();
    }

    // Soft antique scroll edge vignette
    const vig = ctx.createRadialGradient(cw / 2, cw / 2, cw * 0.3, cw / 2, cw / 2, cw * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(42, 26, 12, 0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, cw, cw);

    // Double classical scroll border with corner flourishes (回纹边角)
    ctx.strokeStyle = 'rgba(66, 42, 22, 0.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, cw - 8, cw - 8);
    ctx.strokeStyle = 'rgba(98, 66, 36, 0.48)';
    ctx.lineWidth = 1;
    ctx.strokeRect(8, 8, cw - 16, cw - 16);
    const cornerOffsets: [number, number][] = [
      [8, 8],
      [cw - 16, 8],
      [8, cw - 16],
      [cw - 16, cw - 16],
    ];
    for (const [cx, cy] of cornerOffsets) {
      ctx.strokeRect(cx, cy, 8, 8);
    }

    this.worldMapCache = off;
    return off;
  }

  private drawWorldMapCanvas(canvas: HTMLCanvasElement, state: GameState, selectedLocId: string): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const cw = canvas.width;
    const scale = cw / OVERWORLD_SIZE;
    ctx.clearRect(0, 0, cw, cw);

    const base = this.ensureWorldMapCache(cw);
    if (base) {
      ctx.drawImage(base, 0, 0);
    }

    // Region calligraphy watermarks in sepia ink
    const isEn = getLang() === 'en';
    ctx.font = isEn
      ? '600 11px "Cinzel", "EB Garamond", Georgia, serif'
      : '16px "Ma Shan Zheng", "Yuji Boku", "WuxiaBrush", "LXGW WenKai TC", "WuxiaKaiti", serif';
    ctx.textAlign = 'center';
    const regionLabels: [string, number, number][] = [
      ['北國雪原', 40, 11],
      ['西域大漠', 12, 34],
      ['中原腹地', 41, 41],
      ['西南群山', 18, 63],
      ['東海諸島', 70, 50],
    ];
    for (const [label, rx, ry] of regionLabels) {
      const text = t(label);
      ctx.fillStyle = 'rgba(248, 238, 214, 0.42)';
      ctx.fillText(text, rx * scale + 0.8, ry * scale + 0.8);
      ctx.fillStyle = 'rgba(48, 32, 18, 0.56)';
      ctx.fillText(text, rx * scale, ry * scale);
    }

    // Vermilion artist chop / scroll seal (朱砂印章) in top-left corner
    const sealX = 16;
    const sealY = 16;
    const sealW = isEn ? 26 : 20;
    const sealH = isEn ? 18 : 34;
    ctx.fillStyle = 'rgba(168, 38, 28, 0.86)';
    ctx.beginPath();
    ctx.roundRect(sealX, sealY, sealW, sealH, 2.5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(248, 224, 198, 0.72)';
    ctx.lineWidth = 1;
    ctx.strokeRect(sealX + 2, sealY + 2, sealW - 4, sealH - 4);
    ctx.fillStyle = '#fae8d4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (isEn) {
      ctx.font = '700 8px "Cinzel", Georgia, serif';
      ctx.fillText('MAP', sealX + sealW / 2, sealY + sealH / 2 + 0.5);
    } else {
      ctx.font = '12px "Ma Shan Zheng", "Yuji Boku", "WuxiaBrush", serif';
      ctx.fillText('武', sealX + sealW / 2, sealY + 11);
      ctx.fillText('林', sealX + sealW / 2, sealY + 24);
    }

    // Classical 8-point wuxia compass rose (古风罗盘) in bottom-right corner
    const compX = cw - 30;
    const compY = cw - 30;
    const compR = 14;
    ctx.fillStyle = 'rgba(236, 224, 196, 0.72)';
    ctx.beginPath();
    ctx.arc(compX, compY, compR + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(66, 44, 24, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(compX, compY, compR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(compX, compY, compR - 3, 0, Math.PI * 2);
    ctx.stroke();
    // Diagonal ticks
    ctx.strokeStyle = 'rgba(72, 48, 28, 0.5)';
    ctx.lineWidth = 0.9;
    for (const ang of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) {
      ctx.beginPath();
      ctx.moveTo(compX + Math.cos(ang) * 4, compY + Math.sin(ang) * 4);
      ctx.lineTo(compX + Math.cos(ang) * (compR - 2), compY + Math.sin(ang) * (compR - 2));
      ctx.stroke();
    }
    // North cinnabar pointer
    ctx.fillStyle = '#b82e24';
    ctx.beginPath();
    ctx.moveTo(compX, compY - compR + 1);
    ctx.lineTo(compX - 3, compY);
    ctx.lineTo(compX + 3, compY);
    ctx.closePath();
    ctx.fill();
    // South sepia-ink pointer
    ctx.fillStyle = '#3d2a1a';
    ctx.beginPath();
    ctx.moveTo(compX, compY + compR - 1);
    ctx.lineTo(compX - 2.6, compY);
    ctx.lineTo(compX + 2.6, compY);
    ctx.closePath();
    ctx.fill();
    // E/W needle
    ctx.strokeStyle = '#3d2a1a';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(compX - compR + 3, compY);
    ctx.lineTo(compX + compR - 3, compY);
    ctx.stroke();
    // North label
    ctx.font = isEn
      ? '700 8px "Cinzel", Georgia, serif'
      : 'bold 9px "LXGW WenKai TC", "WuxiaKaiti", serif';
    ctx.fillStyle = '#8e221a';
    ctx.fillText(t('北'), compX, compY - compR - 5.5);
    ctx.textBaseline = 'alphabetic';

    // Location pins
    const discovered = new Set(state.discoveredLocations || []);

    for (const loc of LOCATIONS) {
      const lx = (loc.x + 0.5) * scale;
      const ly = (loc.y + 0.5) * scale;
      const isDisc = discovered.has(loc.id);
      const isSel = loc.id === selectedLocId;

      if (isSel) {
        ctx.strokeStyle = '#8e221a';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(lx, ly, 8.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#fff5d6';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(lx, ly, 10.2, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = isDisc ? '#2e8a62' : '#6c5a44';
      ctx.beginPath();
      ctx.arc(lx, ly, isSel ? 4.4 : 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#24170e';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      if (isSel || isDisc) {
        ctx.font = isEn
          ? `${isSel ? '600 10px' : '9px'} "EB Garamond", Georgia, serif`
          : `${isSel ? 'bold 11px' : '10px'} "LXGW WenKai TC", "WuxiaKaiti", serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = 'rgba(246, 236, 212, 0.92)';
        const locLabel = t(loc.name);
        ctx.strokeText(locLabel, lx, ly - 8);
        ctx.fillStyle = isSel ? '#6e1610' : '#3a2210';
        ctx.fillText(locLabel, lx, ly - 8);
      }
    }

    // Player current position beacon
    const px = (state.overworldPos.x + 0.5) * scale;
    const py = (state.overworldPos.y + 0.5) * scale;
    ctx.strokeStyle = 'rgba(196, 36, 26, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(px, py, 7.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#d9281e';
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff9ec';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  renderSaveTab(state: GameState): void {
    const slots = getSaveSlotSummaries();
    const curLang = getLang();
    const langButtons = LANGS.map(
      (l) =>
        `<button type="button" class="lang-btn ${l.id === curLang ? 'active' : ''}" data-set-lang="${l.id}">${l.label}</button>`
    ).join('');

    const html = slots
      .map((s) => {
        const slotLabel = s.slot === 0 ? t('自動存檔') : t('存檔位 {n}', { n: s.slot });
        const info = s.empty
          ? `<span class="item-desc">${t('空存檔位')}</span>`
          : `<span class="item-desc">${t('{name} · Lv.{lv} · 天書 {books}/14 · 銀兩 {silver} · {time}', {
              name: t(s.playerName),
              lv: s.level,
              books: s.books,
              silver: s.silver,
              time: new Date(s.updatedAt).toLocaleString(),
            })}</span>`;
        return `<div class="save-slot-card">
          <div>
            <div style="font-weight:700;color:var(--gold-bright)">${slotLabel}</div>
            ${info}
          </div>
          <div style="display:flex;gap:6px">
            <button type="button" class="wuxia-btn sm primary" data-save="${s.slot}">${t('儲存')}</button>
            <button type="button" class="wuxia-btn sm" data-load="${s.slot}" ${s.empty ? 'disabled' : ''}>${t('讀取')}</button>
          </div>
        </div>`;
      })
      .join('');

    this.body.innerHTML = `
      <div class="panel-card" style="margin-bottom:10px">
        <div class="lang-settings-row">
          <div class="panel-title" style="margin-bottom:0">${t('語言設定')}</div>
          <div class="lang-switcher inline" role="group" aria-label="Language">${langButtons}</div>
        </div>
      </div>
      ${html}
      <div class="panel-card">
        <div class="panel-title">${t('匯出 / 匯入 JSON 存檔')}</div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px">
          <button type="button" class="wuxia-btn sm" id="btn-export-json">${t('複製存檔代碼')}</button>
          <button type="button" class="wuxia-btn sm" id="btn-import-json">${t('從下方代碼匯入')}</button>
        </div>
        <textarea id="save-json-area" class="wuxia-input" style="height:80px;text-align:left;font-size:12px;font-family:monospace" placeholder="${t('貼上或複製存檔 JSON')}"></textarea>
      </div>
    `;

    this.body.querySelectorAll<HTMLButtonElement>('[data-set-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.setLang as Lang | undefined;
        if (next) setLang(next);
      });
    });

    this.body.querySelectorAll<HTMLButtonElement>('[data-save]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = Number(btn.dataset.save);
        saveGameToSlot(slot, state);
        this.cb.showToast(t('已儲存至存檔位 {slot}。', { slot: slot === 0 ? t('自動存檔') : slot }));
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
          this.cb.showToast(t('已讀取存檔：{name}', { name: t(loaded.playerName) }));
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
        this.cb.showToast(t('存檔代碼已複製到剪貼簿！'));
      } catch {
        this.cb.showToast(t('存檔代碼已生成，請手動複製。'));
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
        this.cb.showToast(t('已匯入存檔：{name}', { name: t(loaded.playerName) }));
      } catch (err) {
        const msg = err instanceof Error ? t(err.message) : String(err);
        this.cb.showToast(t('匯入失敗：{msg}', { msg }));
      }
    });
  }
}
