import type { Facing, PortraitSpec, SpriteSpec } from '../types.ts';
import {
  getCharacterSpriteImage,
  resolveCharacterSpriteKey,
} from './characterSprites.ts';
import { PORTRAIT_URLS, resolvePortraitKey } from './portraitSprites.ts';
import { getLang, t } from '../i18n/index.ts';

function getNameplateFont(): string {
  if (getLang() === 'en') {
    return '600 13px "EB Garamond", Georgia, "LXGW WenKai TC", serif';
  }
  return 'bold 12px "LXGW WenKai TC", "WuxiaKaiti", "EB Garamond", Georgia, serif';
}

function wrapNameplateLines(label: string): string[] {
  if (getLang() !== 'en' || label.length <= 14 || !label.includes(' ')) {
    return [label];
  }
  const words = label.split(' ');
  let bestSplit = 1;
  let bestScore = Infinity;
  for (let i = 1; i < words.length; i++) {
    const line1 = words.slice(0, i).join(' ');
    const line2 = words.slice(i).join(' ');
    const score = Math.max(line1.length, line2.length);
    if (score < bestScore) {
      bestScore = score;
      bestSplit = i;
    }
  }
  return [words.slice(0, bestSplit).join(' '), words.slice(bestSplit).join(' ')];
}

function drawNameplate(
  ctx: CanvasRenderingContext2D,
  name: string,
  x: number,
  bottomY: number,
  fillStyle: string,
  lineWidth: number,
  strokeStyle: string
): void {
  const label = t(name);
  const lines = wrapNameplateLines(label);
  const lineHeight = 13;
  ctx.font = getNameplateFont();
  ctx.textAlign = 'center';
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = strokeStyle;
  ctx.fillStyle = fillStyle;
  for (let i = 0; i < lines.length; i++) {
    const ly = bottomY - (lines.length - 1 - i) * lineHeight;
    ctx.strokeText(lines[i], x, ly);
    ctx.fillText(lines[i], x, ly);
  }
}

export type SpriteDrawOptions = {
  facing?: Facing;
  time?: number;
  isMoving?: boolean;
  isBoat?: boolean;
  isActive?: boolean;
  isPlayer?: boolean;
  inBattle?: boolean;
  lunge?: number;
  hpRatio?: number | null;
  mpRatio?: number | null;
  team?: 'ally' | 'enemy' | null;
  name?: string;
  poisoned?: boolean;
};

