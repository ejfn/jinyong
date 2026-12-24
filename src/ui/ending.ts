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
    route === 'righteous' ? t('一代正道大侠') : route === 'evil' ? t('纵横邪道枭雄') : t('逍遥自在浪子');
  const epilogue =
    route === 'righteous'
      ? t('你力挫魔道绝顶、守护武林苍生，正道群侠尊你为一代盟主。')
      : route === 'evil'
        ? t('你孤身破尽正道围剿、独步华山绝顶，天下武林无不闻风敬畏。')
        : t('你不拘正邪门户，于群雄争锋间笑傲绝顶，留下逍遥不羁的传说。');

  const safeName = escapeHtml(t(state.playerName));
  const leadHtml = wrapCjkClauses(
    t('少侠 <strong>{name}</strong> 历经千难万险，集齐十四部天书并在华山论剑力压群雄！', { name: safeName })
  );

  return `
    <p class="ending-lead">${leadHtml}</p>
    <div class="ending-record">
      <div class="ending-honor-row">
        <span class="ending-honor-label">${t('江湖称号')}</span>
        <strong class="ending-honor-title">${moralLabel}</strong>
        <span class="ending-moral-pill ${route}">${t('道德 {n}', { n: state.morality })}</span>
      </div>
      <div class="ending-stats-grid">
        <div class="ending-stat-cell">
          <span class="k">${t('最终等级')}</span>
          <strong class="v">Lv.${hero.level}</strong>
        </div>
        <div class="ending-stat-cell">
          <span class="k">${t('同伴人数')}</span>
          <strong class="v">${state.party.length}</strong>
        </div>
        <div class="ending-stat-cell">
          <span class="k">${t('结余银两')}</span>
          <strong class="v">${t('{silver} 两', { silver: state.silver })}</strong>
        </div>
      </div>
    </div>
    <p class="ending-epilogue ${route}">${wrapCjkClauses(epilogue)}</p>
    <div class="ending-finale">
      <p class="ending-couplet">${t('飞雪连天射白鹿，笑书神侠倚碧鸳')}</p>
      <p class="ending-closing">${t('时空之门开启，而你的江湖传说将永载武林史册！')}</p>
    </div>
  `;
}
