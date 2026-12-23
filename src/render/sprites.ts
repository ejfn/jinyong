import type { Facing, PortraitSpec, SpriteSpec } from '../types.ts';

export type SpriteDrawOptions = {
  facing?: Facing;
  time?: number;
  isMoving?: boolean;
  isBoat?: boolean;
  isActive?: boolean;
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
    lunge = 0,
    hpRatio = null,
    mpRatio = null,
    team = null,
    name = '',
    poisoned = false,
  } = options;

  const s: SpriteSpec = sprite || { robe: '#2f5d87', trim: '#e6b85c', hair: '#1c1816', skin: '#edd0b0', weapon: 'none' };
  const stride = isMoving ? Math.sin(time * 0.016) : 0;
  const bob = isMoving ? Math.abs(stride) * 3.8 : Math.sin(time * 0.0038 + sx * 0.05) * 1.3;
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

    // Curved wooden hull
    ctx.fillStyle = '#6c4422';
    ctx.beginPath();
    ctx.moveTo(x - 24, y - 3 + rock);
    ctx.quadraticCurveTo(x, y + 13 + rock, x + 24, y - 3 + rock);
    ctx.lineTo(x + 16, y - 9 + rock);
    ctx.lineTo(x - 16, y - 9 + rock);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e0b86c';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Inner deck
    ctx.fillStyle = '#916236';
    ctx.beginPath();
    ctx.ellipse(x, y - 5 + rock, 15, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Billowing ribbed bamboo sail
    const billow = 14 + Math.sin(time * 0.005) * 2.5;
    ctx.fillStyle = '#f4e7ce';
    ctx.beginPath();
    ctx.moveTo(x - 3, y - 9 + rock);
    ctx.lineTo(x - 3, y - 36 + rock);
    ctx.quadraticCurveTo(x + billow, y - 24 + rock, x - 3, y - 10 + rock);
    ctx.closePath();
    ctx.fill();

    // Sail ribs
    ctx.strokeStyle = 'rgba(130, 92, 54, 0.55)';
    ctx.lineWidth = 0.9;
    for (const ry of [-16, -22, -28]) {
      ctx.beginPath();
      ctx.moveTo(x - 3, y + ry + rock);
      ctx.lineTo(x + billow * 0.45, y + ry + 1 + rock);
      ctx.stroke();
    }

    // Mast & red pennant
    ctx.strokeStyle = '#5e3c1f';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x - 3, y - 7 + rock);
    ctx.lineTo(x - 3, y - 39 + rock);
    ctx.stroke();

    ctx.fillStyle = '#c43a2d';
    ctx.beginPath();
    ctx.moveTo(x - 3, y - 39 + rock);
    ctx.lineTo(x + 6 + Math.sin(time * 0.008) * 2, y - 36.5 + rock);
    ctx.lineTo(x - 3, y - 34 + rock);
    ctx.closePath();
    ctx.fill();

    if (name) {
      ctx.font = 'bold 11px "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(10, 6, 4, 0.9)';
      ctx.strokeText(name, x, y - 44 + rock);
      ctx.fillStyle = '#f7e6bf';
      ctx.fillText(name, x, y - 44 + rock);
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

  // Boots / stride feet
  ctx.fillStyle = '#241b16';
  ctx.beginPath();
  ctx.ellipse(x - 3.5, y + 1 - Math.max(0, stride) * 2.5, 2.8, 1.8, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 3.5, y + 1 - Math.max(0, -stride) * 2.5, 2.8, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flowing sash tail behind body
  const sashSway = Math.sin(time * 0.006 + sx * 0.1) * 2.4 + (isMoving ? -stride * 2.5 : 0);
  ctx.strokeStyle = s.trim || '#e0b354';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x - 4, bodyY - 11);
  ctx.quadraticCurveTo(x - 10 + sashSway, bodyY - 5, x - 9 + sashSway * 1.4, bodyY + 1);
  ctx.stroke();

  // Wide hanfu sleeves & robe torso
  ctx.fillStyle = s.robe;
  ctx.beginPath();
  ctx.moveTo(x - 10.5, bodyY + 1);
  ctx.lineTo(x - 8, bodyY - 21);
  ctx.lineTo(x + 8, bodyY - 21);
  ctx.lineTo(x + 10.5, bodyY + 1);
  ctx.closePath();
  ctx.fill();

  // Subtle robe fold shading on right side
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.beginPath();
  ctx.moveTo(x + 1, bodyY - 21);
  ctx.lineTo(x + 8, bodyY - 21);
  ctx.lineTo(x + 10.5, bodyY + 1);
  ctx.lineTo(x + 2, bodyY + 1);
  ctx.closePath();
  ctx.fill();

  // Sleeves
  ctx.fillStyle = s.robe;
  ctx.beginPath();
  ctx.moveTo(x - 8, bodyY - 20);
  ctx.lineTo(x - 12.5, bodyY - 12);
  ctx.lineTo(x - 8, bodyY - 10);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 8, bodyY - 20);
  ctx.lineTo(x + 12.5, bodyY - 12);
  ctx.lineTo(x + 8, bodyY - 10);
  ctx.closePath();
  ctx.fill();

  // Crossed collar (交领) & waist sash
  ctx.fillStyle = s.trim || '#e0b354';
  ctx.fillRect(x - 8, bodyY - 11.5, 16, 3);
  ctx.strokeStyle = s.trim || '#e0b354';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x - 4.5, bodyY - 21);
  ctx.lineTo(x + 1.5, bodyY - 12);
  ctx.moveTo(x + 4.5, bodyY - 21);
  ctx.lineTo(x - 1, bodyY - 14.5);
  ctx.stroke();

  // Head
  ctx.fillStyle = s.skin || '#eccfb2';
  ctx.beginPath();
  ctx.arc(x, bodyY - 27.5, 7.2, 0, Math.PI * 2);
  ctx.fill();

  // Hair, side locks & topknot with crown band
  ctx.fillStyle = s.hair || '#1c1816';
  ctx.beginPath();
  ctx.arc(x, bodyY - 30, 7.5, Math.PI * 0.92, Math.PI * 2.08);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, bodyY - 38, 3.1, 0, Math.PI * 2);
  ctx.fill();
  // Hair crown / ribbon
  ctx.fillStyle = s.trim || '#e0b354';
  ctx.fillRect(x - 3, bodyY - 36.2, 6, 1.8);

  // Eyes (facing check)
  if (facing !== 'n') {
    ctx.fillStyle = '#1b1410';
    const ex = facing === 'e' ? 2.2 : facing === 'w' ? -2.2 : 0;
    ctx.fillRect(x - 3 + ex, bodyY - 27.5, 1.8, 1.9);
    ctx.fillRect(x + 1.2 + ex, bodyY - 27.5, 1.8, 1.9);
  }

  // Detailed weapon silhouette
  if (s.weapon === 'sword') {
    // Jian sword with guard & red tassel
    ctx.strokeStyle = '#d4ecfc';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(x + 8, bodyY - 14);
    ctx.lineTo(x + 18, bodyY - 31);
    ctx.stroke();
    ctx.strokeStyle = '#f4d27a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 6, bodyY - 15.5);
    ctx.lineTo(x + 10.5, bodyY - 12.5);
    ctx.stroke();
    ctx.strokeStyle = '#d94a38';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + 7, bodyY - 12);
    ctx.lineTo(x + 5, bodyY - 8);
    ctx.stroke();
  } else if (s.weapon === 'blade') {
    // Curved broadsword dao
    ctx.strokeStyle = '#dce4ec';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(x + 8, bodyY - 13);
    ctx.quadraticCurveTo(x + 16, bodyY - 21, x + 17, bodyY - 31);
    ctx.stroke();
    ctx.strokeStyle = '#e0b354';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 6, bodyY - 14);
    ctx.lineTo(x + 10, bodyY - 12);
    ctx.stroke();
  } else if (s.weapon === 'staff') {
    // Bamboo / martial staff with gold ferrule
    ctx.strokeStyle = '#6da86b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x + 10, bodyY + 1);
    ctx.lineTo(x + 12.5, bodyY - 35);
    ctx.stroke();
    ctx.strokeStyle = '#f4d27a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 11.2, bodyY - 29);
    ctx.lineTo(x + 13.4, bodyY - 29);
    ctx.stroke();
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
    const by = bodyY - 48;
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
    ctx.font = 'bold 11px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = 'rgba(10, 6, 4, 0.92)';
    const labelY = hpRatio !== null ? bodyY - 53 : bodyY - 45;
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
  const browColor = hair === '#f2f2f2' ? '#c2c2c2' : '#261d17';

  const hairBlock = isMonk
    ? `<circle cx="50" cy="40" r="17.5" fill="#eccfb2"/>
       <circle cx="43.5" cy="27.5" r="1.1" fill="#8b6944"/><circle cx="50" cy="26.5" r="1.1" fill="#8b6944"/><circle cx="56.5" cy="27.5" r="1.1" fill="#8b6944"/>
       <circle cx="45" cy="30.5" r="1" fill="#8b6944"/><circle cx="50" cy="29.8" r="1" fill="#8b6944"/><circle cx="55" cy="30.5" r="1" fill="#8b6944"/>`
    : `<path d="M29 44 Q29 17 50 17 Q71 17 71 44 Q66 30 50 28 Q34 30 29 44 Z" fill="${hair}"/>
       ${
         isFemale
           ? `<path d="M31 38 Q26 62 22 86 L37 82 Z" fill="${hair}"/>
              <path d="M69 38 Q74 62 78 86 L63 82 Z" fill="${hair}"/>
              <circle cx="50" cy="17" r="5.5" fill="${hair}"/>
              <line x1="36" y1="18" x2="64" y2="15" stroke="${accent}" stroke-width="2" stroke-linecap="round"/>
              <circle cx="64" cy="15" r="2.6" fill="${accent}"/>`
           : `<circle cx="50" cy="13.5" r="6.2" fill="${hair}"/>
              <rect x="42.5" y="15.5" width="15" height="3.8" rx="1.6" fill="${accent}"/>
              <circle cx="50" cy="17.4" r="1.4" fill="#fff3d1"/>`
       }`;

  const beard = isElder
    ? `<path d="M37 51 Q50 77 63 51 Q56 60 50 62 Q44 60 37 51 Z" fill="${hair}" opacity="0.93"/>
       <path d="M41 49 Q50 53 59 49" stroke="${hair}" stroke-width="2" fill="none" stroke-linecap="round"/>`
    : '';

  return `<svg viewBox="0 0 100 108" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="pbg" cx="50%" cy="32%" r="70%">
        <stop offset="0%" stop-color="#5a3f2d"/>
        <stop offset="65%" stop-color="#2b1c14"/>
        <stop offset="100%" stop-color="#140d09"/>
      </radialGradient>
      <linearGradient id="skinShade" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f5dac0"/>
        <stop offset="100%" stop-color="#dfb792"/>
      </linearGradient>
    </defs>
    <rect width="100" height="108" fill="url(#pbg)"/>
    <path d="M0 78 Q24 58 48 70 Q72 56 100 74 L100 108 L0 108 Z" fill="#1b120d" opacity="0.45"/>
    <circle cx="50" cy="36" r="32" fill="${accent}" opacity="0.12"/>
    <path d="M10 108 Q16 68 50 65 Q84 68 90 108 Z" fill="${robe}"/>
    <path d="M50 65 Q84 68 90 108 L52 108 Z" fill="#000" opacity="0.14"/>
    <path d="M35 67 L50 97 L65 67 L59 67 L50 85 L41 67 Z" fill="${accent}"/>
    <path d="M39 67 L50 88 L61 67" stroke="#f7e6bf" stroke-width="1.4" fill="none" opacity="0.7"/>
    <rect x="43" y="54" width="14" height="14" rx="4" fill="#dfba95"/>
    <ellipse cx="50" cy="41" rx="16.5" ry="18.8" fill="url(#skinShade)"/>
    <path d="M38.5 36 Q43 33 47.5 35.8" stroke="${browColor}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M52.5 35.8 Q57 33 61.5 36" stroke="${browColor}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <ellipse cx="43.5" cy="41.2" rx="2.3" ry="1.9" fill="#1a1410"/>
    <ellipse cx="56.5" cy="41.2" rx="2.3" ry="1.9" fill="#1a1410"/>
    <circle cx="42.8" cy="40.5" r="0.65" fill="#fff"/>
    <circle cx="55.8" cy="40.5" r="0.65" fill="#fff"/>
    <path d="M49.5 42 L48.8 46.5 L51.2 46.8" stroke="#be926e" stroke-width="1.1" fill="none" stroke-linecap="round"/>
    <path d="M45 50.5 Q50 ${isFemale ? '54' : '52.2'} 55 50.5" stroke="${isFemale ? '#c45552' : '#8a5042'}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    ${beard}
    ${hairBlock}
    <rect x="1.5" y="1.5" width="97" height="105" fill="none" stroke="${accent}" stroke-opacity="0.22" stroke-width="1.2"/>
  </svg>`;
}
