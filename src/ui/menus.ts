import type {
  CharacterInstance,
  GameState,
  ItemDef,
  MenuTab,
  SfxName,
  SkillDef,
  StarterStats,
} from '../types.ts';
import { ITEMS } from '../data/items.ts';
import { SKILLS, getSkillPowerAtLevel, getSkillHealAtLevel } from '../data/skills.ts';
import { LOCATIONS } from '../data/overworld.ts';
import { SKILL_CATEGORIES, ALIGNMENTS, ZUOYOU_HUBO_MAX_APTITUDE } from '../core/constants.ts';
import { generatePortraitSvg } from '../render/sprites.ts';
import {
  getEffectiveStats,
  equipManual,
  equipGear,
  useConsumableOutsideBattle,
  dismissCompanion,
  expForNextLevel,
} from '../systems/progression.ts';
import { getBookJournalEntries } from '../systems/quest.ts';
import {
  getSaveSlotSummaries,
  saveGameToSlot,
  loadGameFromSlot,
  serializeState,
  deserializeState,
} from '../core/state.ts';
import { byId } from './dom.ts';

const ITEMS_RECORD: Record<string, ItemDef> = ITEMS;
const SKILLS_RECORD: Record<string, SkillDef> = SKILLS;

export function renderCharacterCreateStats(stats: StarterStats): void {
  const grid = byId('create-stats-grid');
  const note = byId('create-aptitude-note');
  const portraitEl = byId('create-portrait');

  portraitEl.innerHTML = generatePortraitSvg({
    robe: '#2f5d87',
    accent: '#e6b85c',
    hair: '#1d1714',
    style: 'youth',
    gender: 'm',
  });

  const entries: [string, number, boolean?][] = [
    ['生命', stats.maxHp],
    ['内力', stats.maxMp],
    ['攻击', stats.atk],
    ['防御', stats.def],
    ['轻功', stats.spd],
    ['资质', stats.aptitude, true],
    ['拳掌', stats.fist],
    ['御剑', stats.sword],
    ['耍刀', stats.blade],
    ['奇门', stats.special],
    ['医术', stats.medical],
    ['道德', 50],
  ];

  grid.innerHTML = entries
    .map(
      ([k, v, hl]) =>
        `<div class="stat-chip ${hl ? 'highlight' : ''}"><span class="k">${k}</span><span class="v">${v}</span></div>`
    )
    .join('');

  if (stats.aptitude < ZUOYOU_HUBO_MAX_APTITUDE) {
    note.textContent = `当前资质 ${stats.aptitude}（＜45）：天赋憨厚纯真！前往桃花岛找周伯通可习得绝世奇功「左右互搏」，战斗时每次出招自动连击两次！`;
  } else if (stats.aptitude >= 75) {
    note.textContent = `当前资质 ${stats.aptitude}（极高）：悟性超群！修炼《独孤九剑》《太玄经》等高深秘籍升级飞快。`;
  } else {
    note.textContent = `当前资质 ${stats.aptitude}（中等）：根骨均衡，适合修习各类名门正宗绝学与野球拳。`;
  }
}

export type MenuCallbacks = {
  getState: () => GameState | null;
  setState: (loaded: GameState) => void;
  fastTravel: (locId: string) => void;
  showToast: (text: string, variant?: string) => void;
  onRefresh?: () => void;
  playSfx?: (name: SfxName) => void;
};

export class MenuUI {
  cb: MenuCallbacks;
  screen: HTMLElement;
  body: HTMLElement;
  tabsEl: HTMLElement;
  activeTab: MenuTab;
  selectedMemberId: string;

