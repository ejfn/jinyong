import type { MenuTabHost } from './context.ts';
import { selectedMember } from './context.ts';
import { escapeHtml } from '../html.ts';
import { t } from '../../i18n/index.ts';
import type { GameState, ItemDef, SkillDef } from '../../types.ts';
import { ITEMS } from '../../data/items.ts';
import { SKILLS, getSkillPowerAtLevel, getSkillHealAtLevel } from '../../data/skills.ts';
import { SKILL_CATEGORIES, ALIGNMENTS, MAX_SKILL_LEVEL, ZUOYOU_HUBO_MAX_APTITUDE } from '../../core/constants.ts';
import { BALANCE, getSkillExpForNextLevel, getZuoyouHuboTriggerRateForLevel } from '../../config/balance.ts';
import { generatePortraitSvg } from '../../render/sprites.ts';
import { getSortedLearnedSkills, canEquipManual, equipManual } from '../../systems/progression.ts';

const ITEMS_RECORD: Record<string, ItemDef> = ITEMS;
const SKILLS_RECORD: Record<string, SkillDef> = SKILLS;

export function renderMartialTab(host: MenuTabHost, state: GameState): void {
  const member = selectedMember(host, state);
  const listHtml = state.party
    .map(
      (m) => `<button type="button" class="list-item-btn ${m.id === member.id ? 'selected' : ''}" data-member="${m.id}">
        <div class="portrait-frame sm">${generatePortraitSvg(m.portrait, m.name)}</div>
        <div>
          <div style="font-weight:700;color:var(--gold-bright)">${escapeHtml(t(m.name))}</div>
          <div class="list-item-sub">${t('ui.aptitude_n', { n: m.aptitude })}</div>
        </div>
      </button>`
    )
    .join('');

  const learnedHtml = getSortedLearnedSkills(state, member)
    .map(({ entry, status }) => {
      const sk = SKILLS_RECORD[entry.id];
      if (!sk) return '';
      const pwr =
        sk.category === 'medical'
          ? t('ui.heal_n', { n: getSkillHealAtLevel(sk, entry.level) })
          : sk.passive
            ? t('ui.passive_double_strike', { pct: Math.round(getZuoyouHuboTriggerRateForLevel(entry.level) * 100) })
            : t('ui.power_n', { n: getSkillPowerAtLevel(sk, entry.level) });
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
          badgeHtml = `<span class="item-tag cultivating-badge">${t('ui.training')}</span>`;
          progressHtml = `<div class="item-desc cultivating-progress">${t(
            'ui.active_manual_manual_exp_exp_need_remain_to',
            { manual: t(status.manualName), exp: curExp, need: needExp, remain: remainExp }
          )}</div>`;
          break;
        case 'maxed':
          badgeHtml = `<span class="item-tag maxed-badge">${t('ui.max')}</span>`;
          progressHtml = `<div class="item-desc maxed-progress">${t('ui.mastered_max_lv')}</div>`;
          break;
        case 'ready':
          badgeHtml = `<span class="item-tag">${t('ui.trainable')}</span>`;
          progressHtml = `<div class="item-desc">${t(
            'ui.manual_manual_in_bag_exp_exp_need_remain_to',
            { manual: t(status.manualName), exp: curExp, need: needExp, remain: remainExp }
          )}</div>`;
          actionHtml = `<button type="button" class="wuxia-btn sm primary" data-train="${status.manualId}">${t('ui.set_manual')}</button>`;
          break;
        case 'missing_manual':
          badgeHtml = `<span class="item-tag muted-badge">${t('ui.missing_manual')}</span>`;
          progressHtml = `<div class="item-desc status-muted">${t(
            'ui.missing_manual_manual_acquire_to_train_exp_n',
            { manual: t(status.manualName), exp: curExp, need: needExp }
          )}</div>`;
          break;
        case 'aptitude_blocked':
          badgeHtml = `<span class="item-tag warn-badge">${t('ui.locked')}</span>`;
          progressHtml = `<div class="item-desc status-warn">${t('ui.cannot_train_manual_reason', {
            manual: t(status.manualName),
            reason: status.reason,
          })}</div>`;
          break;
        case 'innate_only':
          badgeHtml = `<span class="item-tag muted-badge">${
            status.scope === 'sect' ? t('ui.sect_innate') : t('ui.character_innate')
          }</span>`;
          progressHtml = `<div class="item-desc status-muted">${
            status.scope === 'sect'
              ? t('ui.sect_innate_art_cannot_be_trained_via_manual')
              : t('ui.character_innate_art_cannot_be_trained_via_m')
          }</div>`;
          break;
      }
      return `<div class="item-card${isCultivating ? ' cultivating' : isMaxed ? ' maxed' : ''}">
        <div class="item-card-top">
          <span class="item-name">${t(sk.name)}${badgeHtml ? ` ${badgeHtml}` : ''}</span>
          <span class="item-tag">Lv.${entry.level}/10 · ${t(SKILL_CATEGORIES[sk.category]?.label || '')}</span>
        </div>
        <div class="item-desc">${t('ui.pwr_mp_mp_align', { pwr, mp: sk.mpCost, align: t(ALIGNMENTS[sk.alignment]?.label || 'align.neutral.label') })}</div>
        ${progressHtml}
        <div class="item-desc">${t(sk.description)}</div>
        ${actionHtml}
      </div>`;
    })
    .join('');

  const learnedSkillIds = new Set((member.skills || []).map((s) => s.id));
  const allBagManuals = state.inventory.filter((i) => ITEMS_RECORD[i.id]?.type === 'manual');
  const manuals = allBagManuals.filter((i) => {
    const m = ITEMS_RECORD[i.id];
    return m?.type === 'manual' && !learnedSkillIds.has(m.skillId);
  });
  const manualsHtml = manuals
    .map((entry) => {
      const m = ITEMS_RECORD[entry.id];
      if (!m || m.type !== 'manual') return '';
      const sk = SKILLS_RECORD[m.skillId];
      const equipCheck = canEquipManual(member, m.id);
      const needExp = getSkillExpForNextLevel(1, sk?.tier ?? 'common');
      const manualProgressHtml = `<div class="item-desc">${t('ui.unlearned_lv_1_2_needs_need_exp', {
        need: needExp,
      })}</div>`;
      const statusTag = !equipCheck.ok
        ? `<span class="item-tag warn-badge">${t('ui.locked')}</span>`
        : `<span class="item-tag">${t('ui.trainable')}</span>`;
      const blockedHint = !equipCheck.ok
        ? `<div class="item-desc status-warn">${t('ui.cannot_train_reason', { reason: equipCheck.reason })}</div>`
        : '';
      const btnDisabled = !equipCheck.ok;
      const btnLabel = !equipCheck.ok ? equipCheck.reason : t('ui.set_manual');
      return `<div class="item-card">
        <div class="item-card-top">
          <span class="item-name">${escapeHtml(t(m.name))}</span>
          ${statusTag}
        </div>
        ${manualProgressHtml}
        ${blockedHint}
        <div class="item-desc">${t(m.description)}</div>
        <button type="button" class="wuxia-btn sm ${btnDisabled ? 'ghost' : 'primary'}" data-train="${m.id}" ${btnDisabled ? 'disabled' : ''}>
          ${btnLabel}
        </button>
      </div>`;
    })
    .join('');
  const emptyManualsHint =
    allBagManuals.length > 0
      ? t('ui.all_bag_manuals_learned')
      : t('ui.no_manuals_yet_find_them_in_chests_sects_or');

  host.body.innerHTML = `
    <div class="menu-split">
      <div class="list-col">${listHtml}</div>
      <div>
        <div class="panel-card">
          <div class="panel-title">${t('ui.name_mastered_arts', { name: t(member.name) })}</div>
          <div class="item-grid">${learnedHtml}</div>
        </div>
        <div class="panel-card">
          <div class="panel-title">${t('ui.bag_manuals_gain_exp_automatically_on_battle')}</div>
          <div class="item-grid">${manualsHtml || `<div class="hint-text">${emptyManualsHint}</div>`}</div>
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

  host.body.querySelectorAll<HTMLButtonElement>('[data-train]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = equipManual(member, btn.dataset.train || null);
      host.cb.showToast(res.ok ? res.message || '' : res.reason);
      host.render();
    });
  });
}
