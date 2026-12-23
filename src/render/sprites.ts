import type { Facing, PortraitSpec, SpriteSpec } from '../types.ts';

export type SpriteDrawOptions = {
  facing?: Facing;
  time?: number;
  isMoving?: boolean;
  isBoat?: boolean;
  isActive?: boolean;
  lunge?: number;
  hpRatio?: number | null;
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
    lunge = 0,
    hpRatio = null,
    team = null,
    name = '',
    poisoned = false,
  } = options;

  const s: SpriteSpec = sprite || { robe: '#2f5d87', trim: '#e6b85c', hair: '#1c1816', skin: '#edd0b0', weapon: 'none' };
  const bob = isMoving ? Math.abs(Math.sin(time * 0.015)) * 4 : Math.sin(time * 0.004 + sx * 0.05) * 1.4;
  const ox = lunge * (facing === 'e' ? 8 : facing === 'w' ? -8 : 0);
  const oy = lunge * (facing === 's' ? 4 : facing === 'n' ? -4 : 0);
  const x = sx + ox;
  const y = sy + oy;

  // Boat hull when sailing on water in overworld
  if (isBoat) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#734b28';
    ctx.beginPath();
    ctx.moveTo(x - 22, y - 1);
    ctx.quadraticCurveTo(x, y + 12, x + 22, y - 1);
    ctx.lineTo(x + 15, y - 8);
    ctx.lineTo(x - 15, y - 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d9b56c';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#f2e6cf';
    ctx.beginPath();
    ctx.moveTo(x - 2, y - 8);
    ctx.lineTo(x - 2, y - 34);
    ctx.quadraticCurveTo(x + 14, y - 22, x - 2, y - 10);
    ctx.fill();
    ctx.strokeStyle = '#6b4728';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - 2, y - 6);
    ctx.lineTo(x - 2, y - 36);
    ctx.stroke();
    return;
  }

  if (isActive) {
    ctx.strokeStyle = '#f4d27a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 17, 8.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.ellipse(x, y + 3, 12, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const bodyY = y - bob;

  // Robe / Torso
  ctx.fillStyle = s.robe;
  ctx.beginPath();
  ctx.moveTo(x - 10, bodyY + 1);
  ctx.lineTo(x - 7, bodyY - 21);
  ctx.lineTo(x + 7, bodyY - 21);
  ctx.lineTo(x + 10, bodyY + 1);
  ctx.closePath();
  ctx.fill();

  // Trim / Sash
  ctx.fillStyle = s.trim || '#e0b354';
  ctx.fillRect(x - 7.5, bodyY - 11, 15, 3);
  ctx.beginPath();
  ctx.moveTo(x - 2, bodyY - 21);
  ctx.lineTo(x + 2, bodyY - 21);
  ctx.lineTo(x, bodyY - 11);
  ctx.closePath();
  ctx.fill();

  // Head
  ctx.fillStyle = s.skin || '#eccfb2';
  ctx.beginPath();
  ctx.arc(x, bodyY - 27, 7.2, 0, Math.PI * 2);
  ctx.fill();

  // Hair & topknot
  ctx.fillStyle = s.hair || '#1c1816';
  ctx.beginPath();
  ctx.arc(x, bodyY - 29.5, 7.4, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, bodyY - 37.5, 3, 0, Math.PI * 2);
  ctx.fill();

  // Eyes (facing check)
  if (facing !== 'n') {
    ctx.fillStyle = '#1b1410';
    const ex = facing === 'e' ? 2 : facing === 'w' ? -2 : 0;
    ctx.fillRect(x - 3 + ex, bodyY - 27, 1.8, 1.8);
    ctx.fillRect(x + 1.2 + ex, bodyY - 27, 1.8, 1.8);
  }

  // Weapon silhouette
  if (s.weapon === 'sword' || s.weapon === 'blade') {
    ctx.strokeStyle = s.weapon === 'blade' ? '#d8dee6' : '#c7e3f5';
    ctx.lineWidth = s.weapon === 'blade' ? 2.6 : 1.8;
    ctx.beginPath();
    ctx.moveTo(x + 8, bodyY - 13);
    ctx.lineTo(x + 17, bodyY - 29);
    ctx.stroke();
  } else if (s.weapon === 'staff') {
    ctx.strokeStyle = '#6da86b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x + 10, bodyY + 1);
    ctx.lineTo(x + 12, bodyY - 34);
    ctx.stroke();
  }

  if (poisoned) {
    ctx.fillStyle = '#67e07e';
    ctx.beginPath();
    ctx.arc(x - 10, bodyY - 34 + Math.sin(time * 0.008) * 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  if (hpRatio !== null) {
    const bw = 34;
    const bx = x - bw / 2;
    const by = bodyY - 46;
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, 6);
    ctx.fillStyle = team === 'enemy' ? '#d94a38' : '#4ec48b';
    ctx.fillRect(bx, by, Math.max(0, Math.min(1, hpRatio)) * bw, 4);
  }

  if (name) {
    ctx.font = 'bold 11px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(10, 6, 4, 0.9)';
    const labelY = hpRatio !== null ? bodyY - 50 : bodyY - 44;
    ctx.strokeText(name, x, labelY);
    ctx.fillStyle = team === 'enemy' ? '#ffc4bc' : '#f7e6bf';
    ctx.fillText(name, x, labelY);
  }
}

export function generatePortraitSvg(portrait: Partial<PortraitSpec> = {}): string {
  const robe = portrait.robe || '#2f5d87';
  const accent = portrait.accent || '#e6b85c';
  const hair = portrait.hair || '#1c1816';
  const style = portrait.style || 'youth';
  const isFemale = portrait.gender === 'f';
  const isMonk = style === 'monk';
  const isElder = style === 'elder';

  const hairBlock = isMonk
    ? `<circle cx="50" cy="40" r="17" fill="#ecd0b2"/><circle cx="44" cy="28" r="1" fill="#886644"/><circle cx="50" cy="27" r="1" fill="#886644"/><circle cx="56" cy="28" r="1" fill="#886644"/>`
    : `<path d="M30 43 Q30 18 50 18 Q70 18 70 43 Q66 30 50 28 Q34 30 30 43 Z" fill="${hair}"/>
       ${isFemale
         ? `<path d="M31 38 L24 84 L38 80 Z" fill="${hair}"/><path d="M69 38 L76 84 L62 80 Z" fill="${hair}"/>
            <circle cx="50" cy="18" r="5" fill="${accent}"/>`
         : `<circle cx="50" cy="14" r="6" fill="${hair}"/><rect x="43" y="16" width="14" height="3.5" rx="1.5" fill="${accent}"/>`}`;

  const beard = isElder
    ? `<path d="M38 51 Q50 74 62 51 Q56 59 50 61 Q44 59 38 51 Z" fill="${hair}" opacity="0.92"/>`
    : '';

  return `<svg viewBox="0 0 100 108" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="bg" cx="50%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#4d3728"/>
        <stop offset="100%" stop-color="#17100b"/>
      </radialGradient>
    </defs>
    <rect width="100" height="108" fill="url(#bg)"/>
    <circle cx="50" cy="38" r="32" fill="${accent}" opacity="0.1"/>
    <path d="M12 108 Q18 68 50 66 Q82 68 88 108 Z" fill="${robe}"/>
    <path d="M36 68 L50 96 L64 68 L58 68 L50 84 L42 68 Z" fill="${accent}"/>
    <rect x="43" y="54" width="14" height="14" rx="4" fill="#e6c4a0"/>
    <ellipse cx="50" cy="41" rx="16.5" ry="18.5" fill="#f0d4b8"/>
    <path d="M39 36 Q43 33.5 47 36" stroke="${hair === '#f2f2f2' ? '#b8b8b8' : '#261d17'}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M53 36 Q57 33.5 61 36" stroke="${hair === '#f2f2f2' ? '#b8b8b8' : '#261d17'}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <ellipse cx="43.5" cy="41" rx="2.2" ry="1.8" fill="#1a1410"/>
    <ellipse cx="56.5" cy="41" rx="2.2" ry="1.8" fill="#1a1410"/>
    <path d="M45 50 Q50 ${isFemale ? '53.5' : '52'} 55 50" stroke="${isFemale ? '#c45b58' : '#8a5244'}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    ${beard}
    ${hairBlock}
  </svg>`;
}
