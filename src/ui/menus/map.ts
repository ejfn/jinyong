import type { GameState } from '../../types.ts';
import type { MenuTabHost } from './context.ts';
import { LOCATIONS, LOCATION_MAP, MAINLAND_HARBORS, OVERWORLD_GRID, isLocationRevealed } from '../../data/overworld.ts';
import { OVERWORLD_SIZE, TILES } from '../../core/constants.ts';
import { hash2D } from '../../core/rng.ts';
import {
  getFastTravelInfo,
  getLocationKindKey,
  getPathfindInfo,
  isLakeIsland,
  isPlayerOnIslandOrSea,
  isPlayerOnLakeIsland,
} from '../../systems/travel.ts';
import { getLang, t, tLocationName } from '../../i18n/index.ts';

const SCROLL_MAP_COLORS: Record<number, string> = {
  [TILES.GRASS]: '#b6b888',
  [TILES.FLOWER]: '#c2bd8e',
  [TILES.ROAD]: '#b9935e',
  [TILES.FOREST]: '#8c9c70',
  [TILES.BAMBOO]: '#92a47a',
  [TILES.MOUNTAIN]: '#978c7a',
  [TILES.SNOW]: '#e4ded0',
  [TILES.DESERT]: '#d9be8b',
  [TILES.WATER]: '#7f9fa8',
  [TILES.DEEP_WATER]: '#60818e',
  [TILES.BRIDGE]: '#9c7246',
  [TILES.DOCK]: '#9c7448',
  [TILES.LANDMARK]: '#d8b468',
};

const RELAY_ROUTES: [string, string][] = [
  ['xiaoxiami_home', 'nanxian_house'],
  ['xiaoxiami_home', 'heluo_inn'],
  ['nanxian_house', 'wudang_mountain'],
  ['nanxian_house', 'shaolin_temple'],
  ['heluo_inn', 'yuelai_inn'],
  ['heluo_inn', 'pili_hall'],
  ['pili_hall', 'fuwei_agency'],
  ['wudang_mountain', 'huashan_sect'],
  ['huashan_sect', 'hui_tribe'],
  ['yuelai_inn', 'beichou_house'],
];

const SEA_LANES: [[number, number], string][] = [
  [MAINLAND_HARBORS[0], 'shenlong_island'],
  [MAINLAND_HARBORS[0], 'binghuo_island'],
  [MAINLAND_HARBORS[1], 'lingshe_island'],
  [MAINLAND_HARBORS[1], 'taohua_island'],
  [MAINLAND_HARBORS[2], 'yuanyang_island'],
  [MAINLAND_HARBORS[2], 'xiake_island'],
  [[73, 78], 'yanziwu'],
];

export function currentMapLocation(state: GameState) {
  const currentSceneLoc =
    state.mode === 'scene' ? LOCATIONS.find((l) => l.sceneId === state.sceneId) : null;
  if (currentSceneLoc) return currentSceneLoc;
  const visibleLocations = LOCATIONS.filter((l) => isLocationRevealed(l, state));
  return (
    visibleLocations.slice().sort(
      (a, b) =>
        Math.hypot(a.x - state.overworldPos.x, a.y - state.overworldPos.y) -
        Math.hypot(b.x - state.overworldPos.x, b.y - state.overworldPos.y)
    )[0] ||
    visibleLocations[0] ||
    LOCATIONS[0]
  );
}

