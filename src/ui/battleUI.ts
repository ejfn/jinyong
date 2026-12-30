import type { BattlePhase, BattleResult, BattleState, BattleUnit, ItemDef, SkillDef } from '../types.ts';
import { ALIGNMENTS } from '../core/constants.ts';
import { SKILLS, getSkillPowerAtLevel, getSkillHealAtLevel } from '../data/skills.ts';
import { ITEMS } from '../data/items.ts';
import { getActiveUnit, getBattleHintLines, getDefaultBattleSkillId, getLivingUnits } from '../systems/battle.ts';
import { getEffectiveStats, getZuoyouHuboTriggerChance } from '../systems/progression.ts';
import { generatePortraitSvg } from '../render/sprites.ts';
import { byId } from './dom.ts';
import { escapeHtml } from './html.ts';
import { t } from '../i18n/index.ts';

const SKILLS_RECORD: Record<string, SkillDef> = SKILLS;
const ITEMS_RECORD: Record<string, ItemDef> = ITEMS;

export type BattleUIHandlers = {
  onPhaseSelect: (phase: BattlePhase) => void;
  onSkillPick: (skillId: string) => void;
  onItemPick: (itemId: string) => void;
  onRest: () => void;
  onToggleAuto: () => void;
  onRetreat: () => void;
  onRequestRender: () => void;
  onFocusUnit?: (unit: BattleUnit | null) => void;
  onSkipHold?: () => void;
};

export class BattleUI {
  handlers: BattleUIHandlers;
  hud: HTMLElement;
  nameEl: HTMLElement;
  turnInfoEl: HTMLElement;
  orderEl: HTMLElement;
  unitCardEl: HTMLElement;
  popoverEl: HTMLElement;
  hintEl: HTMLElement;
  btnMove: HTMLButtonElement;
  btnSkill: HTMLButtonElement;
  btnItem: HTMLButtonElement;
  btnRest: HTMLButtonElement;
  btnAuto: HTMLButtonElement;
  btnRetreat: HTMLButtonElement;
  popoverMode: 'skills' | 'items' | null;
  inspectedUnitUid: string | null;
  lastHintKey: string;

  constructor(handlers: BattleUIHandlers) {
    this.handlers = handlers;
    this.hud = byId('battle-hud');
    this.nameEl = byId('battle-name');
    this.turnInfoEl = byId('battle-turn-info');
    this.orderEl = byId('battle-turn-order');
    this.unitCardEl = byId('battle-unit-card');
    this.popoverEl = byId('battle-popover');
    this.hintEl = byId('battle-phase-hint');

    this.btnMove = byId<HTMLButtonElement>('b-btn-move');
    this.btnSkill = byId<HTMLButtonElement>('b-btn-skill');
    this.btnItem = byId<HTMLButtonElement>('b-btn-item');
    this.btnRest = byId<HTMLButtonElement>('b-btn-rest');
    this.btnAuto = byId<HTMLButtonElement>('b-btn-auto');
    this.btnRetreat = byId<HTMLButtonElement>('b-btn-retreat');

    this.popoverMode = null;
    this.inspectedUnitUid = null;
    this.lastHintKey = '';

    this.btnMove.addEventListener('click', () => {
      this.closePopover();
      this.handlers.onPhaseSelect('move');
    });
    this.btnSkill.addEventListener('click', () => {
      if (this.popoverMode === 'skills') {
        this.closePopover();
      } else {
        this.popoverMode = 'skills';
        this.handlers.onRequestRender();
      }
    });
    this.btnItem.addEventListener('click', () => {
      if (this.popoverMode === 'items') {
        this.closePopover();
      } else {
        this.popoverMode = 'items';
        this.handlers.onRequestRender();
      }
    });
    this.btnRest.addEventListener('click', () => {
      this.closePopover();
      this.handlers.onRest();
    });
    this.btnAuto.addEventListener('click', () => {
      this.closePopover();
      this.handlers.onToggleAuto();
    });
    this.btnRetreat.addEventListener('click', () => {
      this.closePopover();
      this.handlers.onRetreat();
    });
    this.hintEl.addEventListener('click', () => {
      this.handlers.onSkipHold?.();
    });
  }