export function drawCharacterSprite(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  sprite?: SpriteSpec,
  options: SpriteDrawOptions = {}
): void {
  const {
    facing = 's',
    time = 0,
    isMoving = false,
    isBoat = false,
    isActive = false,
    isPlayer = false,
    inBattle = false,
    lunge = 0,
    hpRatio = null,
    mpRatio = null,
    team = null,
    name = '',
    poisoned = false,
  } = options;

  const s: SpriteSpec = sprite || { robe: '#2f5d87', trim: '#e6b85c', hair: '#1c1816', skin: '#edd0b0', weapon: 'none' };
  const stride = isMoving ? Math.sin(time * 0.015) : 0;
  const baseKey = isPlayer ? 'hero' : resolveCharacterSpriteKey(name, s);
  const walkPhase = baseKey === 'hero' && isMoving ? Math.floor(time / 135) % 4 : -1;
  const bob =
    walkPhase >= 0
      ? walkPhase === 1 || walkPhase === 3
        ? 1.1
        : 0
      : isMoving
        ? Math.abs(stride) * 1.4
        : Math.sin(time * 0.0038 + sx * 0.05) * 0.9;
  const ox = lunge * (facing === 'e' ? 9 : facing === 'w' ? -9 : 0);
  const oy = lunge * (facing === 's' ? 4.5 : facing === 'n' ? -4.5 : 0);
  const x = sx + ox;
  const y = sy + oy;

  // Traditional Chinese wooden junk / sampan when sailing on water in overworld
  if (isBoat) {
    const rock = Math.sin(time * 0.004) * 1.6;
    // Water wake ripples
    ctx.strokeStyle = 'rgba(215, 245, 255, 0.42)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 25 + Math.sin(time * 0.005) * 2, 11, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Hull shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 22, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const isBackBoat = facing === 'n' || facing === 'w';
    const boatImg = getCharacterSpriteImage(isBackBoat ? 'boat_back' : 'boat');
    if (boatImg) {
      const drawH = 62;
      const drawW = (boatImg.naturalWidth / boatImg.naturalHeight) * drawH;
      const flipBoat = facing === 'e' || facing === 'w';
      const prevSmooth = ctx.imageSmoothingEnabled;
      const prevQuality = ctx.imageSmoothingQuality;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (flipBoat) {
        ctx.save();
        ctx.translate(x, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(boatImg, -drawW / 2, y + 12 - drawH + rock, drawW, drawH);
        ctx.restore();
      } else {
        ctx.drawImage(boatImg, x - drawW / 2, y + 12 - drawH + rock, drawW, drawH);
      }
      ctx.imageSmoothingEnabled = prevSmooth;
      ctx.imageSmoothingQuality = prevQuality;
    } else {
      ctx.fillStyle = '#6c4422';
      ctx.beginPath();
      ctx.ellipse(x, y - 2 + rock, 20, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (name) {
      drawNameplate(ctx, name, x, y - 52 + rock, '#f7e6bf', 3, 'rgba(10, 6, 4, 0.9)');
    }
    return;
  }

  // Active battle turn pulsing golden aura ring
  if (isActive) {
    const pulse = 0.65 + Math.sin(time * 0.007) * 0.3;
    ctx.strokeStyle = `rgba(244, 210, 122, ${pulse})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 18 + Math.sin(time * 0.006) * 1.5, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 240, 180, ${pulse * 0.55})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 13, 6.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Soft directional ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(x + 1, y + 3, 12.5, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const bodyY = y - bob;
  const isBackFacing = facing === 'n' || facing === 'w';
  let charKey = baseKey;
  let hasWalkFrames = false;

  if (baseKey === 'hero') {
    if (inBattle) {
      charKey = 'hero_battle';
    } else {
      hasWalkFrames = true;
      if (isMoving) {
        if (isBackFacing) {
          charKey = walkPhase === 0 ? 'hero_walk_b1' : walkPhase === 2 ? 'hero_walk_b2' : 'hero_back';
        } else {
          charKey = walkPhase === 0 ? 'hero_walk_f1' : walkPhase === 2 ? 'hero_walk_f2' : 'hero';
        }
      } else {
        charKey = isBackFacing ? 'hero_back' : 'hero';
      }
    }
  }

  if (baseKey === 'yang_guo' && (facing === 'e' || facing === 'n')) {
    charKey = 'yang_guo_east';
  }

  const charImg = getCharacterSpriteImage(charKey);

  if (charImg) {
    const drawH = baseKey === 'hero' ? (inBattle ? 55 : 53) : 50;
    const drawW = (charImg.naturalWidth / charImg.naturalHeight) * drawH;
    // All base sprites face screen-left ('s' = down-left / South for front, 'w' = up-left for back).
    // Flip horizontally when facing screen-right ('e' = down-right / East for front, 'n' = up-right for back).
    // Exception: Yang Guo swaps to a dedicated East-facing sprite so his missing right arm stays canonical.
    const flipX = baseKey === 'yang_guo' ? false : facing === 'e' || facing === 'n';
    const tilt = isMoving && !hasWalkFrames ? stride * 0.04 : 0;
    const prevSmooth = ctx.imageSmoothingEnabled;
    const prevQuality = ctx.imageSmoothingQuality;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.save();
    ctx.translate(x, bodyY + 4);
    if (tilt !== 0) ctx.rotate(tilt);
    if (flipX) ctx.scale(-1, 1);
    ctx.drawImage(charImg, -drawW / 2, -drawH, drawW, drawH);
    ctx.restore();

    ctx.imageSmoothingEnabled = prevSmooth;
    ctx.imageSmoothingQuality = prevQuality;
  } else {
    // Brief fallback while sprite decodes on first paint
    ctx.fillStyle = s.robe;
    ctx.fillRect(x - 8, bodyY - 22, 16, 22);
    ctx.fillStyle = s.skin || '#eccfb2';
    ctx.beginPath();
    ctx.arc(x, bodyY - 28, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Poison miasma bubbles
  if (poisoned) {
    ctx.fillStyle = '#67e07e';
    const py1 = bodyY - 34 + Math.sin(time * 0.008) * 2.5;
    const py2 = bodyY - 28 + Math.cos(time * 0.009) * 2;
    ctx.beginPath();
    ctx.arc(x - 10, py1, 2.8, 0, Math.PI * 2);
    ctx.arc(x - 13, py2, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Battle HP (+ optional MP) bar
  if (hpRatio !== null) {
    const bw = 36;
    const bx = x - bw / 2;
    const by = bodyY - 56;
    const hasMp = mpRatio !== null && mpRatio !== undefined;
    const totalH = hasMp ? 9 : 6;
    ctx.fillStyle = 'rgba(10, 6, 4, 0.82)';
    ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, totalH + 2);
    ctx.strokeStyle = 'rgba(224, 179, 84, 0.4)';
    ctx.lineWidth = 0.7;
    ctx.strokeRect(bx - 1.5, by - 1.5, bw + 3, totalH + 2);

    const hpW = Math.max(0, Math.min(1, hpRatio)) * bw;
    ctx.fillStyle = team === 'enemy' ? '#d94a38' : '#4ec48b';
    ctx.fillRect(bx, by, hpW, 4);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(bx, by, hpW, 1.2);

    if (hasMp) {
      const mpW = Math.max(0, Math.min(1, mpRatio)) * bw;
      ctx.fillStyle = '#4ea7df';
      ctx.fillRect(bx, by + 5, mpW, 2.5);
    }
  }

  if (name) {
    const labelY = hpRatio !== null ? bodyY - 62 : bodyY - 52;
    drawNameplate(
      ctx,
      name,
      x,
      labelY,
      team === 'enemy' ? '#ffc4bc' : '#f7e6bf',
      3.2,
      'rgba(10, 6, 4, 0.92)'
    );
  }
}

export function generatePortraitSvg(portrait: Partial<PortraitSpec> = {}, name = ''): string {
  const key = resolvePortraitKey(name, portrait);
  const url = PORTRAIT_URLS[key];
  const accent = portrait.accent || '#e6b85c';
  const robe = portrait.robe || '#2f5d87';
  const safeAlt = t(name || 'ui.character').replace(/"/g, '&quot;');
  return `<div class="pixel-portrait" style="--portrait-accent:${accent};--portrait-robe:${robe}"><img src="${url}" alt="${safeAlt}" class="pixel-portrait-img" draggable="false"/></div>`;
}
