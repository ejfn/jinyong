import type { GameState } from '../types.ts';
import { getRegionAt } from '../data/overworld.ts';
import { SCENES } from '../data/scenes.ts';
import { generatePortraitSvg } from '../render/sprites.ts';
import { byId } from './dom.ts';
import { t, tSceneName } from '../i18n/index.ts';

export function showToast(text: string, variant = ''): void {
  const container = byId('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${variant}`.trim();
  el.textContent = text;
  container.appendChild(el);
  setTimeout(() => {
    if (el.parentNode) el.parentNode.removeChild(el);
  }, 2900);
}

export function updateHud(
  state: GameState | null,
  _interactLabel = '',
  onOpenParty: ((memberId: string) => void) | null = null
): void {
  if (!state) return;
  const locNameEl = byId('hud-location-name');
  const coordsEl = byId('hud-coords');
  const booksPill = byId('hud-books-pill');
  const silverPill = byId('hud-silver-pill');
  const moralityPill = byId('hud-morality-pill');
  const boatPill = byId('hud-boat-pill');
  const minimapCap = byId('minimap-caption');
  const strip = byId('hud-party-strip');

  if (state.mode === 'overworld') {
    const region = getRegionAt(state.overworldPos.x, state.overworldPos.y);
    locNameEl.textContent = t(region);
    coordsEl.textContent = `(${state.overworldPos.x}, ${state.overworldPos.y})`;
    minimapCap.textContent = t('ui.world_map_2');
  } else {
    const sc = SCENES[state.sceneId];
    locNameEl.textContent = sc ? tSceneName(sc, state.playerName) : state.sceneId;
    coordsEl.textContent = t('ui.sx_sy_map_ox_oy', {
      sx: state.scenePos.x,
      sy: state.scenePos.y,
      ox: state.overworldPos.x,
      oy: state.overworldPos.y,
    });
    minimapCap.textContent = t('ui.world_map_2');
  }

  booksPill.textContent = t('ui.books_n_14', { n: (state.collectedBooks || []).length });
  silverPill.textContent = t('ui.silver_n_2', { n: state.silver ?? 0 });
  moralityPill.textContent = t('ui.moral_n', { n: state.morality ?? 50 });
  boatPill.textContent = t('ui.boat_ready');
  boatPill.classList.toggle('hidden', !state.hasBoat);

  strip.innerHTML = '';
  for (const m of state.party) {
    const card = document.createElement('div');
    const isPoisoned = (m.poisonLevel || 0) > 0;
    card.className = isPoisoned ? 'party-mini-card poisoned' : 'party-mini-card';
    const hpPct = Math.round((m.hp / Math.max(1, m.maxHp)) * 100);
    const mpPct = Math.round((m.mp / Math.max(1, m.maxMp)) * 100);
    const poisonBadge = isPoisoned
      ? `<span class="poison-badge">${t('ui.poison_n', { n: m.poisonLevel })}</span>`
      : '';
    card.innerHTML = `
      <div class="portrait-frame xs">${generatePortraitSvg(m.portrait, m.name)}</div>
      <div class="party-mini-info">
        <div class="name-row">
          <span>${t(m.name)}</span>
          <span>${poisonBadge} Lv.${m.level}</span>
        </div>
        <div class="bar-track"><div class="bar-fill hp" style="width:${hpPct}%"></div></div>
        <div class="bar-track"><div class="bar-fill mp" style="width:${mpPct}%"></div></div>
      </div>
    `;
    if (onOpenParty) {
      card.addEventListener('click', () => onOpenParty(m.id));
    }
    strip.appendChild(card);
  }
}
