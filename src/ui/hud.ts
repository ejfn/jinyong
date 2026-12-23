import type { GameState } from '../types.ts';
import { getRegionAt } from '../data/overworld.ts';
import { SCENES } from '../data/scenes.ts';
import { generatePortraitSvg } from '../render/sprites.ts';
import { byId } from './dom.ts';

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
  interactLabel = '',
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
  const interactHint = byId('hud-interact-hint');
  const strip = byId('hud-party-strip');

  if (state.mode === 'overworld') {
    const region = getRegionAt(state.overworldPos.x, state.overworldPos.y);
    locNameEl.textContent = region;
    coordsEl.textContent = `(${state.overworldPos.x}, ${state.overworldPos.y})`;
    minimapCap.textContent = '江湖舆图';
  } else {
    const sc = SCENES[state.sceneId];
    locNameEl.textContent = sc?.name || state.sceneId;
    coordsEl.textContent = `(${state.scenePos.x}, ${state.scenePos.y}) · 舆图(${state.overworldPos.x},${state.overworldPos.y})`;
    minimapCap.textContent = '点击打开地图';
  }

  booksPill.textContent = `天书 ${(state.collectedBooks || []).length}/14`;
  silverPill.textContent = `银 ${state.silver ?? 0}`;
  moralityPill.textContent = `道德 ${state.morality ?? 50}`;
  boatPill.classList.toggle('hidden', !state.hasBoat);

  if (interactLabel) {
    interactHint.textContent = interactLabel;
    interactHint.classList.remove('hidden');
  } else {
    interactHint.classList.add('hidden');
  }

  strip.innerHTML = '';
  for (const m of state.party) {
    const card = document.createElement('div');
    card.className = 'party-mini-card';
    const hpPct = Math.round((m.hp / Math.max(1, m.maxHp)) * 100);
    const mpPct = Math.round((m.mp / Math.max(1, m.maxMp)) * 100);
    card.innerHTML = `
      <div class="portrait-frame xs">${generatePortraitSvg(m.portrait, m.name)}</div>
      <div class="party-mini-info">
        <div class="name-row">
          <span>${m.name}</span>
          <span>Lv.${m.level}</span>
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