export function renderMapTab(host: MenuTabHost, state: GameState): void {
  const collected = new Set(state.collectedBooks || []);
  const visibleLocations = LOCATIONS.filter((l) => isLocationRevealed(l, state));
  const regions = Array.from(new Set(visibleLocations.map((l) => l.region)));
  const hereLoc = currentMapLocation(state);
  const selectedLoc = visibleLocations.find((l) => l.id === host.selectedMapLocId) || hereLoc;
  host.selectedMapLocId = selectedLoc.id;
  if (!regions.includes(host.mapRegionFilter)) {
    host.mapRegionFilter = hereLoc.region;
  }

  const filtered = visibleLocations.filter((loc) => loc.region === host.mapRegionFilter);

  const onIslandOrSea = isPlayerOnIslandOrSea(state);
  const onLakeIsland = isPlayerOnLakeIsland(state);
  const selDiscovered = state.discoveredLocations.includes(selectedLoc.id);
  const selPf = getPathfindInfo(state, selectedLoc);
  const selFt = getFastTravelInfo(state, selectedLoc);
  const selInsideHere = state.mode === 'scene' && state.sceneId === selectedLoc.sceneId;
  const selPfLabel = !selPf.available
    ? t('ui.needs_boat_deed')
    : selInsideHere
      ? t('ui.here')
      : selPf.atCurrentLocation
        ? t('ui.enter')
        : t('ui.travel_to');
  const selFtLabel = selFt.atCurrentLocation
    ? t('ui.post_horse_relay_free')
    : selFt.available
      ? t('ui.post_horse_relay_fee_silver', { fee: selFt.fee })
      : selFt.shortfall > 0
        ? t('ui.relay_need_n', { n: selFt.shortfall })
        : selectedLoc.requiresBoat && !selectedLoc.fastTravelHub
          ? t(isLakeIsland(selectedLoc) ? 'ui.lake_no_relay' : 'ui.overseas_no_relay')
          : !selectedLoc.fastTravelHub
            ? t('ui.no_relay')
            : !selDiscovered
              ? t('ui.unvisited')
              : onIslandOrSea
                ? t(onLakeIsland ? 'ui.lake_no_relay' : 'ui.overseas_no_relay')
                : t('ui.no_relay');
  const selDesc = !selPf.available
    ? t(
        isLakeIsland(selectedLoc)
          ? 'ui.located_in_lake_tai_obtain_the_boat_deed'
          : 'ui.located_in_the_east_sea_obtain_the_boat_deed'
      )
    : selInsideHere
      ? t('ui.you_are_currently_here')
      : selFt.available
        ? t('ui.travel_here_on_foot_for_free_or_take_post_ho', { fee: selFt.fee })
        : selFt.reason
          ? t('ui.reason_you_may_travel_on_foot_for_free', { reason: selFt.reason })
          : t('ui.you_may_travel_on_foot_for_free');
  const selBookMark =
    selectedLoc.bookId && collected.has(selectedLoc.bookId) ? t('ui.book_found') : '';

  const regionTabsHtml = regions
    .map(
      (r) =>
        `<button type="button" class="map-filter-pill ${host.mapRegionFilter === r ? 'active' : ''}" data-region="${r}">${t(r)}</button>`
    )
    .join('');

  const cards = filtered
    .map((loc) => {
      const discovered = state.discoveredLocations.includes(loc.id);
      const bookMark = loc.bookId && collected.has(loc.bookId) ? t('ui.book') : '';
      const pf = getPathfindInfo(state, loc);
      const ft = getFastTravelInfo(state, loc);
      const insideHere = state.mode === 'scene' && state.sceneId === loc.sceneId;
      const pfText = !pf.available ? t('ui.boat_deed') : insideHere ? t('ui.here') : pf.atCurrentLocation ? t('ui.enter_2') : t('ui.travel_to');
      const ftText = ft.atCurrentLocation
        ? t('ui.relay_free')
        : ft.available
          ? t('ui.relay_fee', { fee: ft.fee })
          : ft.shortfall > 0
            ? t('ui.need_n', { n: ft.shortfall })
            : loc.requiresBoat && !loc.fastTravelHub
              ? t(isLakeIsland(loc) ? 'ui.lake_no_relay' : 'ui.overseas_no_relay')
              : !loc.fastTravelHub
                ? t('ui.no_relay_2')
                : !discovered
                  ? t('ui.unvisited_2')
                  : onIslandOrSea
                    ? t(onLakeIsland ? 'ui.lake_no_relay' : 'ui.overseas_no_relay')
                    : t('ui.no_relay_2');
      const isSel = loc.id === selectedLoc.id;
      return `<div class="map-loc-card ${discovered ? 'discovered' : ''} ${isSel ? 'selected' : ''}" data-select-loc="${loc.id}">
      <div class="item-card-top">
        <strong style="color:var(--gold-bright);font-size:14px">${tLocationName(loc, state.playerName)}</strong>
        <span class="item-tag">${t(loc.region)}</span>
      </div>
      <div class="item-desc">${t('ui.coords_x_y', { x: loc.x, y: loc.y })}${bookMark}</div>
      <div class="map-loc-actions">
        <button type="button" class="wuxia-btn sm ${pf.available && !insideHere ? '' : 'ghost'}" data-pathfind="${loc.id}" ${!pf.available || insideHere ? 'disabled' : ''}>
          ${pfText}
        </button>
        ${
          pf.atCurrentLocation || ft.atCurrentLocation
            ? ''
            : `<button type="button" class="wuxia-btn sm ${ft.available ? 'primary' : 'ghost'}" data-fast-travel="${loc.id}" ${!ft.available ? 'disabled' : ''} title="${ft.reason || ''}">
          ${ftText}
        </button>`
        }
      </div>
    </div>`;
    })
    .join('');

  host.body.innerHTML = `
    <div class="world-map-hero">
      <div class="world-map-canvas-wrap">
        <canvas id="world-map-canvas" width="440" height="440"></canvas>
        <div class="world-map-legend">
          <span><i class="legend-dot player"></i>${t('ui.current_location')}</span>
          <span><i class="legend-dot discovered"></i>${t('ui.visited')}</span>
          <span><i class="legend-dot unknown"></i>${t('ui.unvisited_2')}</span>
        </div>
      </div>
      <div class="world-map-sidebar">
        <div class="panel-card" style="margin-bottom:10px">
          <div class="panel-title">${t('ui.world_map_selected_landmark')}</div>
          <div style="font-size:18px;font-weight:700;color:var(--gold-bright);margin-bottom:4px">${tLocationName(selectedLoc, state.playerName)}</div>
          <div class="item-desc" style="margin-bottom:6px">
            ${t('ui.region_region_coords_x_y', { region: t(selectedLoc.region), x: selectedLoc.x, y: selectedLoc.y })}${selBookMark}
          </div>
          <div class="item-desc" style="margin-bottom:6px">
            ${t('ui.status_status_kind_silver_silver', {
              status: selDiscovered ? t('ui.visited') : t('ui.unvisited_2'),
              kind: t(getLocationKindKey(selectedLoc)),
              silver: state.silver,
            })}
          </div>
          <div class="item-desc" style="margin-bottom:12px">${selDesc}</div>
          <div class="map-action-row">
            <button type="button" class="wuxia-btn sm ${selPf.available && !selInsideHere ? '' : 'ghost'}" data-pathfind="${selectedLoc.id}" ${!selPf.available || selInsideHere ? 'disabled' : ''}>
              ${selPfLabel}
            </button>
            ${
              selPf.atCurrentLocation || selFt.atCurrentLocation
                ? ''
                : `<button type="button" class="wuxia-btn sm ${selFt.available ? 'primary' : 'ghost'}" data-fast-travel="${selectedLoc.id}" ${!selFt.available ? 'disabled' : ''} title="${selFt.reason || ''}">
              ${selFtLabel}
            </button>`
            }
          </div>
        </div>
      </div>
    </div>
    <div class="map-filter-bar">${regionTabsHtml}</div>
    <div class="world-map-grid">${cards}</div>
  `;

  const mapCanvas = host.body.querySelector<HTMLCanvasElement>('#world-map-canvas');
  if (mapCanvas) {
    drawWorldMapCanvas(host, mapCanvas, state, selectedLoc.id);
    mapCanvas.addEventListener('click', (e) => {
      const rect = mapCanvas.getBoundingClientRect();
      const gx = ((e.clientX - rect.left) / rect.width) * OVERWORLD_SIZE;
      const gy = ((e.clientY - rect.top) / rect.height) * OVERWORLD_SIZE;
      let bestId: string | null = null;
      let bestDist = 4.5;
      for (const loc of visibleLocations) {
        const d = Math.hypot(loc.x + 0.5 - gx, loc.y + 0.5 - gy);
        if (d < bestDist) {
          bestDist = d;
          bestId = loc.id;
        }
      }
      if (bestId) {
        host.selectedMapLocId = bestId;
        host.render();
      }
    });
  }

  host.body.querySelectorAll<HTMLButtonElement>('[data-region]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.region) host.mapRegionFilter = btn.dataset.region;
      host.render();
    });
  });

  host.body.querySelectorAll<HTMLElement>('[data-select-loc]').forEach((card) => {
    card.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('button')) return;
      const id = card.dataset.selectLoc;
      if (id && id !== host.selectedMapLocId) {
        host.selectedMapLocId = id;
        host.render();
      }
    });
  });

  host.body.querySelectorAll<HTMLButtonElement>('[data-pathfind]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const locId = btn.dataset.pathfind;
      if (!locId) return;
      host.close();
      host.cb.pathfindTo(locId);
    });
  });

  host.body.querySelectorAll<HTMLButtonElement>('[data-fast-travel]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const locId = btn.dataset.fastTravel;
      if (!locId) return;
      host.close();
      host.cb.fastTravelTo(locId);
    });
  });

  host.body.querySelector<HTMLElement>('.map-loc-card.selected')?.scrollIntoView({ block: 'nearest' });
}

