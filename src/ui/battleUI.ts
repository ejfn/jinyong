import type { BattlePhase, BattleResult, BattleState, BattleUnit, ItemDef, SkillDef } from '../types.ts';
import { ALIGNMENTS } from '../core/constants.ts';
import { SKILLS, getSkillPowerAtLevel, getSkillHealAtLevel } from '../data/skills.ts';
import { ITEMS } from '../data/items.ts';
import { applyBossSingleHitCap, getActiveUnit, getDefaultBattleSkillId, getLivingUnits } from '../systems/battle.ts';
import { getEffectiveStats, hasZuoyouHubo } from '../systems/progression.ts';
import { generatePortraitSvg } from '../render/sprites.ts';
import { byId } from './dom.ts';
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
};

export class BattleUI {
  handlers: BattleUIHandlers;
  hud: HTMLElement;
  nameEl: HTMLElement;
  turnInfoEl: HTMLElement;
  orderEl: HTMLElement;
  unitCardEl: HTMLElement;
  logEl: HTMLElement;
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
  mobileExpanded: boolean;

  constructor(handlers: BattleUIHandlers) {
    this.handlers = handlers;
    this.hud = byId('battle-hud');
    this.nameEl = byId('battle-name');
    this.turnInfoEl = byId('battle-turn-info');
    this.orderEl = byId('battle-turn-order');
    this.unitCardEl = byId('battle-unit-card');
    this.logEl = byId('battle-log');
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
    this.mobileExpanded = false;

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
  }

  show(): void {
    this.hud.classList.remove('hidden');
  }

  hide(): void {
    this.closePopover();
    this.clearInspection();
    this.hud.classList.add('hidden');
  }

  closePopover(): void {
    this.popoverMode = null;
    this.popoverEl.classList.add('hidden');
    this.popoverEl.innerHTML = '';
  }

  clearInspection(): void {
    this.inspectedUnitUid = null;
    this.mobileExpanded = false;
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
    this.mobileExpanded = true;
    this.handlers.onFocusUnit?.(unit);
    this.render(battle);
  }

