import type { GameState } from '../types.ts';
import { getMoralityRoute } from '../systems/quest.ts';
import { t } from '../i18n/index.ts';

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function wrapCjkClauses(html: string): string {
  if (!html.includes('，')) return html;
  return html.replace(/((?:<strong>[\s\S]*?<\/strong>|[^，])+，?)/g, '<span class="ending-clause">$1</span>');
}

export function renderEndingSummaryHtml(state: GameState): string {
  const hero = state.party[0];
  const route = getMoralityRoute(state.morality);
  const moralLabel =
    route === 'righteous' ? t('ui.grand_hero_of_the_righteous_path') : route === 'evil' ? t('ui.unrivaled_overlord_of_the_sinister_path') : t('ui.carefree_wanderer_of_the_jianghu');
  const epilogue =
    route === 'righteous'
      ? t('ui.you_vanquished_the_sinister_apex_and_safegua')
      : route === 'evil'
        ? t('ui.you_broke_the_righteous_siege_single_handedl')
        : t('ui.unbound_by_righteous_or_sinister_sects_you_l');

  const safeName = escapeHtml(t(state.playerName));
  const leadHtml = wrapCjkClauses(
    t('ui.young_hero_name_braved_countless_trials_gath', { name: safeName })
  );

  return `
    <p class="ending-lead">${leadHtml}</p>
    <div class="ending-record">
      <div class="ending-honor-row">
        <span class="ending-honor-label">${t('ui.jianghu_title')}</span>
        <strong class="ending-honor-title">${moralLabel}</strong>
        <span class="ending-moral-pill ${route}">${t('ui.moral_n', { n: state.morality })}</span>
      </div>
      <div class="ending-stats-grid">
        <div class="ending-stat-cell">
          <span class="k">${t('ui.final_level')}</span>
          <strong class="v">Lv.${hero.level}</strong>
        </div>
        <div class="ending-stat-cell">
          <span class="k">${t('ui.companions')}</span>
          <strong class="v">${state.party.length}</strong>
        </div>
        <div class="ending-stat-cell">
          <span class="k">${t('ui.silver')}</span>
          <strong class="v">${t('ui.silver_2', { silver: state.silver })}</strong>
        </div>
      </div>
    </div>
    <p class="ending-epilogue ${route}">${wrapCjkClauses(epilogue)}</p>
    <div class="ending-finale">
      <p class="ending-couplet">${t('ui.the_fourteen_heavenly_books_resonate_as_one')}</p>
      <p class="ending-closing">${t('ui.the_gate_of_time_opens_and_your_legend_shall')}</p>
    </div>
  `;
}
