import type { BgmTheme, SfxName } from '../types.ts';

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}

type BgmPattern = {
  bpm: number;
  notes: number[];
  type: OscillatorType;
  vol: number;
};

// Procedural Web Audio API wuxia pentatonic synthesizer
const PENTATONIC: number[] = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

const BGM_PATTERNS: Record<BgmTheme, BgmPattern> = {
  title: { bpm: 66, notes: [0, 2, 4, 5, 4, 2, 1, 2, 4, 6, 5, 4, 2, 1, 0, -1], type: 'triangle', vol: 0.045 },
  overworld: { bpm: 84, notes: [2, 4, 5, 4, 7, 5, 4, 2, 1, 2, 4, 2, 0, -1, 1, 2], type: 'triangle', vol: 0.04 },
  scene: { bpm: 74, notes: [0, 1, 2, 4, 2, 1, 0, -1, 2, 3, 4, 5, 4, 2, 1, -1], type: 'sine', vol: 0.038 },
  battle: { bpm: 132, notes: [4, 4, 5, 4, 7, 5, 4, 2, 3, 4, 6, 5, 4, 2, 1, 4], type: 'sawtooth', vol: 0.025 },
  victory: { bpm: 112, notes: [0, 2, 4, 5, 7, 5, 7, 8, -1, -1], type: 'triangle', vol: 0.045 },
};

class WuxiaAudio {
  ctx: AudioContext | null;
  muted: boolean;
  currentTheme: BgmTheme | null;
  bgmTimer: ReturnType<typeof setInterval> | null;
  stepIdx: number;

  constructor() {
    this.ctx = null;
    this.muted = false;
    this.currentTheme = null;
    this.bgmTimer = null;
    this.stepIdx = 0;
  }

  ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  unlock(): void {
    this.ensureContext();
    if (this.currentTheme && !this.bgmTimer && !this.muted) {
      this.playBgm(this.currentTheme);
    }
  }

  setMuted(muted: boolean): boolean {
    this.muted = muted;
    if (this.muted) {
      this.stopBgmTimer();
    } else if (this.currentTheme) {
      this.playBgm(this.currentTheme);
    }
    return this.muted;
  }

  toggleMute(): boolean {
    return this.setMuted(!this.muted);
  }

  stopBgmTimer(): void {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  playBgm(theme: BgmTheme): void {
    this.currentTheme = theme;
    this.stopBgmTimer();
    if (this.muted || !BGM_PATTERNS[theme]) return;
    const pattern = BGM_PATTERNS[theme];
    const intervalMs = Math.round((60 / pattern.bpm) * 1000);
    this.stepIdx = 0;

    const tick = (): void => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const n = pattern.notes[this.stepIdx % pattern.notes.length];
      this.stepIdx++;
      if (n < 0) return;
      const freq = PENTATONIC[n % PENTATONIC.length];
      this.playTone(freq, (intervalMs / 1000) * 0.9, pattern.type, pattern.vol, freq * 0.996);
    };

    this.bgmTimer = setInterval(tick, intervalMs);
  }

  playTone(
    freq: number,
    duration = 0.14,
    type: OscillatorType = 'triangle',
    gainPeak = 0.08,
    endFreq: number | null = null
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq && endFreq > 0) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio failures gracefully
    }
  }

  sfx(name: SfxName): void {
    if (this.muted) return;
    switch (name) {
      case 'click':
        this.playTone(620, 0.06, 'triangle', 0.05, 420);
        break;
      case 'step':
        this.playTone(150, 0.045, 'sine', 0.025, 110);
        break;
      case 'slash':
        this.playTone(760, 0.12, 'sawtooth', 0.05, 180);
        break;
      case 'palm':
        this.playTone(220, 0.18, 'triangle', 0.09, 75);
        break;
      case 'fire':
        this.playTone(320, 0.24, 'sawtooth', 0.05, 120);
        setTimeout(() => this.playTone(540, 0.18, 'triangle', 0.04, 180), 40);
        break;
      case 'poison':
        this.playTone(280, 0.2, 'sine', 0.05, 190);
        setTimeout(() => this.playTone(210, 0.2, 'sine', 0.045, 140), 60);
        break;
      case 'heal':
        this.playTone(440, 0.14, 'sine', 0.06, 523);
        setTimeout(() => this.playTone(659, 0.22, 'sine', 0.06, 784), 80);
        break;
      case 'chest':
        this.playTone(523, 0.11, 'triangle', 0.07);
        setTimeout(() => this.playTone(659, 0.11, 'triangle', 0.07), 80);
        setTimeout(() => this.playTone(784, 0.22, 'triangle', 0.08), 160);
        break;
      case 'levelup':
        [392, 523, 659, 784].forEach((f, i) => {
          setTimeout(() => this.playTone(f, 0.18, 'triangle', 0.07), i * 85);
        });
        break;
      case 'book':
        [262, 330, 392, 523, 659, 784].forEach((f, i) => {
          setTimeout(() => this.playTone(f, 0.28, 'triangle', 0.08), i * 95);
        });
        break;
      case 'gallop': {
        // Two-stride hoofbeat cadence for fast-travel relay transition
        const beats: [number, number, number][] = [
          [0, 140, 0.075],
          [85, 118, 0.06],
          [200, 152, 0.085],
          [380, 140, 0.07],
          [465, 114, 0.055],
          [580, 148, 0.08],
        ];
        for (const [delay, freq, vol] of beats) {
          setTimeout(() => this.playTone(freq, 0.055, 'triangle', vol, freq * 0.55), delay);
        }
        break;
      }
      default:
        break;
    }
  }
}

export const audio = new WuxiaAudio();