  render(battle: BattleState | null, hoveredUnit: BattleUnit | null = null): void {
    if (!battle) return;
    this.nameEl.textContent = t(battle.def.name);
    this.turnInfoEl.textContent = t('第 {n} 回合', { n: battle.round });

    const inspectedUnit = this.inspectedUnitUid
      ? battle.units.find((u) => u.uid === this.inspectedUnitUid && u.hp > 0) || null
      : null;
    if (this.inspectedUnitUid && !inspectedUnit) {
      this.inspectedUnitUid = null;
      this.mobileExpanded = false;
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
    const isExpanded = Boolean(inspectedUnit || this.mobileExpanded);
    this.unitCardEl.classList.toggle('expanded', isExpanded);
    this.unitCardEl.classList.toggle('inspecting', Boolean(inspectedUnit));

    if (showUnit) {
      const teamUnits = getLivingUnits(battle, showUnit.team);
      const eff = getEffectiveStats(showUnit, teamUnits);
      const hpPct = Math.round((showUnit.hp / Math.max(1, showUnit.maxHp)) * 100);
      const mpPct = Math.round((showUnit.mp / Math.max(1, showUnit.maxMp)) * 100);
      const teamBadge =
        showUnit.team === 'enemy'
          ? `<span class="team-badge enemy">${t('敌方')}</span>`
          : `<span class="team-badge ally">${t('我方')}</span>`;
      const closeBtn = inspectedUnit
        ? `<button type="button" class="battle-unit-close" id="btn-battle-close-inspect" title="${t('返回当前')}">✕</button>`
        : `<button type="button" class="battle-unit-toggle" id="btn-battle-toggle-card" aria-expanded="${isExpanded}">${isExpanded ? '▴' : '▾'}</button>`;
      const alignLabel = t(ALIGNMENTS[showUnit.alignment]?.label || '调和');
      const guardCapLine = showUnit.bossTier
        ? `<div class="battle-unit-cap">${t('宗师护体 · 单次上限 {n}（{tier}）', {
            n: applyBossSingleHitCap(showUnit, 999999, battle).dmg,
            tier: showUnit.bossTier,
          })}</div>`
        : '';
      const weaponName =
        showUnit.equippedWeapon && ITEMS_RECORD[showUnit.equippedWeapon]
          ? t(ITEMS_RECORD[showUnit.equippedWeapon].name)
          : '';
      const armorName =
        showUnit.equippedArmor && ITEMS_RECORD[showUnit.equippedArmor]
          ? t(ITEMS_RECORD[showUnit.equippedArmor].name)
          : '';
      const gearLine =
        weaponName || armorName
          ? `<div class="battle-unit-meta">${t('装备：{gear}', {
              gear: [weaponName, armorName].filter(Boolean).join(' · '),
            })}</div>`
          : '';
      const skillChips = (showUnit.skills || [])
        .map((entry) => {
          const sk = SKILLS_RECORD[entry.id];
          if (!sk) return '';
          if (sk.passive) {
            return `<span class="battle-skill-chip passive">${t(sk.name)}</span>`;
          }
          return `<span class="battle-skill-chip">${t(sk.name)} Lv.${entry.level} · ${t('射{r}', { r: sk.range })}</span>`;
        })
        .filter(Boolean)
        .join('');
      const skillsHtml = skillChips
        ? `<div class="battle-unit-skills">${skillChips}</div>`
        : '';

      this.unitCardEl.innerHTML = `
        <div class="battle-unit-head">
          <div class="portrait-frame sm">${generatePortraitSvg(showUnit.portrait, showUnit.name)}</div>
          <div class="battle-unit-head-info">
            <div class="battle-unit-title-row">
              <span class="battle-unit-name">${t(showUnit.name)}</span>
              ${teamBadge}
              ${closeBtn}
            </div>
            <div class="battle-unit-sub">${t('Lv.{lv} · {align} · 攻{atk} 防{def} 速{spd}', { lv: showUnit.level, align: alignLabel, atk: eff.atk, def: eff.def, spd: eff.spd })}</div>
          </div>
        </div>
        <div class="battle-unit-bars">
          <div class="battle-bar-group hp">
            <div class="battle-bar-row"><span>${t('气血')}</span><span>${showUnit.hp}/${showUnit.maxHp}</span></div>
            <div class="bar-track"><div class="bar-fill hp" style="width:${hpPct}%"></div></div>
          </div>
          <div class="battle-bar-group mp">
            <div class="battle-bar-row"><span>${t('内力')}</span><span>${showUnit.mp}/${showUnit.maxMp}</span></div>
            <div class="bar-track"><div class="bar-fill mp" style="width:${mpPct}%"></div></div>
          </div>
        </div>
        <div class="battle-unit-details">
          ${guardCapLine}
          ${gearLine}
          ${skillsHtml}
          ${showUnit.poisonLevel > 0 ? `<div style="color:#6ee07e;margin-top:4px">${t('中毒 {n}', { n: showUnit.poisonLevel })}</div>` : ''}
          ${hasZuoyouHubo(showUnit) ? `<div style="color:#ffd166;margin-top:3px">${t('✦ 左右互搏（双连击）')}</div>` : ''}
          ${eff.wuxueAura ? `<div style="color:#a8e6cf;margin-top:3px">${t('✦ 王语嫣光环 +15%')}</div>` : ''}
        </div>
      `;

      const closeEl = this.unitCardEl.querySelector<HTMLButtonElement>('#btn-battle-close-inspect');
      closeEl?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.inspectUnit(null, battle);
      });
      const toggleEl = this.unitCardEl.querySelector<HTMLButtonElement>('#btn-battle-toggle-card');
      toggleEl?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.mobileExpanded = !this.mobileExpanded;
        this.render(battle, hoveredUnit);
      });
    }

    this.logEl.innerHTML = battle.logs
      .slice(0, 8)
      .map((line) => `<div>${line}</div>`)
      .join('');

    const isPlayerTurn = Boolean(
      active &&
        active.team === 'ally' &&
        !battle.autoBattle &&
        battle.phase !== 'victory' &&
        battle.phase !== 'defeat'
    );
    this.btnMove.disabled = !isPlayerTurn || Boolean(active?.moved);
    this.btnSkill.disabled = !isPlayerTurn;
    this.btnItem.disabled = !isPlayerTurn;
    this.btnRest.disabled = !isPlayerTurn;
    this.btnAuto.classList.toggle('active', battle.autoBattle);
    this.btnAuto.textContent = battle.autoBattle ? t('托管中') : t('托管');

    if (battle.phase === 'move') {
      this.hintEl.textContent =
        isPlayerTurn && active ? t('{name}：选择移动或出招', { name: t(active.name) }) : t('敌方行动中…');
    } else if (battle.phase === 'skill_target') {
      const sk = battle.selectedSkillId ? SKILLS_RECORD[battle.selectedSkillId] : undefined;
      this.hintEl.textContent = t('选择「{name}」目标', { name: sk ? t(sk.name) : t('武功') });
    } else if (battle.phase === 'item_target') {
      const it = battle.selectedItemId ? ITEMS_RECORD[battle.selectedItemId] : undefined;
      this.hintEl.textContent = t('选择「{name}」目标', { name: it ? t(it.name) : t('物品') });
    } else {
      this.hintEl.textContent = battle.autoBattle ? t('自动托管战斗中…') : t('回合演算中…');
    }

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
            ? t('治疗 {n}', { n: getSkillHealAtLevel(sk, entry.level) })
            : t('威力 {n}', { n: getSkillPowerAtLevel(sk, entry.level) });
        const selected = highlightedSkillId === sk.id ? 'selected' : '';
        return `<button type="button" class="pop-opt ${selected}" data-skill="${sk.id}" ${noMp ? 'disabled' : ''}>
          <div class="t">${t(sk.name)} Lv.${entry.level}</div>
          <div>${t('{val} · 内力 {mp} · 射程 {range}', { val, mp: sk.mpCost, range: sk.range })}</div>
        </button>`;
      })
      .join('');

    this.popoverEl.innerHTML = opts || `<div class="hint-text">${t('无可用武功')}</div>`;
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
          <div>${def.type === 'throwing' ? t('暗器 射程{range} 伤{dmg}', { range: def.range, dmg: def.damage }) : t(def.description)}</div>
        </button>`;
      })
      .join('');

    this.popoverEl.innerHTML = opts || `<div class="hint-text">${t('背包中无战斗可用丹药或暗器')}</div>`;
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
    seal.textContent = t('胜');
    title.textContent = t('战斗胜利！');
    const lines = [
      `<p>${t('获得经验 <strong>+{exp}</strong> · 银两 <strong>+{silver}</strong>', { exp: result.exp, silver: result.silver })}</p>`,
      ...(result.rewards || []).map((r) => `<p style="color:var(--gold-bright)">• ${r}</p>`),
      ...(result.growth || []).map((g) => `<p style="color:#a8f0cd">▲ ${g}</p>`),
    ];
    body.innerHTML = lines.join('');
  } else {
    seal.textContent = t('败');
    title.textContent = t('暂避锋芒');
    body.innerHTML = `<p>${t('胜败乃兵家常事！全队已恢复五成气血内力，可去客栈休整或修炼秘籍后再战。')}</p>`;
  }

  screen.classList.remove('hidden');
  btn.onclick = () => {
    screen.classList.add('hidden');
    onContinue(result);
  };
}
