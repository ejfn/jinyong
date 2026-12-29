import type { MenuTabHost } from './context.ts';
import { selectedMember } from './context.ts';
import { escapeHtml } from '../html.ts';
import { t } from '../../i18n/index.ts';
import type { ArmorItem, GameState, ItemDef, SkillDef, WeaponItem } from '../../types.ts';
import { SKILLS } from '../../data/skills.ts';
import { BALANCE } from '../../config/balance.ts';
import type { InventoryFilter } from './context.ts';
import { ITEMS } from '../../data/items.ts';
import { generatePortraitSvg } from '../../render/sprites.ts';
import { equipGear, unequipGear, useConsumableOutsideBattle } from '../../systems/progression.ts';

const ITEMS_RECORD: Record<string, ItemDef> = ITEMS;
const SKILLS_RECORD: Record<string, SkillDef> = SKILLS;

export function renderInventoryTab(host: MenuTabHost, state: GameState): void {
  const member = selectedMember(host, state);
  const typeLabels: Record<ItemDef['type'], string> = {
    consumable: t('ui.elixirs'),
    throwing: t('ui.hidden'),
    weapon: t('ui.weapons'),
    armor: t('ui.armour'),
    manual: t('ui.manuals'),
    key: t('ui.key'),
    book: t('ui.books'),
  };
  const memberSkillIds = new Set((member.skills || []).map((s) => s.id));

  const formatGearBonuses = (def: WeaponItem | ArmorItem): string => {
    const parts: string[] = [];
    if (def.atkBonus) parts.push(`${t('ui.atk_2')} ${def.atkBonus > 0 ? '+' : ''}${def.atkBonus}`);
    if (def.defBonus) parts.push(`${t('ui.def_2')} ${def.defBonus > 0 ? '+' : ''}${def.defBonus}`);
    if (def.spdBonus) parts.push(`${t('ui.spd')} ${def.spdBonus > 0 ? '+' : ''}${def.spdBonus}`);
    return parts.join(' · ');
  };

  const buildGearTraitLine = (def: WeaponItem | ArmorItem): { traitLine: string; isSynergyMatch: boolean } => {
    if (def.type === 'weapon' && def.synergySkillIds && def.synergySkillIds.length > 0) {
      const pct = Math.round(((def.synergyMultiplier ?? BALANCE.combat.weaponSynergyDefaultMultiplier) - 1) * 100);
      const skills = def.synergySkillIds
        .map((skId) => (SKILLS_RECORD[skId] ? t(SKILLS_RECORD[skId].name) : skId))
        .join(' / ');
      const isMatch = def.synergySkillIds.some((skId) => memberSkillIds.has(skId));
      const key = isMatch ? 'ui.matches_your_arts_pct_skills' : 'ui.signature_synergy_pct_skills';
      return {
        traitLine: `<div class="item-trait">${t(key, { pct, skills })}</div>`,
        isSynergyMatch: isMatch,
      };
    }
    if (def.type === 'armor' && def.reflectRatio && def.reflectRatio > 0) {
      return {
        traitLine: `<div class="item-trait">${t('ui.armour_effect_reflects_pct_of_damage_taken', { pct: Math.round(def.reflectRatio * 100) })}</div>`,
        isSynergyMatch: false,
      };
    }
    return { traitLine: '', isSynergyMatch: false };
  };

  const buildGearDeltaRow = (candidate: WeaponItem | ArmorItem, current: WeaponItem | ArmorItem): string => {
    const specs: { label: string; delta: number }[] = [
      { label: t('ui.atk_2'), delta: (candidate.atkBonus || 0) - (current.atkBonus || 0) },
      { label: t('ui.def_2'), delta: (candidate.defBonus || 0) - (current.defBonus || 0) },
      { label: t('ui.spd'), delta: (candidate.spdBonus || 0) - (current.spdBonus || 0) },
    ];
    const spans = specs
      .filter((s) => s.delta !== 0)
      .map((s) => {
        const cls = s.delta > 0 ? 'delta-pos' : 'delta-neg';
        const sign = s.delta > 0 ? '+' : '';
        return `<span class="${cls}">${s.label} ${sign}${s.delta}</span>`;
      });
    if (spans.length === 0) {
      return `<div class="gear-delta-row"><span class="delta-zero">${t('ui.same_stats')}</span></div>`;
    }
    return `<div class="gear-delta-row">${spans.join('')}</div>`;
  };

  const listHtml = state.party
    .map((m) => {
      const wDef = m.equippedWeapon ? ITEMS_RECORD[m.equippedWeapon] : null;
      const aDef = m.equippedArmor ? ITEMS_RECORD[m.equippedArmor] : null;
      const gearNames = [wDef ? t(wDef.name) : '', aDef ? t(aDef.name) : ''].filter(Boolean);
      const gearSummary = gearNames.length > 0 ? gearNames.join(' · ') : t('ui.unequipped');
      const poisonBadge = (m.poisonLevel || 0) > 0
        ? ` <span class="poison-badge">${t('ui.poison_n', { n: m.poisonLevel })}</span>`
        : '';
      return `<button type="button" class="list-item-btn ${m.id === member.id ? 'selected' : ''}" data-member="${m.id}">
        <div class="portrait-frame sm">${generatePortraitSvg(m.portrait, m.name)}</div>
        <div style="min-width:0">
          <div style="font-weight:700;color:var(--gold-bright)">${escapeHtml(t(m.name))}${poisonBadge}</div>
          <div class="list-item-sub">${t('ui.hp')} ${m.hp}/${m.maxHp}</div>
          <div class="list-item-sub">${t('ui.mp')} ${m.mp}/${m.maxMp}</div>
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
    const slotLabel = slot === 'weapon' ? t('ui.weapons') : t('ui.armour');
    if (!def) {
      const emptyLabel = slot === 'weapon' ? t('ui.no_weapon_equipped_2') : t('ui.no_armour_equipped_2');
      return `<div class="item-card equipped-slot-empty">
        <div class="item-card-top">
          <span class="item-name" style="color:var(--muted-text)">${emptyLabel}</span>
          <span class="item-tag">${slotLabel}</span>
        </div>
        <div class="item-desc">${t('ui.none')}</div>
      </div>`;
    }
    const bonuses = formatGearBonuses(def);
    const { traitLine, isSynergyMatch } = buildGearTraitLine(def);
    const synergyBadge = isSynergyMatch
      ? ` <span class="item-tag synergy-match-badge">${t('ui.synergy')}</span>`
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
        <button type="button" class="wuxia-btn sm ghost" data-unequip="${slot}">${t('ui.unequip')}</button>
      </div>
    </div>`;
  };

  // Exclude manuals (managed in 武功修炼) and Heavenly Books (managed in 天书图鉴)
  const backpackEntries = state.inventory.filter((entry) => {
    const def = ITEMS_RECORD[entry.id];
    return def && def.type !== 'manual' && def.type !== 'book';
  });

  const filterTabs: { id: InventoryFilter; label: string; match: (tp: ItemDef['type']) => boolean }[] = [
    { id: 'all', label: t('ui.all'), match: () => true },
    { id: 'consumable', label: t('ui.elixirs'), match: (tp) => tp === 'consumable' },
    { id: 'gear', label: t('ui.equip'), match: (tp) => tp === 'weapon' || tp === 'armor' },
    { id: 'throwing', label: t('ui.hidden'), match: (tp) => tp === 'throwing' },
    { id: 'key', label: t('ui.key'), match: (tp) => tp === 'key' },
  ];

  const activeFilter = filterTabs.find((f) => f.id === host.inventoryFilter) || filterTabs[0];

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
        actionBtn = `<button type="button" class="wuxia-btn sm primary" data-use="${def.id}">${t('ui.use')}</button>`;
      } else if (def.type === 'weapon' || def.type === 'armor') {
        const curGear = def.type === 'weapon' ? equippedWeaponDef : equippedArmorDef;
        const btnLabel = curGear
          ? t('ui.replace_name', { name: t(curGear.name) })
          : t('ui.equip');
        actionBtn = `<button type="button" class="wuxia-btn sm" data-equip="${def.id}">${btnLabel}</button>`;
        if (curGear) {
          deltaHtml = buildGearDeltaRow(def, curGear);
        }
        const trait = buildGearTraitLine(def);
        traitLine = trait.traitLine;
        if (trait.isSynergyMatch) {
          synergyBadge = ` <span class="item-tag synergy-match-badge">${t('ui.synergy')}</span>`;
          highlightClass = ' cultivating';
        }
      }
      return `<div class="item-card${highlightClass}">
        <div class="item-card-top">
          <span class="item-name">${t(def.name)}${synergyBadge}</span>
          <span class="item-tag">${typeLabels[def.type] || t('ui.misc')} ×${entry.qty}</span>
        </div>
        <div class="item-desc">${t(def.description)}</div>
        ${deltaHtml}
        ${traitLine}
        ${actionBtn ? `<div style="margin-top:auto;padding-top:4px">${actionBtn}</div>` : ''}
      </div>`;
    })
    .join('');

  const emptyText = backpackEntries.length === 0 ? t('ui.your_bag_is_empty') : t('ui.no_items_in_this_category');
  const memberMetaHtml = `${t('ui.hp')} ${member.hp}/${member.maxHp} · ${t('ui.mp')} ${member.mp}/${member.maxMp}${(member.poisonLevel || 0) > 0 ? ` · <span class="poison-badge">${t('ui.poison_n', { n: member.poisonLevel })}</span>` : ''} · ${t('ui.silver_n_4', { n: state.silver })}`;
  const equippedGearPanelHtml =
    activeFilter.id === 'gear'
      ? `<div class="panel-card">
          <div class="panel-title panel-title-row">
            <span>${t('ui.name_equipped_gear', { name: t(member.name) })}</span>
            <span class="panel-title-meta">${memberMetaHtml}</span>
          </div>
          <div class="item-grid">${renderEquippedSlot('weapon')}${renderEquippedSlot('armor')}</div>
        </div>`
      : '';

  host.body.innerHTML = `
    <div class="menu-split">
      <div class="list-col">${listHtml}</div>
      <div>
        <div class="inv-filter-bar">${filterBarHtml}</div>
        ${equippedGearPanelHtml}
        <div class="panel-card">
          <div class="panel-title panel-title-row">
            <span>${t('ui.backpack_items')}</span>
            ${activeFilter.id !== 'gear' ? `<span class="panel-title-meta">${memberMetaHtml}</span>` : ''}
          </div>
          <div class="item-grid">${cards || `<div class="hint-text">${emptyText}</div>`}</div>
        </div>
      </div>
    </div>
  `;

  host.body.querySelectorAll<HTMLElement>('[data-member]').forEach((el) => {
    el.addEventListener('click', () => {
      if (el.dataset.member) host.selectedMemberId = el.dataset.member;
      host.render();
    });
  });

  host.body.querySelectorAll<HTMLButtonElement>('[data-unequip]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slot = btn.dataset.unequip === 'armor' ? 'armor' : 'weapon';
      const res = unequipGear(state, selectedMember(host, state), slot);
      host.cb.showToast(res.ok ? res.message || '' : res.reason);
      host.cb.onRefresh?.();
      host.render();
    });
  });

  host.body.querySelectorAll<HTMLButtonElement>('[data-inv-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.invFilter as InventoryFilter | undefined;
      if (!next) return;
      host.inventoryFilter = next;
      host.render();
    });
  });

  host.body.querySelectorAll<HTMLButtonElement>('[data-use]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = useConsumableOutsideBattle(state, selectedMember(host, state), btn.dataset.use || '');
      host.cb.showToast(res.ok ? res.message || '' : res.reason);
      host.cb.onRefresh?.();
      host.render();
    });
  });

  host.body.querySelectorAll<HTMLButtonElement>('[data-equip]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = equipGear(state, selectedMember(host, state), btn.dataset.equip || '');
      host.cb.showToast(res.ok ? res.message || '' : res.reason);
      host.cb.onRefresh?.();
      host.render();
    });
  });
}