  show(): void {
    this.hud.classList.remove('hidden');
  }

  hide(): void {
    this.closePopover();
    this.clearInspection();
    this.lastHintKey = '';
    this.hud.classList.add('hidden');
  }

  closePopover(): void {
    this.popoverMode = null;
    this.popoverEl.classList.add('hidden');
    this.popoverEl.innerHTML = '';
  }

  clearInspection(): void {
    this.inspectedUnitUid = null;
  }

  inspectUnit(uid: string | null, battle: BattleState): void {
    if (!uid) {
      this.clearInspection();
      this.handlers.onFocusUnit?.(null);
      this.render(battle);
      return;
    }
    const unit = battle.units.find((u) => u.uid === uid && u.hp > 0) || null;
    if (!unit) {
      this.clearInspection();
      this.handlers.onFocusUnit?.(null);
      this.render(battle);
      return;
    }
    this.inspectedUnitUid = unit.uid;
    this.handlers.onFocusUnit?.(unit);
    this.render(battle);
  }

  render(battle: BattleState | null, hoveredUnit: BattleUnit | null = null): void {
    if (!battle) return;
    this.nameEl.textContent = t(battle.def.name);
    this.turnInfoEl.textContent = t('ui.turn_n', { n: battle.round });

    const inspectedUnit = this.inspectedUnitUid
      ? battle.units.find((u) => u.uid === this.inspectedUnitUid && u.hp > 0) || null
      : null;
    if (this.inspectedUnitUid && !inspectedUnit) {
      this.inspectedUnitUid = null;
    }

    this.orderEl.innerHTML = battle.turnQueue
      .map((uid, idx) => {
        const u = battle.units.find((x) => x.uid === uid && x.hp > 0);
        if (!u) return '';
        const hpRatio = Math.max(0, Math.min(100, Math.round((u.hp / Math.max(1, u.maxHp)) * 100)));
        const isInspected = this.inspectedUnitUid === u.uid;
        return `<button type="button" class="turn-pill ${u.team} ${idx === 0 ? 'active' : ''} ${isInspected ? 'inspected' : ''}" data-turn-uid="${u.uid}" aria-pressed="${isInspected}">
          <span class="turn-pill-name">${t(u.name)}</span>
          <span class="turn-pill-hp"><span class="turn-pill-hp-fill ${u.team}" style="width:${hpRatio}%"></span></span>
        </button>`;
      })
      .join('');

    this.orderEl.querySelectorAll<HTMLButtonElement>('[data-turn-uid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.dataset.turnUid;
        if (!uid) return;
        if (this.inspectedUnitUid === uid) {
          this.inspectUnit(null, battle);
        } else {
          this.inspectUnit(uid, battle);
        }
      });
    });

    const active = getActiveUnit(battle);
    const showUnit = inspectedUnit || hoveredUnit || active;
    this.unitCardEl.classList.toggle('inspecting', Boolean(inspectedUnit));

    if (showUnit) {
      const teamUnits = getLivingUnits(battle, showUnit.team);
      const eff = getEffectiveStats(showUnit, teamUnits);
      const hpPct = Math.round((showUnit.hp / Math.max(1, showUnit.maxHp)) * 100);
      const mpPct = Math.round((showUnit.mp / Math.max(1, showUnit.maxMp)) * 100);
      const teamBadge =
        showUnit.team === 'enemy'
          ? `<span class="team-badge enemy">${t('ui.enemy')}</span>`
          : `<span class="team-badge ally">${t('ui.ally')}</span>`;
      const closeBtn = inspectedUnit
        ? `<button type="button" class="battle-unit-close" id="btn-battle-close-inspect" title="${t('ui.back_to_active')}">✕</button>`
        : '';
      const alignLabel = t(ALIGNMENTS[showUnit.alignment]?.label || 'align.neutral.label');
      const huboChance = getZuoyouHuboTriggerChance(showUnit);

      this.unitCardEl.innerHTML = `
        <div class="battle-unit-head">
          <div class="portrait-frame sm">${generatePortraitSvg(showUnit.portrait, showUnit.name)}</div>
          <div class="battle-unit-head-info">
            <div class="battle-unit-title-row">
              <span class="battle-unit-name">${t(showUnit.name)}</span>
              ${teamBadge}
              ${closeBtn}
            </div>
            <div class="battle-unit-sub">${t('ui.lv_lv_align_atk_atk_def_def_spd_spd', { lv: showUnit.level, align: alignLabel, atk: eff.atk, def: eff.def, spd: eff.spd })}</div>
          </div>
        </div>
        <div class="battle-unit-bars">
          <div class="battle-bar-group hp">
            <div class="battle-bar-row"><span>${t('ui.hp')}</span><span>${showUnit.hp}/${showUnit.maxHp}</span></div>
            <div class="bar-track"><div class="bar-fill hp" style="width:${hpPct}%"></div></div>
          </div>
          <div class="battle-bar-group mp">
            <div class="battle-bar-row"><span>${t('ui.mp')}</span><span>${showUnit.mp}/${showUnit.maxMp}</span></div>
            <div class="bar-track"><div class="bar-fill mp" style="width:${mpPct}%"></div></div>
          </div>
        </div>
        <div class="battle-unit-details">
          ${showUnit.poisonLevel > 0 ? `<div style="color:#6ee07e;margin-top:4px">${t('ui.poison_n', { n: showUnit.poisonLevel })}</div>` : ''}
          ${huboChance > 0 ? `<div style="color:#ffd166;margin-top:3px">${t('ui.left_right_combat_2x_strike', { pct: Math.round(huboChance * 100) })}</div>` : ''}
        </div>
      `;

      const closeEl = this.unitCardEl.querySelector<HTMLButtonElement>('#btn-battle-close-inspect');
      closeEl?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.inspectUnit(null, battle);
      });
    }

    const isPlayerTurn = Boolean(
      active &&
        active.team === 'ally' &&
        !battle.autoBattle &&
        battle.phase !== 'busy' &&
        battle.phase !== 'victory' &&
        battle.phase !== 'defeat'
    );
    this.btnMove.disabled = !isPlayerTurn || Boolean(active?.moved);
    this.btnSkill.disabled = !isPlayerTurn;
    this.btnItem.disabled = !isPlayerTurn;
    this.btnRest.disabled = !isPlayerTurn;
    this.btnAuto.classList.toggle('active', battle.autoBattle);
    this.btnAuto.textContent = battle.autoBattle ? t('ui.auto_2') : t('ui.auto');

    let promptLine: string | null = null;
    if (battle.phase === 'move' && isPlayerTurn && active) {
      promptLine = t('ui.name_choose_to_move_or_act', { name: t(active.name) });
    } else if (battle.phase === 'skill_target') {
      const sk = battle.selectedSkillId ? SKILLS_RECORD[battle.selectedSkillId] : undefined;
      promptLine = t('ui.select_target_for_name', { name: sk ? t(sk.name) : t('ui.arts') });
    } else if (battle.phase === 'item_target') {
      const it = battle.selectedItemId ? ITEMS_RECORD[battle.selectedItemId] : undefined;
      promptLine = t('ui.select_target_for_name', { name: it ? t(it.name) : t('ui.items') });
    }

    let lines = getBattleHintLines(battle.logs, promptLine);
    if (lines.length === 0) {
      lines = [
        battle.autoBattle
          ? t('ui.auto_battle_in_progress')
          : battle.phase === 'busy'
            ? t('ui.resolving_turn')
            : t('ui.enemy_acting'),
      ];
    }

    const hintKey = lines.join('\n');
    if (hintKey !== this.lastHintKey) {
      this.lastHintKey = hintKey;
      this.hintEl.innerHTML = lines
        .map((line, idx) => {
          const cls =
            idx === lines.length - 1
              ? ' latest'
              : idx === lines.length - 2
                ? ' recent'
                : '';
          return `<div class="battle-hint-line${cls}">${escapeHtml(line)}</div>`;
        })
        .join('');
      this.hintEl.scrollTop = this.hintEl.scrollHeight;
    }
    this.hintEl.classList.toggle('holding', battle.phase === 'busy');

    if (isPlayerTurn && active && this.popoverMode === 'skills') {
      this.renderSkillPopover(active, battle);
    } else if (isPlayerTurn && this.popoverMode === 'items') {
      this.renderItemPopover(battle);
    } else {
      this.popoverEl.classList.add('hidden');
    }
  }

  renderSkillPopover(active: BattleUnit, battle: BattleState): void {
    const highlightedSkillId = battle.selectedSkillId || getDefaultBattleSkillId(active);
    const opts = (active.skills || [])
      .map((entry) => {
        const sk = SKILLS_RECORD[entry.id];
        if (!sk || sk.passive) return '';
        const noMp = active.mp < sk.mpCost;
        const val =
          sk.category === 'medical'
            ? t('ui.heal_n', { n: getSkillHealAtLevel(sk, entry.level) })
            : t('ui.power_n', { n: getSkillPowerAtLevel(sk, entry.level) });
        const selected = highlightedSkillId === sk.id ? 'selected' : '';
        return `<button type="button" class="pop-opt ${selected}" data-skill="${sk.id}" ${noMp ? 'disabled' : ''}>
          <div class="t">${t(sk.name)} Lv.${entry.level}</div>
          <div>${t('ui.val_mp_mp_rng_range', { val, mp: sk.mpCost, range: sk.range })}</div>
        </button>`;
      })
      .join('');

    this.popoverEl.innerHTML = opts || `<div class="hint-text">${t('ui.no_martial_arts_available')}</div>`;
    this.popoverEl.classList.remove('hidden');

    this.popoverEl.querySelectorAll<HTMLButtonElement>('[data-skill]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.skill;
        if (!id) return;
        this.closePopover();
        this.handlers.onSkillPick(id);
      });
    });
  }

  renderItemPopover(battle: BattleState): void {
    const usable = battle.gameState.inventory.filter((i) => {
      const def = ITEMS_RECORD[i.id];
      return def && (def.type === 'consumable' || def.type === 'throwing');
    });

    const opts = usable
      .map((entry) => {
        const def = ITEMS_RECORD[entry.id];
        if (!def) return '';
        return `<button type="button" class="pop-opt" data-item="${def.id}">
          <div class="t">${t(def.name)} ×${entry.qty}</div>
          <div>${def.type === 'throwing' ? t('ui.hidden_weapon_rng_range_dmg_dmg', { range: def.range, dmg: def.damage }) : t(def.description)}</div>
        </button>`;
      })
      .join('');

    this.popoverEl.innerHTML = opts || `<div class="hint-text">${t('ui.no_usable_elixirs_or_hidden_weapons_in_bag')}</div>`;
    this.popoverEl.classList.remove('hidden');

    this.popoverEl.querySelectorAll<HTMLButtonElement>('[data-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.item;
        if (!id) return;
        this.closePopover();
        this.handlers.onItemPick(id);
      });
    });
  }
}

export function showBattleResultModal(result: BattleResult, onContinue: (res: BattleResult) => void): void {
  const screen = byId('battle-result-screen');
  const seal = byId('battle-result-seal');
  const title = byId('battle-result-title');
  const body = byId('battle-result-body');
  const btn = byId<HTMLButtonElement>('btn-battle-continue');

  if (result.outcome === 'victory') {
    seal.textContent = t('ui.win');
    title.textContent = t('ui.victory');
    const lines = [
      ...(result.rewards || []).map((r) => `<p style="color:var(--gold-bright)">• ${r}</p>`),
      ...(result.growth || []).map((g) => `<p style="color:#a8f0cd">▲ ${g}</p>`),
    ];
    body.innerHTML = lines.length > 0 ? lines.join('') : `<p>${t('ui.victory')}</p>`;
  } else {
    seal.textContent = t('ui.loss');
    title.textContent = t('ev.book_03_event.opt_6');
    body.innerHTML = `<p>${t('ui.victory_and_defeat_are_the_way_of_battle_the')}</p>`;
  }

  screen.classList.remove('hidden');
  btn.onclick = () => {
    screen.classList.add('hidden');
    onContinue(result);
  };
}
