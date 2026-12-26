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
    route === 'righteous' ? t('一代正道大俠') : route === 'evil' ? t('縱橫邪道梟雄') : t('逍遙自在浪子');
  const epilogue =
    route === 'righteous'
      ? t('你力挫魔道絕頂、守護武林蒼生，正道群俠尊你為一代盟主。')
      : route === 'evil'
        ? t('你孤身破盡正道圍剿、獨步華山絕頂，天下武林無不聞風敬畏。')
        : t('你不拘正邪門戶，於群雄爭鋒間笑傲絕頂，留下逍遙不羈的傳說。');

  const safeName = escapeHtml(t(state.playerName));
  const leadHtml = wrapCjkClauses(
    t('少俠 <strong>{name}</strong> 歷經千難萬險，集齊十四部天書並在華山論劍力壓群雄！', { name: safeName })
  );

  return `
    <p class="ending-lead">${leadHtml}</p>
    <div class="ending-record">
      <div class="ending-honor-row">
        <span class="ending-honor-label">${t('江湖稱號')}</span>
        <strong class="ending-honor-title">${moralLabel}</strong>
        <span class="ending-moral-pill ${route}">${t('道德 {n}', { n: state.morality })}</span>
      </div>
      <div class="ending-stats-grid">
        <div class="ending-stat-cell">
          <span class="k">${t('最終等級')}</span>
          <strong class="v">Lv.${hero.level}</strong>
        </div>
        <div class="ending-stat-cell">
          <span class="k">${t('同伴人數')}</span>
          <strong class="v">${state.party.length}</strong>
        </div>
        <div class="ending-stat-cell">
          <span class="k">${t('結餘銀兩')}</span>
          <strong class="v">${t('{silver} 兩', { silver: state.silver })}</strong>
        </div>
      </div>
    </div>
    <p class="ending-epilogue ${route}">${wrapCjkClauses(epilogue)}</p>
    <div class="ending-finale">
      <p class="ending-couplet">${t('飛雪連天射白鹿，笑書神俠倚碧鴛')}</p>
      <p class="ending-closing">${t('時空之門開啟，而你的江湖傳說將永載武林史冊！')}</p>
    </div>
  `;
}
