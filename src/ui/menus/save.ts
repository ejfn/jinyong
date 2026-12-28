import type { MenuTabHost } from './context.ts';
import { selectedMember } from './context.ts';
import { escapeHtml } from '../html.ts';
import { t } from '../../i18n/index.ts';
import type { GameState } from '../../types.ts';
import { LANGS, getLang, setLang, type Lang } from '../../i18n/index.ts';
import {
  getSaveSlotSummaries,
  saveGameToSlot,
  loadGameFromSlot,
  serializeState,
  deserializeState,
} from '../../core/state.ts';

export function renderSaveTab(host: MenuTabHost, state: GameState): void {
  const slots = getSaveSlotSummaries();
  const curLang = getLang();
  const langButtons = LANGS.map(
    (l) =>
      `<button type="button" class="lang-btn ${l.id === curLang ? 'active' : ''}" data-set-lang="${l.id}">${l.label}</button>`
  ).join('');

  const html = slots
    .map((s) => {
      const slotLabel = s.slot === 0 ? t('ui.autosave') : t('ui.slot_n', { n: s.slot });
      const info = s.empty
        ? `<span class="item-desc">${t('ui.empty_slot')}</span>`
        : `<span class="item-desc">${t('ui.name_lv_lv_books_books_14_silver_silver_time', {
            name: escapeHtml(t(s.playerName)),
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
          <button type="button" class="wuxia-btn sm primary" data-save="${s.slot}">${t('ui.save_3')}</button>
          <button type="button" class="wuxia-btn sm" data-load="${s.slot}" ${s.empty ? 'disabled' : ''}>${t('ui.load')}</button>
        </div>
      </div>`;
    })
    .join('');

  host.body.innerHTML = `
    <div class="panel-card" style="margin-bottom:10px">
      <div class="lang-settings-row">
        <div class="panel-title" style="margin-bottom:0">${t('ui.language')}</div>
        <div class="lang-switcher inline" role="group" aria-label="Language">${langButtons}</div>
      </div>
    </div>
    ${html}
    <div class="panel-card">
      <div class="panel-title">${t('ui.export_import_json_save')}</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px">
        <button type="button" class="wuxia-btn sm" id="btn-export-json">${t('ui.copy_save_code')}</button>
        <button type="button" class="wuxia-btn sm" id="btn-import-json">${t('ui.import_from_code_below')}</button>
      </div>
      <textarea id="save-json-area" class="wuxia-input" style="height:80px;text-align:left;font-size:12px;font-family:monospace" placeholder="${t('ui.paste_or_copy_save_json')}"></textarea>
    </div>
  `;

  host.body.querySelectorAll<HTMLButtonElement>('[data-set-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.setLang as Lang | undefined;
      if (next) setLang(next);
    });
  });

  host.body.querySelectorAll<HTMLButtonElement>('[data-save]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slot = Number(btn.dataset.save);
      saveGameToSlot(slot, state);
      host.cb.showToast(t('ui.saved_to_slot_slot', { slot: slot === 0 ? t('ui.autosave') : slot }));
      host.render();
    });
  });

  host.body.querySelectorAll<HTMLButtonElement>('[data-load]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slot = Number(btn.dataset.load);
      const loaded = loadGameFromSlot(slot);
      if (loaded) {
        host.cb.setState(loaded);
        host.close();
        host.cb.showToast(t('ui.loaded_save_name', { name: t(loaded.playerName) }));
      }
    });
  });

  host.body.querySelector<HTMLButtonElement>('#btn-export-json')?.addEventListener('click', () => {
    const area = host.body.querySelector<HTMLTextAreaElement>('#save-json-area');
    if (!area) return;
    const json = serializeState(state);
    area.value = json;
    area.select();
    try {
      navigator.clipboard?.writeText(json);
      host.cb.showToast(t('ui.save_code_copied_to_clipboard'));
    } catch {
      host.cb.showToast(t('ui.save_code_generated_please_copy_it_manually'));
    }
  });

  host.body.querySelector<HTMLButtonElement>('#btn-import-json')?.addEventListener('click', () => {
    const area = host.body.querySelector<HTMLTextAreaElement>('#save-json-area');
    const raw = area?.value.trim() || '';
    if (!raw) return;
    try {
      const loaded = deserializeState(raw);
      host.cb.setState(loaded);
      host.close();
      host.cb.showToast(t('ui.imported_save_name', { name: t(loaded.playerName) }));
    } catch (err) {
      const msg = err instanceof Error ? t(err.message) : String(err);
      host.cb.showToast(t('ui.import_failed_msg', { msg }));
    }
  });
}
