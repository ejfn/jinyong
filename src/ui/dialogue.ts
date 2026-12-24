import type { DialogueChoice, DialogueShowOptions } from '../types.ts';
import { generatePortraitSvg } from '../render/sprites.ts';
import { byId } from './dom.ts';
import { t } from '../i18n/index.ts';

export class DialogueUI {
  box: HTMLElement;
  portraitEl: HTMLElement;
  speakerEl: HTMLElement;
  roleEl: HTMLElement;
  textEl: HTMLElement;
  choicesEl: HTMLElement;
  nextHintEl: HTMLElement;
  active: boolean;
  fullText: string;
  shownChars: number;
  typeTimer: ReturnType<typeof setInterval> | null;
  onAdvance: (() => void) | null;
  hasChoices: boolean;

  constructor() {
    this.box = byId('dialogue-box');
    this.portraitEl = byId('dialogue-portrait');
    this.speakerEl = byId('dialogue-speaker');
    this.roleEl = byId('dialogue-role');
    this.textEl = byId('dialogue-text');
    this.choicesEl = byId('dialogue-choices');
    this.nextHintEl = byId('dialogue-next-hint');

    this.active = false;
    this.fullText = '';
    this.shownChars = 0;
    this.typeTimer = null;
    this.onAdvance = null;
    this.hasChoices = false;

    this.box.addEventListener('click', (e) => {
      if ((e.target as HTMLElement | null)?.closest('button')) return;
      this.advance();
    });
  }

  show({ speaker, role, portrait, text, choices, onAdvance }: DialogueShowOptions): void {
    this.active = true;
    this.fullText = text || '';
    this.shownChars = 0;
    this.onAdvance = onAdvance || null;
    this.hasChoices = Boolean(choices && choices.length > 0);

    this.speakerEl.textContent = speaker ? t(speaker) : '';
    this.roleEl.textContent = role ? t(role) : '';
    this.portraitEl.innerHTML = generatePortraitSvg(portrait, speaker || '');

    this.choicesEl.innerHTML = '';
    this.choicesEl.classList.add('hidden');
    this.nextHintEl.classList.toggle('hidden', this.hasChoices);

    this.box.classList.remove('hidden');
    this.clearTimer();

    if (this.hasChoices && choices) {
      this.textEl.textContent = this.fullText;
      this.shownChars = this.fullText.length;
      this.renderChoices(choices);
      return;
    }

    this.textEl.textContent = '';
    this.typeTimer = setInterval(() => {
      this.shownChars += 2;
      if (this.shownChars >= this.fullText.length) {
        this.textEl.textContent = this.fullText;
        this.clearTimer();
      } else {
        this.textEl.textContent = this.fullText.slice(0, this.shownChars);
      }
    }, 24);
  }

  renderChoices(choices: DialogueChoice[]): void {
    this.choicesEl.innerHTML = '';
    for (const c of choices) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wuxia-btn sm primary';
      btn.textContent = t(c.label);
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        c.onSelect();
      });
      this.choicesEl.appendChild(btn);
    }
    this.choicesEl.classList.remove('hidden');
  }

  advance(): void {
    if (!this.active || this.hasChoices) return;
    if (this.shownChars < this.fullText.length) {
      this.clearTimer();
      this.shownChars = this.fullText.length;
      this.textEl.textContent = this.fullText;
      return;
    }
    const cb = this.onAdvance;
    this.onAdvance = null;
    if (cb) cb();
  }

  hide(): void {
    this.clearTimer();
    this.active = false;
    this.hasChoices = false;
    this.onAdvance = null;
    this.box.classList.add('hidden');
  }

  clearTimer(): void {
    if (this.typeTimer) {
      clearInterval(this.typeTimer);
      this.typeTimer = null;
    }
  }
}