  constructor(callbacks: MenuCallbacks) {
    this.cb = callbacks;
    this.screen = byId('menu-screen');
    this.body = byId('menu-body');
    this.tabsEl = byId('menu-tabs');
    this.activeTab = 'party';
    this.selectedMemberId = 'xiao_xiami';

    this.tabsEl.querySelectorAll<HTMLButtonElement>('.menu-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab as MenuTab | undefined;
        if (!tab) return;
        this.activeTab = tab;
        this.render();
      });
    });

    byId('btn-close-menu').addEventListener('click', () => this.close());
  }

  isOpen(): boolean {
    return !this.screen.classList.contains('hidden');
  }

  open(tab: MenuTab = 'party', memberId: string | null = null): void {
    this.activeTab = tab;
    const state = this.cb.getState();
    if (memberId && state?.party.some((m) => m.id === memberId)) {
      this.selectedMemberId = memberId;
    } else if (state?.party[0] && !state.party.some((m) => m.id === this.selectedMemberId)) {
      this.selectedMemberId = state.party[0].id;
    }
    this.screen.classList.remove('hidden');
    this.render();
  }

  close(): void {
    this.screen.classList.add('hidden');
    this.cb.onRefresh?.();
  }

  getSelectedMember(state: GameState): CharacterInstance {
    return state.party.find((m) => m.id === this.selectedMemberId) || state.party[0];
  }

  render(): void {
    const state = this.cb.getState();
    if (!state) return;

    this.tabsEl.querySelectorAll<HTMLButtonElement>('.menu-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === this.activeTab);
    });

    switch (this.activeTab) {
      case 'party':
        this.renderPartyTab(state);
        break;
      case 'inventory':
        this.renderInventoryTab(state);
        break;
      case 'martial':
        this.renderMartialTab(state);
        break;
      case 'books':
        this.renderBooksTab(state);
        break;
      case 'map':
        this.renderMapTab(state);
        break;
      case 'save':
        this.renderSaveTab(state);
        break;
    }
  }

  renderPartyTab(state: GameState): void {
    const member = this.getSelectedMember(state);
    const eff = getEffectiveStats(member, state.party);
    const listHtml = state.party
      .map(
        (m) => `<button type="button" class="list-item-btn ${m.id === member.id ? 'selected' : ''}" data-member="${m.id}">
          <div class="portrait-frame sm">${generatePortraitSvg(m.portrait)}</div>
          <div>
            <div style="font-weight:700;color:var(--gold-bright)">${m.name}</div>
            <div style="font-size:12px;color:var(--muted-text)">Lv.${m.level} · HP ${m.hp}/${m.maxHp}</div>
          </div>
        </button>`
      )
      .join('');

    const auraLine =
      member.passiveAura === 'wuxue_encyclopedia'
        ? `<div class="aptitude-note">被动光环【武学活字典】：上阵时我方全体攻击 +15%、防御 +15%！</div>`
        : eff.wuxueAura
          ? `<div class="aptitude-note">已受王语嫣【武学活字典】光环加持（攻防 +15%）。</div>`
          : '';

    const weaponName = member.equippedWeapon ? ITEMS_RECORD[member.equippedWeapon]?.name : '无';
    const armorName = member.equippedArmor ? ITEMS_RECORD[member.equippedArmor]?.name : '无';
    const manualName = member.equippedManual ? ITEMS_RECORD[member.equippedManual]?.name : '未修炼';

    this.body.innerHTML = `
      <div class="menu-split">
        <div class="list-col">${listHtml}</div>
        <div>
          <div class="panel-card">
            <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-bottom:12px">
              <div class="portrait-frame md">${generatePortraitSvg(member.portrait)}</div>
              <div style="flex:1;min-width:160px">
                <div style="font-size:20px;font-weight:700;color:var(--gold-bright)">${member.name} <span class="item-tag">${member.title || '侠客'}</span></div>
                <div style="font-size:13px;color:var(--muted-text);margin-top:4px">
                  等级 Lv.${member.level}（经验 ${member.exp}/${expForNextLevel(member.level)}） · 内力属性：${ALIGNMENTS[member.alignment]?.label || '调和'}
                </div>
                <div style="font-size:12px;color:var(--paper-soft);margin-top:4px">
                  兵器：${weaponName} ｜ 护甲：${armorName} ｜ 修炼中：${manualName}
                </div>
              </div>
              ${!member.isHero ? `<button type="button" class="wuxia-btn sm danger" id="btn-dismiss-member">请离队伍</button>` : ''}
            </div>
            <div class="stat-grid">
              <div class="stat-chip"><span class="k">气血</span><span class="v">${member.hp}/${member.maxHp}</span></div>
              <div class="stat-chip"><span class="k">内力</span><span class="v">${member.mp}/${member.maxMp}</span></div>
              <div class="stat-chip"><span class="k">体力</span><span class="v">${member.stamina}/${member.maxStamina}</span></div>
              <div class="stat-chip highlight"><span class="k">攻击</span><span class="v">${eff.atk}</span></div>
              <div class="stat-chip highlight"><span class="k">防御</span><span class="v">${eff.def}</span></div>
              <div class="stat-chip highlight"><span class="k">轻功</span><span class="v">${eff.spd}</span></div>
              <div class="stat-chip"><span class="k">资质</span><span class="v">${member.aptitude}</span></div>
              <div class="stat-chip"><span class="k">拳掌</span><span class="v">${member.fist}</span></div>
              <div class="stat-chip"><span class="k">御剑</span><span class="v">${member.sword}</span></div>
              <div class="stat-chip"><span class="k">耍刀</span><span class="v">${member.blade}</span></div>
              <div class="stat-chip"><span class="k">奇门</span><span class="v">${member.special}</span></div>
              <div class="stat-chip"><span class="k">医术 / 用毒</span><span class="v">${member.medical}/${member.poison}</span></div>
            </div>
            ${auraLine}
          </div>
        </div>
      </div>
    `;

    this.body.querySelectorAll<HTMLElement>('[data-member]').forEach((el) => {
      el.addEventListener('click', () => {
        if (el.dataset.member) this.selectedMemberId = el.dataset.member;
        this.renderPartyTab(state);
      });
    });

    const dismissBtn = this.body.querySelector<HTMLButtonElement>('#btn-dismiss-member');
    if (dismissBtn) {
      dismissBtn.addEventListener('click', () => {
        const res = dismissCompanion(state, member.id);
        if (res.ok) {
          this.cb.showToast(`${member.name}已暂离队伍。`);
          this.selectedMemberId = state.party[0].id;
          this.renderPartyTab(state);
        }
      });
    }
  }

  renderInventoryTab(state: GameState): void {
    const member = this.getSelectedMember(state);
    const typeLabels: Record<ItemDef['type'], string> = {
      consumable: '丹药',
      throwing: '暗器',
      weapon: '兵器',
      armor: '防具',
      manual: '秘籍',
      key: '信物',
      book: '天书',
    };
    const memberSelect = state.party
      .map((m) => `<option value="${m.id}" ${m.id === member.id ? 'selected' : ''}>${m.name} (HP ${m.hp}/${m.maxHp})</option>`)
      .join('');

    const cards = state.inventory
      .map((entry) => {
        const def = ITEMS_RECORD[entry.id];
        if (!def) return '';
        let actionBtn = '';
        if (def.type === 'consumable') {
          actionBtn = `<button type="button" class="wuxia-btn sm primary" data-use="${def.id}">服用</button>`;
        } else if (def.type === 'weapon' || def.type === 'armor') {
          actionBtn = `<button type="button" class="wuxia-btn sm" data-equip="${def.id}">装备</button>`;
        } else if (def.type === 'manual') {
          actionBtn = `<button type="button" class="wuxia-btn sm" data-manual="${def.id}">修炼</button>`;
        }
        return `<div class="item-card">
          <div class="item-card-top">
            <span class="item-name">${def.name}</span>
            <span class="item-tag">${typeLabels[def.type] || '杂物'} ×${entry.qty}</span>
          </div>
          <div class="item-desc">${def.description}</div>
          ${actionBtn ? `<div style="margin-top:4px">${actionBtn}</div>` : ''}
        </div>`;
      })
      .join('');

    this.body.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:12px">
        <div style="font-size:14px;color:var(--gold-bright)">当前对象：
          <select id="inv-member-select" class="wuxia-input" style="width:auto;display:inline-block;padding:4px 10px;font-size:14px">${memberSelect}</select>
        </div>
        <div style="font-size:13px;color:var(--muted-text)">银两：${state.silver} 两</div>
      </div>
      <div class="item-grid">${cards || '<div class="hint-text">行囊空空如也。</div>'}</div>
    `;

    const selectEl = this.body.querySelector<HTMLSelectElement>('#inv-member-select');
    selectEl?.addEventListener('change', (e) => {
      this.selectedMemberId = (e.target as HTMLSelectElement).value;
      this.renderInventoryTab(state);
    });

    this.body.querySelectorAll<HTMLButtonElement>('[data-use]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = useConsumableOutsideBattle(state, this.getSelectedMember(state), btn.dataset.use || '');
        this.cb.showToast(res.ok ? res.message || '' : res.reason);
        this.cb.onRefresh?.();
        this.renderInventoryTab(state);
      });
    });

    this.body.querySelectorAll<HTMLButtonElement>('[data-equip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = equipGear(state, this.getSelectedMember(state), btn.dataset.equip || '');
        this.cb.showToast(res.ok ? res.message || '' : res.reason);
        this.cb.onRefresh?.();
        this.renderInventoryTab(state);
      });
    });

    this.body.querySelectorAll<HTMLButtonElement>('[data-manual]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = equipManual(this.getSelectedMember(state), btn.dataset.manual || null);
        this.cb.showToast(res.ok ? res.message || '' : res.reason);
        this.activeTab = 'martial';
        this.render();
      });
    });
  }

  renderMartialTab(state: GameState): void {
    const member = this.getSelectedMember(state);
    const listHtml = state.party
      .map(
        (m) => `<button type="button" class="list-item-btn ${m.id === member.id ? 'selected' : ''}" data-member="${m.id}">
          <div class="portrait-frame sm">${generatePortraitSvg(m.portrait)}</div>
          <div>
            <div style="font-weight:700;color:var(--gold-bright)">${m.name}</div>
            <div style="font-size:12px;color:var(--muted-text)">资质 ${m.aptitude}</div>
          </div>
        </button>`
      )
      .join('');

    const learnedHtml = (member.skills || [])
      .map((entry) => {
        const sk = SKILLS_RECORD[entry.id];
        if (!sk) return '';
        const pwr =
          sk.category === 'medical'
            ? `治疗 ${getSkillHealAtLevel(sk, entry.level)}`
            : sk.passive
              ? '被动双连击'
              : `威力 ${getSkillPowerAtLevel(sk, entry.level)}`;
        return `<div class="item-card">
          <div class="item-card-top">
            <span class="item-name">${sk.name}</span>
            <span class="item-tag">Lv.${entry.level}/10 · ${SKILL_CATEGORIES[sk.category]?.label || ''}</span>
          </div>
          <div class="item-desc">${pwr} ｜ 内力 ${sk.mpCost} ｜ ${ALIGNMENTS[sk.alignment]?.label || '调和'}</div>
          <div class="item-desc">${sk.description}</div>
        </div>`;
      })
      .join('');

    const manuals = state.inventory.filter((i) => ITEMS_RECORD[i.id]?.type === 'manual');
    const manualsHtml = manuals
      .map((entry) => {
        const m = ITEMS_RECORD[entry.id];
        if (!m || m.type !== 'manual') return '';
        const isCurrent = member.equippedManual === m.id;
        return `<div class="item-card">
          <div class="item-card-top">
            <span class="item-name">${m.name}</span>
            <span class="item-tag">${isCurrent ? '修炼中' : '可装备'}</span>
          </div>
          <div class="item-desc">${m.description}</div>
          <button type="button" class="wuxia-btn sm ${isCurrent ? 'ghost' : 'primary'}" data-train="${m.id}">
            ${isCurrent ? '正在修炼' : '设为修炼秘籍'}
          </button>
        </div>`;
      })
      .join('');

    this.body.innerHTML = `
      <div class="menu-split">
        <div class="list-col">${listHtml}</div>
        <div>
          <div class="panel-card">
            <div class="panel-title">${member.name} · 已掌握武学</div>
            <div class="item-grid">${learnedHtml}</div>
          </div>
          <div class="panel-card">
            <div class="panel-title">行囊武学秘籍（战斗胜利自动涨经验升级）</div>
            <div class="item-grid">${manualsHtml || '<div class="hint-text">暂无秘籍，可在宝箱、门派或任务中获取。</div>'}</div>
          </div>
        </div>
      </div>
    `;

    this.body.querySelectorAll<HTMLElement>('[data-member]').forEach((el) => {
      el.addEventListener('click', () => {
        if (el.dataset.member) this.selectedMemberId = el.dataset.member;
        this.renderMartialTab(state);
      });
    });

    this.body.querySelectorAll<HTMLButtonElement>('[data-train]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = equipManual(member, btn.dataset.train || null);
        this.cb.showToast(res.ok ? res.message || '' : res.reason);
        this.renderMartialTab(state);
      });
    });
  }

  renderBooksTab(state: GameState): void {
    const entries = getBookJournalEntries(state);
    const count = entries.filter((e) => e.collected).length;
    const cards = entries
      .map(
        (b) => `<div class="book-card ${b.collected ? 'collected' : ''}">
          <div style="margin-bottom:5px">
            <span class="book-char">${b.char}</span>
            <strong style="color:${b.collected ? 'var(--gold-bright)' : 'var(--muted-text)'}">${b.name}</strong>
          </div>
          <div class="item-desc">${b.collected ? '✓ 已入手，铭刻于圣堂之卷' : b.hint}</div>
        </div>`
      )
      .join('');

    this.body.innerHTML = `
      <div class="book-poem-banner">飞雪连天射白鹿 · 笑书神侠倚碧鸳（${count} / 14）</div>
      <div class="book-grid">${cards}</div>
      ${count >= 14 ? '<div class="aptitude-note" style="margin-top:14px;text-align:center">十四部天书已全部集齐！请前往【华山圣堂】开启华山论剑归乡终章！</div>' : ''}
    `;
  }

  renderMapTab(state: GameState): void {
    const collected = new Set(state.collectedBooks || []);
    const cards = LOCATIONS.map((loc) => {
      const discovered = state.discoveredLocations.includes(loc.id);
      const bookMark = loc.bookId ? (collected.has(loc.bookId) ? ' · 天书✓' : ' · 有天书') : '';
      const lockedBoat = Boolean(loc.requiresBoat && !state.hasBoat);
      return `<div class="map-loc-card ${discovered ? 'discovered' : ''}">
        <div class="item-card-top">
          <strong style="color:var(--gold-bright);font-size:14px">${loc.name}</strong>
          <span class="item-tag">${loc.region}</span>
        </div>
        <div class="item-desc">坐标 (${loc.x}, ${loc.y})${bookMark}</div>
        <button type="button" class="wuxia-btn sm ${discovered && !lockedBoat ? 'primary' : 'ghost'}" data-travel="${loc.id}" ${lockedBoat ? 'disabled' : ''}>
          ${lockedBoat ? '需船契渡海' : discovered ? '驿马速达' : '标记出发'}
        </button>
      </div>`;
    }).join('');

    this.body.innerHTML = `
      <div class="hint-text" style="text-align:left;margin-bottom:10px">点击任意地点可驿马速达（海岛需先赴「南贤居」领取船契）。</div>
      <div class="world-map-grid">${cards}</div>
    `;

    this.body.querySelectorAll<HTMLButtonElement>('[data-travel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const locId = btn.dataset.travel;
        if (!locId) return;
        this.close();
        this.cb.fastTravel(locId);
      });
    });
  }

  renderSaveTab(state: GameState): void {
    const slots = getSaveSlotSummaries();
    const html = slots
      .map((s) => {
        const info = s.empty
          ? '<span class="item-desc">空存档位</span>'
          : `<span class="item-desc">${s.playerName} · Lv.${s.level} · 天书 ${s.books}/14 · 银两 ${s.silver} · ${new Date(s.updatedAt).toLocaleString()}</span>`;
        return `<div class="save-slot-card">
          <div>
            <div style="font-weight:700;color:var(--gold-bright)">${s.label}</div>
            ${info}
          </div>
          <div style="display:flex;gap:6px">
            <button type="button" class="wuxia-btn sm primary" data-save="${s.slot}">保存</button>
            <button type="button" class="wuxia-btn sm" data-load="${s.slot}" ${s.empty ? 'disabled' : ''}>读取</button>
          </div>
        </div>`;
      })
      .join('');

    this.body.innerHTML = `
      ${html}
      <div class="panel-card">
        <div class="panel-title">导出 / 导入 JSON 存档</div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px">
          <button type="button" class="wuxia-btn sm" id="btn-export-json">复制存档代码</button>
          <button type="button" class="wuxia-btn sm" id="btn-import-json">从下方代码导入</button>
        </div>
        <textarea id="save-json-area" class="wuxia-input" style="height:80px;text-align:left;font-size:12px;font-family:monospace" placeholder="导出时会显示存档 JSON，或在此粘贴存档代码点击导入"></textarea>
      </div>
    `;

    this.body.querySelectorAll<HTMLButtonElement>('[data-save]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = Number(btn.dataset.save);
        saveGameToSlot(slot, state);
        this.cb.showToast(`已保存至存档位 ${slot === 0 ? '自动存档' : slot}。`);
        this.renderSaveTab(state);
      });
    });

    this.body.querySelectorAll<HTMLButtonElement>('[data-load]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = Number(btn.dataset.load);
        const loaded = loadGameFromSlot(slot);
        if (loaded) {
          this.cb.setState(loaded);
          this.close();
          this.cb.showToast(`已读取存档：${loaded.playerName}`);
        }
      });
    });

    this.body.querySelector<HTMLButtonElement>('#btn-export-json')?.addEventListener('click', () => {
      const area = this.body.querySelector<HTMLTextAreaElement>('#save-json-area');
      if (!area) return;
      const json = serializeState(state);
      area.value = json;
      area.select();
      try {
        navigator.clipboard?.writeText(json);
        this.cb.showToast('存档代码已复制到剪贴板！');
      } catch {
        this.cb.showToast('存档代码已生成，请手动复制。');
      }
    });

    this.body.querySelector<HTMLButtonElement>('#btn-import-json')?.addEventListener('click', () => {
      const area = this.body.querySelector<HTMLTextAreaElement>('#save-json-area');
      const raw = area?.value.trim() || '';
      if (!raw) return;
      try {
        const loaded = deserializeState(raw);
        this.cb.setState(loaded);
        this.close();
        this.cb.showToast(`已导入存档：${loaded.playerName}`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this.cb.showToast(`导入失败：${msg}`);
      }
    });
  }
}
