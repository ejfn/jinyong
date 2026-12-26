import type { VfxEvent, VfxType } from '../types.ts';
import { getLang } from '../i18n/index.ts';

type ActiveEffect = {
  type: VfxType;
  sx: number;
  sy: number;
  age: number;
  duration: number;
};

type FloatingText = {
  text: string;
  sx: number;
  sy: number;
  color: string;
  age: number;
  duration: number;
};

export class EffectsManager {
  effects: ActiveEffect[];
  texts: FloatingText[];
  shake: number;

  constructor() {
    this.effects = [];
    this.texts = [];
    this.shake = 0;
  }

  add(vfx: VfxEvent, sx: number, sy: number): void {
    if (vfx.shake) {
      this.shake = Math.max(this.shake, vfx.shake);
    }
    this.effects.push({
      type: vfx.type || 'palm',
      sx,
      sy,
      age: 0,
      duration: vfx.type === 'dragon' ? 760 : 540,
    });
    if (vfx.text) {
      this.texts.push({
        text: vfx.text,
        sx,
        sy: sy - 42,
        color: vfx.color || '#ffd166',
        age: 0,
        duration: 1180,
      });
    }
  }

  update(dt: number): void {
    this.shake = Math.max(0, this.shake - dt * 0.025);
    this.effects = this.effects.filter((e) => {
      e.age += dt;
      return e.age < e.duration;
    });
    this.texts = this.texts.filter((t) => {
      t.age += dt;
      return t.age < t.duration;
    });
  }

  render(ctx: CanvasRenderingContext2D): void {
    for (const e of this.effects) {
      const p = e.age / e.duration;
      const alpha = 1 - p;
      ctx.save();
      ctx.translate(e.sx, e.sy - 16);

      if (e.type === 'slash') {
        // Double gleaming sword-qi crescent + metallic sparks
        ctx.strokeStyle = `rgba(225, 248, 255, ${alpha})`;
        ctx.lineWidth = 5.5 * (1 - p * 0.55);
        ctx.beginPath();
        ctx.arc(0, 0, 18 + p * 28, -Math.PI * 0.9, -Math.PI * 0.05);
        ctx.stroke();

        ctx.strokeStyle = `rgba(140, 215, 255, ${alpha * 0.75})`;
        ctx.lineWidth = 2.6 * (1 - p * 0.4);
        ctx.beginPath();
        ctx.arc(2, 2, 12 + p * 22, -Math.PI * 0.75, Math.PI * 0.1);
        ctx.stroke();

        ctx.fillStyle = `rgba(255, 250, 220, ${alpha})`;
        for (let i = 0; i < 5; i++) {
          const ang = -Math.PI * 0.8 + i * 0.45;
          const dist = 16 + p * 34;
          ctx.fillRect(Math.cos(ang) * dist, Math.sin(ang) * dist, 2.5, 2.5);
        }
      } else if (e.type === 'dragon' || e.type === 'fire') {
        // Golden-crimson dragon qi shockwave + radial fire embers
        const r = 14 + p * 50;
        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, r);
        grad.addColorStop(0, `rgba(255, 244, 170, ${alpha})`);
        grad.addColorStop(0.5, `rgba(242, 130, 42, ${alpha * 0.78})`);
        grad.addColorStop(1, 'rgba(200, 45, 22, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        // Coiling golden dragon aura ring
        ctx.strokeStyle = `rgba(255, 224, 120, ${alpha * 0.9})`;
        ctx.lineWidth = 3 * (1 - p * 0.5);
        ctx.beginPath();
        ctx.ellipse(0, 2, r * 0.85, r * 0.44, p * 1.4, 0, Math.PI * 1.65);
        ctx.stroke();

        // Rising embers
        ctx.fillStyle = `rgba(255, 210, 95, ${alpha})`;
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2 + p * 1.8;
          const dist = 12 + p * 38;
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * dist, Math.sin(ang) * dist * 0.6 - p * 14, 2.4 * (1 - p * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (e.type === 'poison') {
        // Swirling emerald miasma cloud + toxic bubbles
        const r = 14 + p * 26;
        const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
        grad.addColorStop(0, `rgba(92, 232, 126, ${alpha * 0.45})`);
        grad.addColorStop(1, 'rgba(40, 120, 62, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(110, 238, 136, ${alpha * 0.78})`;
        for (let i = 0; i < 7; i++) {
          const ang = (i / 7) * Math.PI * 2 + p * 2.4;
          ctx.beginPath();
          ctx.arc(
            Math.cos(ang) * (10 + p * 24),
            Math.sin(ang) * (7 + p * 12) - p * 10,
            6.5 * (1 - p * 0.45),
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      } else if (e.type === 'heal') {
        // Rising jade-gold harmonic rings + motes
        for (let k = 0; k < 2; k++) {
          const offset = k * 10;
          ctx.strokeStyle = k === 0 ? `rgba(110, 238, 168, ${alpha})` : `rgba(244, 210, 122, ${alpha * 0.8})`;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(0, 12 - p * 28 - offset, 15 + p * 14, 7.5 + p * 6, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = `rgba(215, 255, 225, ${alpha})`;
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + p * 2;
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * 14, 8 - p * 34 + Math.sin(ang) * 6, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (e.type === 'ice') {
        // Crystalline 6-point frost star + diamond shards
        ctx.strokeStyle = `rgba(175, 232, 255, ${alpha})`;
        ctx.lineWidth = 2.8 * (1 - p * 0.35);
        for (let i = 0; i < 6; i++) {
          const ang = (i * Math.PI) / 3 + p * 1.1;
          const len = 14 + p * 28;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
          ctx.stroke();
        }
        ctx.strokeStyle = `rgba(230, 250, 255, ${alpha * 0.7})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 10 + p * 20, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Golden palm/fist shockwave rings + qi streaks
        ctx.strokeStyle = `rgba(244, 210, 122, ${alpha})`;
        ctx.lineWidth = 3.8 * (1 - p * 0.5);
        ctx.beginPath();
        ctx.arc(0, 0, 10 + p * 32, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 242, 195, ${alpha * 0.75})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, 5 + p * 20, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }

    for (const t of this.texts) {
      const p = t.age / t.duration;
      const alpha = Math.max(0, 1 - p * p);
      // Bouncy pop-in scale in the first 18% of lifetime
      const scale = p < 0.18 ? 0.75 + (p / 0.18) * 0.42 : 1.17 - Math.min(0.17, (p - 0.18) * 0.45);
      ctx.save();
      ctx.translate(t.sx, t.sy - p * 40);
      ctx.scale(scale, scale);
      ctx.globalAlpha = alpha;
      ctx.font =
        getLang() === 'en'
          ? '600 17px "EB Garamond", Georgia, serif'
          : '18px "WuxiaBrush", "WuxiaKaiti", serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.6;
      ctx.strokeStyle = '#120b07';
      ctx.strokeText(t.text, 0, 0);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, 0, 0);
      ctx.restore();
    }
  }
}
