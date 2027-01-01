import type { MenuTabHost } from './context.ts';
import { selectedMember } from './context.ts';
import { escapeHtml } from '../html.ts';
import { t } from '../../i18n/index.ts';
import type { GameState } from '../../types.ts';
import { ITEMS } from '../../data/items.ts';
import type { ItemDef } from '../../types.ts';
import { ALIGNMENTS, MAX_LEVEL } from '../../core/constants.ts';
import { BALANCE } from '../../config/balance.ts';
import { generatePortraitSvg } from '../../render/sprites.ts';
import { getEffectiveStats, dismissCompanion, expForNextLevel } from '../../systems/progression.ts';
import { getMoralityRoute } from '../../systems/quest.ts';

const ITEMS_RECORD: Record<string, ItemDef> = ITEMS;

export function renderPartyTab(host: MenuTabHost, state: GameState): void {
  const member = selectedMember(host, state);
  const eff = getEffectiveStats(member, state.party);
  const listHtml = state.party
    .map(
      (m) => {
        const poisonBadge = (m.poisonLevel || 0) > 0
          ? ` <span class="poison-badge">${t('ui.poison_n', { n: m.poisonLevel })}</span>`
          : '';
        return `<button type="button" class="list-item-btn ${m.id === member.id ? 'selected' : ''}" data-member="${m.id}">
          <div class="portrait-frame sm">${generatePortraitSvg(m.portrait, m.name)}</div>
          <div>
            <div style="font-weight:700;color:var(--gold-bright)">${escapeHtml(t(m.name))}${poisonBadge}</div>
            <div class="list-item-sub">Lv.${m.level} · ${t('ui.hp')} ${m.hp}/${m.maxHp}</div>
          </div>
        </button>`;
      }
    )
    .join('');

  const auraLine =
    member.passiveAura === 'wuxue_encyclopedia'
      ? `<div class="aptitude-note">${t('ui.passive_aura_living_dictionary_of_martial_ar')}</div>`
      : eff.wuxueAura
        ? `<div class="aptitude-note">${t('ui.buffed_by_wang_yuyan_s_living_dictionary_aur')}</div>`
        : '';
  const hasYangLongBond =
    (member.id === 'yang_guo' || member.id === 'xiao_longnv') &&
    state.party.some((m) => m.id === 'yang_guo') &&
    state.party.some((m) => m.id === 'xiao_longnv');
  const coupleLine = hasYangLongBond
    ? `<div class="aptitude-note">${t('ui.party_bond_twin_swords_synergy_when_yang_guo', {
        pct: Math.round((BALANCE.combat.yangLongSynergyMultiplier - 1) * 100),
      })}</div>`
    : '';

  const weaponName = member.equippedWeapon && ITEMS_RECORD[member.equippedWeapon] ? t(ITEMS_RECORD[member.equippedWeapon].name) : t('ui.none');
  const armorName = member.equippedArmor && ITEMS_RECORD[member.equippedArmor] ? t(ITEMS_RECORD[member.equippedArmor].name) : t('ui.none');
  const manualName = member.equippedManual && ITEMS_RECORD[member.equippedManual] ? t(ITEMS_RECORD[member.equippedManual].name) : t('ui.none_2');
  const expLabel =
    member.level >= MAX_LEVEL
      ? t('ui.max')
      : t('ui.exp_exp_next', { exp: member.exp, next: expForNextLevel(member.level) });
  const route = getMoralityRoute(state.morality);
  const routeLabel = route === 'righteous' ? t('ui.righteous') : route === 'evil' ? t('ui.sinister') : t('ui.neutral');

  host.body.innerHTML = `
    <div class="party-meta-bar">
      <span>${t('ui.morality_n_route', { n: state.morality, route: routeLabel })}</span>
      <span>${t('ui.silver_n_3', { n: state.silver })}</span>
      <span>${t('ui.heavenly_books_n_14', { n: (state.collectedBooks || []).length })}</span>
    </div>
    <div class="menu-split">
      <div class="list-col">${listHtml}</div>
      <div>
        <div class="panel-card">
          <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-bottom:12px">
            <div class="portrait-frame md">${generatePortraitSvg(member.portrait, member.name)}</div>
            <div style="flex:1;min-width:160px">
              <div style="font-size:20px;font-weight:700;color:var(--gold-bright)">${escapeHtml(t(member.name))} <span class="item-tag">${t(member.title || 'ui.wanderer')}</span>${(member.poisonLevel || 0) > 0 ? ` <span class="item-tag poison-badge">${t('ui.poison_n', { n: member.poisonLevel })}</span>` : ''}</div>
              <div class="party-meta-line">
                ${t('ui.lv_lv_exp_internal_energy_align', { lv: member.level, exp: expLabel, align: t(ALIGNMENTS[member.alignment]?.label || 'align.neutral.label') })}
              </div>
              <div class="party-gear-line">
                ${t('ui.weapon_w_armour_a_training_m', { w: weaponName, a: armorName, m: manualName })}
              </div>
            </div>
            ${!member.isHero ? `<button type="button" class="wuxia-btn sm danger" id="btn-dismiss-member">${t('ui.dismiss')}</button>` : ''}
          </div>
          <div class="stat-grid">
            <div class="stat-chip"><span class="k">${t('ui.hp')}</span><span class="v">${member.hp}/${member.maxHp}</span></div>
            <div class="stat-chip"><span class="k">${t('ui.mp')}</span><span class="v">${member.mp}/${member.maxMp}</span></div>
            <div class="stat-chip"><span class="k">${t('ui.stamina')}</span><span class="v">${member.stamina}/${member.maxStamina}</span></div>
            <div class="stat-chip highlight"><span class="k">${t('ui.atk')}</span><span class="v">${eff.atk}</span></div>
            <div class="stat-chip highlight"><span class="k">${t('ui.def')}</span><span class="v">${eff.def}</span></div>
            <div class="stat-chip highlight"><span class="k">${t('ui.qinggong')}</span><span class="v">${eff.spd}</span></div>
            <div class="stat-chip"><span class="k">${t('ui.aptitude')}</span><span class="v">${member.aptitude}</span></div>
            <div class="stat-chip"><span class="k">${t('cat.fist.label')}</span><span class="v">${member.fist}</span></div>
            <div class="stat-chip"><span class="k">${t('cat.sword.label')}</span><span class="v">${member.sword}</span></div>
            <div class="stat-chip"><span class="k">${t('cat.blade.label')}</span><span class="v">${member.blade}</span></div>
            <div class="stat-chip"><span class="k">${t('cat.special.label')}</span><span class="v">${member.special}</span></div>
            <div class="stat-chip"><span class="k">${t('ui.medicine_poison')}</span><span class="v">${member.medical}/${member.poison}</span></div>
          </div>
          ${auraLine}${coupleLine}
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

  const dismissBtn = host.body.querySelector<HTMLButtonElement>('#btn-dismiss-member');
  if (dismissBtn) {
    dismissBtn.addEventListener('click', () => {
      const res = dismissCompanion(state, member.id);
      if (res.ok) {
        host.cb.showToast(t('ui.name_has_left_the_party', { name: t(member.name) }));
        host.selectedMemberId = state.party[0].id;
        if (res.followed && res.followText) {
          host.cb.showToast(t('ui.name_has_left_the_party', { name: t(res.followed.name) }));
          host.close();
          host.cb.showDialogue({
            speaker: res.followed.name,
            role: res.followed.title || '',
            portrait: res.followed.portrait,
            text: t(res.followText),
            choices: null,
            onAdvance: null,
          });
          return;
        }
        host.render();
      }
    });
  }
}
