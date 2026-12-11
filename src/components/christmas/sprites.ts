// Pixel-art drawing helpers for the Santa Tree Jump canvas (cosmetic only — never used by the engine).
import { GROUND_Y, SANTA_X, WORLD_H, WORLD_W, type Tree } from '@/lib/christmas/engine';

const SANTA_PALETTE: Record<string, string> = {
  R: '#DC2626',
  W: '#FFFFFF',
  S: '#fcd5b0',
  K: '#111111',
  Y: '#FACC15',
};

const SANTA_TOP = [
  '......WW....',
  '.....RRRR...',
  '....RRRRRR..',
  '...RRRRRRRR.',
  '...WWWWWWWW.',
  '...WSSKSSKW.',
  '...WSSSSSSW.',
  '...WWWWWWWW.',
  '..WWWWWWWWWW',
  '..WRRRRRRRRW',
  '.RRRRRRRRRRR',
  '.KKKKYYKKKKK',
  '.RRRRRRRRRRR',
  '.RRRRRRRRRRR',
];
const SANTA_LEGS_A = ['..RRRR.RRRR.', '..KKKK.KKKK.'];
const SANTA_LEGS_B = ['..RRRRRRRR..', '..KKKKKKKK..'];
const PX = 3;
export const SANTA_SPRITE_W = 12 * PX;
export const SANTA_SPRITE_H = (SANTA_TOP.length + 2) * PX;

function drawRows(ctx: CanvasRenderingContext2D, rows: string[], x: number, y: number) {
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      ctx.fillStyle = SANTA_PALETTE[ch];
      ctx.fillRect(x + c * PX, y + r * PX, PX, PX);
    }
  }
}

export function drawSanta(ctx: CanvasRenderingContext2D, hgt: number, grounded: boolean, tick: number) {
  const x = SANTA_X - (SANTA_SPRITE_W - 26) / 2;
  const y = GROUND_Y - hgt - SANTA_SPRITE_H + 2;
  drawRows(ctx, SANTA_TOP, x, y);
  const legs = !grounded || Math.floor(tick / 6) % 2 === 0 ? SANTA_LEGS_A : SANTA_LEGS_B;
  drawRows(ctx, legs, x, y + SANTA_TOP.length * PX);
}

const TIER_GREENS = ['#14532d', '#166534', '#15803d'];

export function drawTree(ctx: CanvasRenderingContext2D, sx: number, t: Tree) {
  const W = t.w + 8;
  const H = t.h + 8;
  const cx = Math.round(sx + t.w / 2);
  const trunkH = 8;

  ctx.fillStyle = '#78350f';
  ctx.fillRect(cx - 4, GROUND_Y - trunkH, 8, trunkH);

  const tiers = H > 64 ? 3 : 2;
  const bodyH = H - trunkH;
  const step = tiers === 3 ? bodyH * 0.3 : bodyH * 0.42;
  const tierH = bodyH - (tiers - 1) * step;

  for (let i = 0; i < tiers; i++) {
    const yb = GROUND_Y - trunkH - i * step;
    const yt = yb - tierH;
    const tierW = W * (1 - i * 0.22);
    ctx.fillStyle = TIER_GREENS[i % 3];
    for (let y = Math.floor(yt); y < yb; y += 4) {
      const frac = (y - yt) / tierH;
      const rowW = Math.max(4, Math.round((tierW * (0.18 + 0.82 * frac)) / 4) * 4);
      ctx.fillRect(cx - rowW / 2, y, rowW, 4);
      // snow on the branch tips
      if (Math.floor(y / 4) % 3 === 0) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(cx - rowW / 2, y, 4, 4);
        ctx.fillRect(cx + rowW / 2 - 4, y, 4, 4);
        ctx.fillStyle = TIER_GREENS[i % 3];
      }
    }
  }

  // ornaments (crimson / white) — positions picked by the cosmetic `kind`
  const baseTierY = GROUND_Y - trunkH;
  const orn: [number, number, string][] = [
    [-0.18, 0.28, '#EF4444'],
    [0.14, 0.5, '#FFFFFF'],
    [-0.08, 0.72, '#EF4444'],
    [0.2, 0.84, '#EF4444'],
  ];
  for (let i = 0; i < orn.length; i++) {
    if ((i + t.kind) % 3 === 2) continue;
    const [ox, oy, col] = orn[i];
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(cx + ox * W - 2), Math.round(baseTierY - bodyH * (1 - oy) - 2), 4, 4);
  }

  // star
  const topY = GROUND_Y - H;
  ctx.fillStyle = '#FDE047';
  ctx.fillRect(cx - 2, topY - 6, 4, 4);
  ctx.fillRect(cx - 4, topY - 4, 8, 2);
  ctx.fillRect(cx - 2, topY - 10, 4, 4);
}

export interface Flake {
  x: number;
  y: number;
  r: number;
  v: number;
  d: number;
}

export function makeFlakes(n: number): Flake[] {
  const out: Flake[] = [];
  for (let i = 0; i < n; i++) {
    out.push({
      x: Math.random() * WORLD_W,
      y: Math.random() * WORLD_H,
      r: Math.random() < 0.2 ? 3 : 2,
      v: 0.4 + Math.random() * 1.1,
      d: Math.random() * Math.PI * 2,
    });
  }
  return out;
}

export function drawBackdrop(ctx: CanvasRenderingContext2D, dist: number, flakes: Flake[], animate: boolean) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // subtle grid (brand accent), slow parallax
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  const gx = -((dist * 0.15) % 40);
  for (let x = gx; x < WORLD_W; x += 40) ctx.fillRect(Math.round(x), 0, 1, GROUND_Y);
  for (let y = 20; y < GROUND_Y; y += 40) ctx.fillRect(0, y, WORLD_W, 1);

  // crimson pixel "moon" — echoes the red square in the logo
  ctx.fillStyle = 'rgba(239,68,68,0.10)';
  ctx.fillRect(804, 24, 64, 64);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(820, 40, 32, 32);
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(820, 40, 32, 8);

  // snowfall
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (const f of flakes) {
    if (animate) {
      f.y += f.v;
      f.x += Math.sin((f.d += 0.02)) * 0.4 - 0.6;
      if (f.y > GROUND_Y) {
        f.y = -4;
        f.x = Math.random() * WORLD_W;
      }
      if (f.x < -4) f.x = WORLD_W + 4;
    }
    ctx.fillRect(Math.round(f.x), Math.round(f.y), f.r, f.r);
  }

  // ground
  ctx.fillStyle = '#F3F4F6';
  ctx.fillRect(0, GROUND_Y, WORLD_W, 5);
  ctx.fillStyle = '#0a0a0a';
  ctx.fillRect(0, GROUND_Y + 5, WORLD_W, WORLD_H - GROUND_Y - 5);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  const off = -(dist % 48);
  for (let x = off; x < WORLD_W; x += 48) ctx.fillRect(Math.round(x), GROUND_Y + 5, 1, WORLD_H);
  ctx.fillRect(0, GROUND_Y + 28, WORLD_W, 1);
  ctx.fillRect(0, GROUND_Y + 50, WORLD_W, 1);
  // a few crimson pixel blocks in the ground grid
  ctx.fillStyle = '#DC2626';
  for (let k = 0; k < 4; k++) {
    const x = ((k * 311 - dist * 1.0) % (WORLD_W + 200) + (WORLD_W + 200)) % (WORLD_W + 200) - 100;
    ctx.fillRect(Math.round(x), GROUND_Y + 29, 8, 8);
  }
}
