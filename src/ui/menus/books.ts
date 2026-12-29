import type { MenuTabHost } from './context.ts';
import { t, tLocationName } from '../../i18n/index.ts';
import type { GameState } from '../../types.ts';
import { BOOK_TIER_LABELS, getBookJournalEntries, getMoralityRoute, getNextBookRumor } from '../../systems/quest.ts';

export function renderBooksTab(host: MenuTabHost, state: GameState): void {
  const entries = getBookJournalEntries(state);
  const count = entries.filter((e) => e.collected).length;
  const route = getMoralityRoute(state.morality);
  const routeLabel = route === 'righteous' ? t('ui.righteous') : route === 'evil' ? t('ui.sinister') : t('ui.neutral');
  const nextRumor = getNextBookRumor(state);

  const rumorBannerHtml = nextRumor
    ? `<div class="book-rumor-banner">
        <div class="book-rumor-head">
          <span>${t('ui.latest_jianghu_rumors')}</span>
          <span class="book-tier-pill ${nextRumor.book.tier}">${t(nextRumor.tierLabel)} · ${t(nextRumor.book.name)}</span>
        </div>
        <div class="item-desc" style="color:var(--paper-soft)">${t(nextRumor.text)}</div>
        <div class="book-source-tag">${t('ui.source_source', { source: t(nextRumor.book.rumorSource) })}</div>
      </div>`
    : '';

  const cards = entries
    .map((b) => {
      const locName = tLocationName({ id: b.locationId, name: b.locationName }, state.playerName);
      const locLabel = b.locationRegion
        ? t('ui.location_region_loc', { region: t(b.locationRegion), loc: locName })
        : t('ui.location_loc', { loc: locName });
      return `<div class="book-card ${b.collected ? 'collected' : ''}">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px">
          <div>
            <span class="book-char">${t(b.char)}</span>
            <strong style="color:${b.collected ? 'var(--gold-bright)' : 'var(--muted-text)'}">${t(b.name)}</strong>
          </div>
          <span class="book-tier-pill ${b.tier}">${t(BOOK_TIER_LABELS[b.tier])}</span>
        </div>
        <div class="item-desc">${
          b.collected
            ? t('ui.obtained_and_inscribed_on_the_sacred_hall_sc')
            : b.intelUnlocked
              ? `${t('ui.northern_fool_intel')} · ${locLabel}<br>${t(b.intel)}`
              : t(b.rumor)
        }</div>
        ${b.collected || b.intelUnlocked ? '' : `<div class="book-source-tag">${t('ui.rumor_source', { source: t(b.rumorSource) })}</div>`}
        ${b.relatedNpcNote ? `<div class="book-source-tag">${b.relatedNpcNote}</div>` : ''}
      </div>`;
    })
    .join('');

  host.body.innerHTML = `
    <div class="book-poem-banner">${t('ui.heavenly_books_count_14_path_route_morality', { count, route: routeLabel, moral: state.morality })}</div>
    ${rumorBannerHtml}
    <div class="book-grid">${cards}</div>
    ${count >= 14 ? `<div class="aptitude-note" style="margin-top:14px;text-align:center">${t('ui.all_14_heavenly_books_collected_head_to_moun')}</div>` : ''}
  `;
}