function ensureWorldMapCache(host: MenuTabHost, cw: number): HTMLCanvasElement | null {
  if (host.worldMapCache && host.worldMapCache.width === cw) {
    return host.worldMapCache;
  }
  if (typeof document === 'undefined') return null;
  const off = document.createElement('canvas');
  off.width = cw;
  off.height = cw;
  const ctx = off.getContext('2d');
  if (!ctx) return null;

  const scale = cw / OVERWORLD_SIZE;
  const isWater = (tile: number | undefined): boolean => tile === TILES.WATER || tile === TILES.DEEP_WATER;

  // 1. Aged silk-scroll terrain base
  for (let y = 0; y < OVERWORLD_SIZE; y++) {
    for (let x = 0; x < OVERWORLD_SIZE; x++) {
      const tile = OVERWORLD_GRID[y][x];
      ctx.fillStyle = SCROLL_MAP_COLORS[tile] || '#b6b888';
      ctx.fillRect(x * scale, y * scale, Math.ceil(scale), Math.ceil(scale));

      // Subtle Xuan-paper pigment grain
      const grain = hash2D(x, y, 911);
      if (grain > 0.72) {
        ctx.fillStyle = 'rgba(255, 246, 224, 0.08)';
        ctx.fillRect(x * scale, y * scale, Math.ceil(scale), Math.ceil(scale));
      } else if (grain < 0.24) {
        ctx.fillStyle = 'rgba(64, 46, 24, 0.06)';
        ctx.fillRect(x * scale, y * scale, Math.ceil(scale), Math.ceil(scale));
      }

      // Ink-wash coastline outline & pale coastal wash
      const adjWater =
        isWater(OVERWORLD_GRID[y - 1]?.[x]) ||
        isWater(OVERWORLD_GRID[y + 1]?.[x]) ||
        isWater(OVERWORLD_GRID[y]?.[x - 1]) ||
        isWater(OVERWORLD_GRID[y]?.[x + 1]);
      if (!isWater(tile) && adjWater) {
        ctx.fillStyle = 'rgba(52, 36, 22, 0.34)';
        ctx.fillRect(x * scale, y * scale, Math.ceil(scale), Math.ceil(scale));
      } else if (isWater(tile)) {
        const adjLand =
          (OVERWORLD_GRID[y - 1]?.[x] !== undefined && !isWater(OVERWORLD_GRID[y - 1]?.[x])) ||
          (OVERWORLD_GRID[y + 1]?.[x] !== undefined && !isWater(OVERWORLD_GRID[y + 1]?.[x])) ||
          (OVERWORLD_GRID[y]?.[x - 1] !== undefined && !isWater(OVERWORLD_GRID[y]?.[x - 1])) ||
          (OVERWORLD_GRID[y]?.[x + 1] !== undefined && !isWater(OVERWORLD_GRID[y]?.[x + 1]));
        if (adjLand) {
          ctx.fillStyle = 'rgba(238, 228, 202, 0.28)';
          ctx.fillRect(x * scale, y * scale, Math.ceil(scale), Math.ceil(scale));
        }
      }
    }
  }

  // 2. Traditional Chinese ink-wash mountain chevrons (山水峰纹)
  ctx.strokeStyle = 'rgba(62, 50, 38, 0.42)';
  ctx.lineWidth = 1.1;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let y = 2; y < OVERWORLD_SIZE - 2; y += 2) {
    for (let x = 2; x < OVERWORLD_SIZE - 2; x += 2) {
      if (OVERWORLD_GRID[y][x] !== TILES.MOUNTAIN) continue;
      if (hash2D(x, y, 613) < 0.42) continue;
      const mx = (x + 0.5) * scale;
      const my = (y + 0.6) * scale;
      const h = 3.2 + hash2D(x, y, 719) * 2.2;
      ctx.beginPath();
      ctx.moveTo(mx - h * 1.1, my + h * 0.45);
      ctx.lineTo(mx, my - h * 0.65);
      ctx.lineTo(mx + h * 1.1, my + h * 0.45);
      ctx.stroke();
    }
  }

  // 3. Classical scalloped sea-wave motifs across the East Sea (海水波纹)
  ctx.strokeStyle = 'rgba(34, 58, 70, 0.24)';
  ctx.lineWidth = 0.9;
  for (let y = 5; y < OVERWORLD_SIZE - 4; y += 5) {
    for (let x = Math.floor(OVERWORLD_SIZE * 0.72); x < OVERWORLD_SIZE - 2; x += 6) {
      if (!isWater(OVERWORLD_GRID[y][x])) continue;
      const wx = (x + ((y % 10) === 0 ? 0.5 : 2.5)) * scale;
      const wy = y * scale;
      ctx.beginPath();
      ctx.arc(wx - 4, wy, 4, Math.PI * 1.15, Math.PI * 1.85);
      ctx.arc(wx + 4, wy, 4, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  }

  // 4. Dotted post-horse relay routes (驿道) & East Sea shipping lanes (海路)
  ctx.save();
  ctx.strokeStyle = 'rgba(128, 52, 32, 0.45)';
  ctx.lineWidth = 1.25;
  ctx.setLineDash([3.5, 3.5]);
  for (const [aId, bId] of RELAY_ROUTES) {
    const a = LOCATION_MAP[aId];
    const b = LOCATION_MAP[bId];
    if (!a || !b) continue;
    ctx.beginPath();
    ctx.moveTo((a.x + 0.5) * scale, (a.y + 0.5) * scale);
    ctx.lineTo((b.x + 0.5) * scale, (b.y + 0.5) * scale);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(38, 68, 86, 0.42)';
  ctx.lineWidth = 1.05;
  ctx.setLineDash([2.5, 4]);
  for (const [[hx, hy], targetId] of SEA_LANES) {
    const target = LOCATION_MAP[targetId];
    if (!target) continue;
    ctx.beginPath();
    ctx.moveTo((hx + 0.5) * scale, (hy + 0.5) * scale);
    ctx.lineTo((target.x + 0.5) * scale, (target.y + 0.5) * scale);
    ctx.stroke();
  }
  ctx.restore();

  // 5. Warm aged Xuan-paper tea-stain washes & subtle silk weave
  const washes: [number, number, number, string][] = [
    [0.2, 0.2, 0.45, 'rgba(138, 96, 48, 0.1)'],
    [0.82, 0.78, 0.48, 'rgba(116, 78, 38, 0.11)'],
    [0.52, 0.48, 0.55, 'rgba(244, 232, 198, 0.08)'],
  ];
  for (const [wx, wy, wr, col] of washes) {
    const g = ctx.createRadialGradient(cw * wx, cw * wy, 8, cw * wx, cw * wy, cw * wr);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(138, 96, 48, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cw, cw);
  }

  // Subtle silk-scroll horizontal fibers & cartographic grid
  ctx.strokeStyle = 'rgba(72, 50, 26, 0.09)';
  ctx.lineWidth = 0.8;
  for (let i = 1; i < 4; i++) {
    const pos = (cw / 4) * i;
    ctx.beginPath();
    ctx.moveTo(pos, 8);
    ctx.lineTo(pos, cw - 8);
    ctx.moveTo(8, pos);
    ctx.lineTo(cw - 8, pos);
    ctx.stroke();
  }

  // Soft antique scroll edge vignette
  const vig = ctx.createRadialGradient(cw / 2, cw / 2, cw * 0.3, cw / 2, cw / 2, cw * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(42, 26, 12, 0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, cw, cw);

  // Double classical scroll border with corner flourishes (回纹边角)
  ctx.strokeStyle = 'rgba(66, 42, 22, 0.65)';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, cw - 8, cw - 8);
  ctx.strokeStyle = 'rgba(98, 66, 36, 0.48)';
  ctx.lineWidth = 1;
  ctx.strokeRect(8, 8, cw - 16, cw - 16);
  const cornerOffsets: [number, number][] = [
    [8, 8],
    [cw - 16, 8],
    [8, cw - 16],
    [cw - 16, cw - 16],
  ];
  for (const [cx, cy] of cornerOffsets) {
    ctx.strokeRect(cx, cy, 8, 8);
  }

  host.worldMapCache = off;
  return off;
}

function drawWorldMapCanvas(host: MenuTabHost, canvas: HTMLCanvasElement, state: GameState, selectedLocId: string): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const cw = canvas.width;
  const scale = cw / OVERWORLD_SIZE;
  ctx.clearRect(0, 0, cw, cw);

  const base = ensureWorldMapCache(host, cw);
  if (base) {
    ctx.drawImage(base, 0, 0);
  }

  // Region calligraphy watermarks in sepia ink
  const isEn = getLang() === 'en';
  ctx.font = isEn
    ? '600 11px "Cinzel", "EB Garamond", Georgia, serif'
    : '16px "Ma Shan Zheng", "Yuji Boku", "WuxiaBrush", "LXGW WenKai TC", "WuxiaKaiti", serif';
  ctx.textAlign = 'center';
  const regionLabels: [string, number, number][] = [
    ['ui.northern_snowfields', 40, 11],
    ['ui.western_desert', 12, 34],
    ['ui.central_plains_heartland', 41, 41],
    ['ui.southwestern_mountains', 18, 63],
    ['ui.east_sea_islands', 70, 50],
  ];
  for (const [label, rx, ry] of regionLabels) {
    const text = t(label);
    ctx.fillStyle = 'rgba(248, 238, 214, 0.42)';
    ctx.fillText(text, rx * scale + 0.8, ry * scale + 0.8);
    ctx.fillStyle = 'rgba(48, 32, 18, 0.56)';
    ctx.fillText(text, rx * scale, ry * scale);
  }

  // Vermilion artist chop / scroll seal (朱砂印章) in top-left corner
  const sealX = 16;
  const sealY = 16;
  const sealW = isEn ? 26 : 20;
  const sealH = isEn ? 18 : 34;
  ctx.fillStyle = 'rgba(168, 38, 28, 0.86)';
  ctx.beginPath();
  ctx.roundRect(sealX, sealY, sealW, sealH, 2.5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(248, 224, 198, 0.72)';
  ctx.lineWidth = 1;
  ctx.strokeRect(sealX + 2, sealY + 2, sealW - 4, sealH - 4);
  ctx.fillStyle = '#fae8d4';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (isEn) {
    ctx.font = '700 8px "Cinzel", Georgia, serif';
    ctx.fillText('MAP', sealX + sealW / 2, sealY + sealH / 2 + 0.5);
  } else {
    ctx.font = '12px "Ma Shan Zheng", "Yuji Boku", "WuxiaBrush", serif';
    ctx.fillText('武', sealX + sealW / 2, sealY + 11);
    ctx.fillText('林', sealX + sealW / 2, sealY + 24);
  }

  // Classical 8-point wuxia compass rose (古风罗盘) in bottom-right corner
  const compX = cw - 30;
  const compY = cw - 30;
  const compR = 14;
  ctx.fillStyle = 'rgba(236, 224, 196, 0.72)';
  ctx.beginPath();
  ctx.arc(compX, compY, compR + 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(66, 44, 24, 0.72)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(compX, compY, compR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(compX, compY, compR - 3, 0, Math.PI * 2);
  ctx.stroke();
  // Diagonal ticks
  ctx.strokeStyle = 'rgba(72, 48, 28, 0.5)';
  ctx.lineWidth = 0.9;
  for (const ang of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) {
    ctx.beginPath();
    ctx.moveTo(compX + Math.cos(ang) * 4, compY + Math.sin(ang) * 4);
    ctx.lineTo(compX + Math.cos(ang) * (compR - 2), compY + Math.sin(ang) * (compR - 2));
    ctx.stroke();
  }
  // North cinnabar pointer
  ctx.fillStyle = '#b82e24';
  ctx.beginPath();
  ctx.moveTo(compX, compY - compR + 1);
  ctx.lineTo(compX - 3, compY);
  ctx.lineTo(compX + 3, compY);
  ctx.closePath();
  ctx.fill();
  // South sepia-ink pointer
  ctx.fillStyle = '#3d2a1a';
  ctx.beginPath();
  ctx.moveTo(compX, compY + compR - 1);
  ctx.lineTo(compX - 2.6, compY);
  ctx.lineTo(compX + 2.6, compY);
  ctx.closePath();
  ctx.fill();
  // E/W needle
  ctx.strokeStyle = '#3d2a1a';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(compX - compR + 3, compY);
  ctx.lineTo(compX + compR - 3, compY);
  ctx.stroke();
  // North label
  ctx.font = isEn
    ? '700 8px "Cinzel", Georgia, serif'
    : 'bold 9px "LXGW WenKai TC", "WuxiaKaiti", serif';
  ctx.fillStyle = '#8e221a';
  ctx.fillText(t('ui.n'), compX, compY - compR - 5.5);
  ctx.textBaseline = 'alphabetic';

  // Location pins
  const discovered = new Set(state.discoveredLocations || []);

  for (const loc of LOCATIONS) {
    if (!isLocationRevealed(loc, state)) continue;
    const lx = (loc.x + 0.5) * scale;
    const ly = (loc.y + 0.5) * scale;
    const isDisc = discovered.has(loc.id);
    const isSel = loc.id === selectedLocId;

    if (isSel) {
      ctx.strokeStyle = '#8e221a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(lx, ly, 8.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#fff5d6';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(lx, ly, 10.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = isDisc ? '#2e8a62' : '#6c5a44';
    ctx.beginPath();
    ctx.arc(lx, ly, isSel ? 4.4 : 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#24170e';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    if (isSel || isDisc) {
      ctx.font = isEn
        ? `${isSel ? '600 10px' : '9px'} "EB Garamond", Georgia, serif`
        : `${isSel ? 'bold 11px' : '10px'} "LXGW WenKai TC", "WuxiaKaiti", serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = 'rgba(246, 236, 212, 0.92)';
      const locLabel = tLocationName(loc, state.playerName);
      ctx.strokeText(locLabel, lx, ly - 8);
      ctx.fillStyle = isSel ? '#6e1610' : '#3a2210';
      ctx.fillText(locLabel, lx, ly - 8);
    }
  }

  // Player current position beacon
  const px = (state.overworldPos.x + 0.5) * scale;
  const py = (state.overworldPos.y + 0.5) * scale;
  ctx.strokeStyle = 'rgba(196, 36, 26, 0.85)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(px, py, 7.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#d9281e';
  ctx.beginPath();
  ctx.arc(px, py, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff9ec';
  ctx.lineWidth = 1.4;
  ctx.stroke();
}
