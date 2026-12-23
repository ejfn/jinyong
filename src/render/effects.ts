import type { VfxEvent, VfxType } from '../types.ts';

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
      duration: vfx.type === 'dragon' ? 680 : 480,
    });
    if (vfx.text) {
      this.texts.push({
        text: vfx.text,
        sx,
        sy: sy - 40,
        color: vfx.color || '#ffd166',
        age: 0,
        duration: 1100,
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
        ctx.strokeStyle = `rgba(220, 245, 255, ${alpha})`;
        ctx.lineWidth = 5 * (1 - p * 0.5);
        ctx.beginPath();
        ctx.arc(0, 0, 18 + p * 26, -Math.PI * 0.85, -Math.PI * 0.05);
        ctx.stroke();
      } else if (e.type === 'dragon' || e.type === 'fire') {
        const r = 12 + p * 44;
        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, r);
        grad.addColorStop(0, `rgba(255, 232, 130, ${alpha})`);
        grad.addColorStop(0.6, `rgba(230, 95, 38, ${alpha * 0.7})`);
        grad.addColorStop(1, 'rgba(230, 95, 38, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'poison') {
        ctx.fillStyle = `rgba(92, 224, 118, ${alpha * 0.65})`;
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + p * 2;
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * (10 + p * 22), Math.sin(ang) * (8 + p * 12), 7 * (1 - p * 0.4), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (e.type === 'heal') {
        ctx.strokeStyle = `rgba(110, 238, 168, ${alpha})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(0, 12 - p * 24, 16 + p * 12, 8 + p * 6, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (e.type === 'ice') {
        ctx.strokeStyle = `rgba(155, 222, 255, ${alpha})`;
        ctx.lineWidth = 3;
        for (let i = 0; i < 4; i++) {
          const ang = (i * Math.PI) / 2 + p * 1.5;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(ang) * (12 + p * 26), Math.sin(ang) * (12 + p * 26));
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = `rgba(244, 210, 122, ${alpha})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, 10 + p * 30, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }

    for (const t of this.texts) {
      const p = t.age / t.duration;
      const alpha = Math.max(0, 1 - p * p);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = 'bold 16px "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#120b07';
      const y = t.sy - p * 36;
      ctx.strokeText(t.text, t.sx, y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.sx, y);
      ctx.restore();
    }
  }
}
