// Pixel-art drawing helpers for the Santa Tree Jump canvas (cosmetic only — never used by the engine).
// The look evolves with the score: see STAGES / themeAt().
import { DUCK_H, GROUND_Y, SANTA_H, SANTA_X, WORLD_H, WORLD_W, type Tree } from '@/lib/christmas/engine';

/* ------------------------------------------------------------------ */
/* colour helpers + score-driven theme                                  */
/* ------------------------------------------------------------------ */
export type RGB = [number, number, number];

const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const css = (c: RGB, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

interface Stage {
  name: string;
  at: number; // score at which this stage is fully reached
  skyTop: RGB;
  skyBot: RGB;
  accent: RGB; // glow colour
  tree: [RGB, RGB, RGB];
  snow: RGB; // flakes + branch tips
  ground: RGB;
}

const STAGES: Stage[] = [
  {
    name: 'MIDNIGHT',
    at: 0,
    skyTop: [0, 0, 0],
    skyBot: [30, 4, 8],
    accent: [239, 68, 68],
    tree: [[20, 83, 45], [22, 101, 52], [21, 128, 61]],
    snow: [255, 255, 255],
    ground: [243, 244, 246],
  },
  {
    name: 'AURORA',
    at: 100,
    skyTop: [1, 8, 12],
    skyBot: [4, 40, 38],
    accent: [45, 212, 191],
    tree: [[10, 110, 80], [16, 150, 105], [52, 200, 150]],
    snow: [190, 255, 240],
    ground: [204, 251, 241],
  },
  {
    name: 'VIOLET DUSK',
    at: 250,
    skyTop: [6, 2, 18],
    skyBot: [66, 14, 88],
    accent: [217, 70, 239],
    tree: [[109, 40, 217], [139, 92, 246], [167, 139, 250]],
    snow: [245, 208, 254],
    ground: [245, 208, 254],
  },
  {
    name: 'EMBER',
    at: 450,
    skyTop: [14, 2, 0],
    skyBot: [112, 28, 6],
    accent: [251, 146, 60],
    tree: [[44, 9, 4], [66, 14, 6], [92, 22, 8]],
    snow: [254, 215, 170],
    ground: [254, 215, 170],
  },
  {
    name: 'STARFALL',
    at: 700,
    skyTop: [2, 4, 24],
    skyBot: [22, 48, 140],
    accent: [250, 204, 21],
    tree: [[8, 14, 60], [14, 26, 90], [22, 40, 120]],
    snow: [254, 240, 138],
    ground: [254, 249, 195],
  },
  {
    name: 'FROSTBITE',
    at: 1000,
    skyTop: [0, 10, 24], skyBot: [12, 74, 110], accent: [56, 189, 248],
    tree: [[8, 70, 110], [14, 100, 150], [56, 160, 210]], snow: [224, 242, 254], ground: [224, 242, 254],
  },
  {
    name: 'CANDY CANE',
    at: 1350,
    skyTop: [20, 0, 6], skyBot: [120, 10, 40], accent: [255, 255, 255],
    tree: [[150, 20, 40], [200, 30, 60], [240, 240, 240]], snow: [255, 228, 230], ground: [255, 241, 242],
  },
  {
    name: 'GINGERBREAD',
    at: 1750,
    skyTop: [18, 8, 2], skyBot: [92, 52, 20], accent: [253, 186, 116],
    tree: [[92, 50, 18], [130, 74, 30], [180, 110, 50]], snow: [255, 237, 213], ground: [254, 215, 170],
  },
  {
    name: 'NORTH POLE',
    at: 2200,
    skyTop: [4, 6, 14], skyBot: [40, 52, 80], accent: [226, 232, 240],
    tree: [[30, 60, 70], [44, 86, 98], [148, 190, 200]], snow: [255, 255, 255], ground: [255, 255, 255],
  },
  {
    name: 'EMERALD',
    at: 2700,
    skyTop: [0, 12, 4], skyBot: [6, 78, 40], accent: [74, 222, 128],
    tree: [[5, 90, 40], [10, 130, 60], [34, 197, 94]], snow: [220, 252, 231], ground: [220, 252, 231],
  },
  {
    name: 'BLIZZARD',
    at: 3300,
    skyTop: [30, 34, 42], skyBot: [120, 130, 145], accent: [241, 245, 249],
    tree: [[50, 60, 70], [80, 92, 104], [200, 210, 220]], snow: [255, 255, 255], ground: [248, 250, 252],
  },
  {
    name: 'NEON NOEL',
    at: 4000,
    skyTop: [4, 0, 12], skyBot: [40, 0, 70], accent: [34, 255, 200],
    tree: [[200, 0, 140], [255, 40, 180], [34, 255, 200]], snow: [190, 255, 240], ground: [250, 200, 255],
  },
  {
    name: 'GOLDEN HOUR',
    at: 4800,
    skyTop: [30, 10, 0], skyBot: [180, 100, 20], accent: [253, 224, 71],
    tree: [[120, 70, 10], [170, 110, 20], [234, 179, 8]], snow: [254, 249, 195], ground: [254, 240, 138],
  },
  {
    name: 'DEEP SEA',
    at: 5700,
    skyTop: [0, 4, 16], skyBot: [0, 40, 90], accent: [96, 165, 250],
    tree: [[0, 50, 90], [0, 80, 130], [30, 130, 200]], snow: [191, 219, 254], ground: [191, 219, 254],
  },
  {
    name: 'RUBY',
    at: 6700,
    skyTop: [16, 0, 4], skyBot: [100, 0, 20], accent: [251, 113, 133],
    tree: [[110, 0, 20], [160, 10, 40], [225, 29, 72]], snow: [255, 228, 230], ground: [254, 205, 211],
  },
  {
    name: 'ECLIPSE',
    at: 7800,
    skyTop: [0, 0, 0], skyBot: [20, 20, 20], accent: [250, 250, 250],
    tree: [[30, 30, 30], [50, 50, 50], [90, 90, 90]], snow: [200, 200, 200], ground: [163, 163, 163],
  },
  {
    name: 'SOLSTICE',
    at: 9000,
    skyTop: [10, 0, 30], skyBot: [140, 40, 80], accent: [251, 191, 36],
    tree: [[80, 20, 90], [120, 40, 120], [250, 160, 80]], snow: [255, 237, 213], ground: [254, 215, 170],
  },
  {
    name: 'COMET',
    at: 10300,
    skyTop: [0, 0, 10], skyBot: [10, 20, 60], accent: [165, 243, 252],
    tree: [[20, 40, 90], [30, 70, 140], [103, 232, 249]], snow: [236, 254, 255], ground: [207, 250, 254],
  },
  {
    name: 'INFERNO',
    at: 11700,
    skyTop: [24, 0, 0], skyBot: [160, 30, 0], accent: [255, 80, 0],
    tree: [[60, 0, 0], [110, 10, 0], [200, 50, 0]], snow: [255, 200, 120], ground: [255, 170, 100],
  },
  {
    name: 'SANTA MODE',
    at: 13200,
    skyTop: [40, 0, 0], skyBot: [220, 20, 40], accent: [255, 255, 255],
    tree: [[255, 255, 255], [250, 210, 210], [255, 215, 0]], snow: [255, 255, 255], ground: [255, 255, 255],
  },
];
const BLEND = 90;

export interface Theme {
  index: number; // 0-based stage reached
  name: string;
  skyTop: RGB;
  skyBot: RGB;
  accent: RGB;
  tree: [RGB, RGB, RGB];
  snow: RGB;
  ground: RGB;
}

export function themeAt(score: number): Theme {
  let i = 0;
  for (let k = STAGES.length - 1; k >= 0; k--) {
    if (score >= STAGES[k].at) {
      i = k;
      break;
    }
  }
  const cur = STAGES[i];
  const nxt = STAGES[i + 1];
  let t = 0;
  if (nxt) {
    const start = nxt.at - BLEND;
    if (score > start) t = Math.min(1, (score - start) / BLEND);
    t = t * t * (3 - 2 * t); // smoothstep
  }
  const n = nxt ?? cur;
  return {
    index: i,
    name: cur.name,
    skyTop: mix(cur.skyTop, n.skyTop, t),
    skyBot: mix(cur.skyBot, n.skyBot, t),
    accent: mix(cur.accent, n.accent, t),
    tree: [mix(cur.tree[0], n.tree[0], t), mix(cur.tree[1], n.tree[1], t), mix(cur.tree[2], n.tree[2], t)],
    snow: mix(cur.snow, n.snow, t),
    ground: mix(cur.ground, n.ground, t),
  };
}

/* ------------------------------------------------------------------ */
/* Santa                                                                */
/* ------------------------------------------------------------------ */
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

function glowBlob(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, col: RGB, a: number) {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, css(col, a));
  g.addColorStop(1, css(col, 0));
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
}

export function drawSanta(ctx: CanvasRenderingContext2D, hgt: number, grounded: boolean, tick: number, th: Theme, ducking = false) {
  const squash = ducking && grounded;
  if (squash) {
    // crouch: compress the sprite vertically towards the ground line
    ctx.save();
    ctx.translate(0, GROUND_Y);
    ctx.scale(1, DUCK_H / SANTA_H);
    ctx.translate(0, -GROUND_Y);
  }
  const x = SANTA_X - (SANTA_SPRITE_W - 26) / 2;
  const y = GROUND_Y - hgt - SANTA_SPRITE_H + 2;
  // soft aura follows Santa; brighter while airborne
  glowBlob(ctx, x + SANTA_SPRITE_W / 2, y + SANTA_SPRITE_H / 2, grounded ? 46 : 60, th.accent, grounded ? 0.28 : 0.42);
  drawRows(ctx, SANTA_TOP, x, y);
  const legs = !grounded || Math.floor(tick / 6) % 2 === 0 ? SANTA_LEGS_A : SANTA_LEGS_B;
  drawRows(ctx, legs, x, y + SANTA_TOP.length * PX);
  // landing shadow on the ground
  if (!grounded) {
    const k = Math.max(0.15, 1 - hgt / 140);
    ctx.fillStyle = css(th.accent, 0.35 * k);
    ctx.fillRect(Math.round(SANTA_X - 4), GROUND_Y + 6, Math.round(34 * k), 3);
  }
  if (squash) ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Trees                                                                */
/* ------------------------------------------------------------------ */
function drawAirObstacle(ctx: CanvasRenderingContext2D, sx: number, t: Tree, th: Theme, tick: number) {
  // The paired rails visually form a low-clearance ornament gate. The
  // collision band between y=150..255 is too tall for a jump; only ducking
  // reduces Santa's hitbox enough to pass beneath it.
  const lowerY = GROUND_Y - 50;
  const upperY = GROUND_Y - 170;
  glowBlob(ctx, sx + t.w / 2, (upperY + lowerY) / 2, 82, th.accent, 0.32);
  ctx.fillStyle = css(th.tree[0]);
  ctx.fillRect(Math.round(sx), upperY + 8, t.w, 12);
  ctx.fillRect(Math.round(sx), lowerY + 8, t.w, 12);
  ctx.fillStyle = css(th.tree[1]);
  ctx.fillRect(Math.round(sx), upperY + 20, t.w, 5);
  ctx.fillRect(Math.round(sx), lowerY + 20, t.w, 5);
  // Side chains connect the two rails, reinforcing the narrow duck tunnel.
  ctx.fillStyle = '#FDE047';
  ctx.fillRect(Math.round(sx + 3), upperY + 25, 4, lowerY - upperY - 5);
  ctx.fillRect(Math.round(sx + t.w - 7), upperY + 25, 4, lowerY - upperY - 5);
  for (let i = 0; i < Math.floor(t.w / 14); i++) {
    const on = Math.floor((tick + i * 13) / 18) % 2 === 0;
    ctx.fillStyle = on ? css(th.accent) : '#FFFFFF';
    ctx.fillRect(Math.round(sx + 6 + i * 14), lowerY + 25, 6, 6);
  }
}

export function drawTree(ctx: CanvasRenderingContext2D, sx: number, t: Tree, th: Theme, tick: number) {
  if (t.type === 'air') {
    drawAirObstacle(ctx, sx, t, th, tick);
    return;
  }
  const W = t.w + 8;
  const H = t.h + 8;
  const cx = Math.round(sx + t.w / 2);
  const trunkH = 8;

  // glow underlay (one gradient per tree — much cheaper than shadowBlur on every pixel row)
  glowBlob(ctx, cx, GROUND_Y - H * 0.5, H * 0.95, th.accent, 0.2);

  ctx.fillStyle = '#78350f';
  ctx.fillRect(cx - 4, GROUND_Y - trunkH, 8, trunkH);

  const tiers = H > 64 ? 3 : 2;
  const bodyH = H - trunkH;
  const step = tiers === 3 ? bodyH * 0.3 : bodyH * 0.42;
  const tierH = bodyH - (tiers - 1) * step;
  const tip = css(th.snow);

  for (let i = 0; i < tiers; i++) {
    const yb = GROUND_Y - trunkH - i * step;
    const yt = yb - tierH;
    const tierW = W * (1 - i * 0.22);
    const body = css(th.tree[i % 3]);
    ctx.fillStyle = body;
    for (let y = Math.floor(yt); y < yb; y += 4) {
      const frac = (y - yt) / tierH;
      const rowW = Math.max(4, Math.round((tierW * (0.18 + 0.82 * frac)) / 4) * 4);
      ctx.fillRect(cx - rowW / 2, y, rowW, 4);
      // glowing branch tips
      if (Math.floor(y / 4) % 3 === 0) {
        ctx.fillStyle = tip;
        ctx.fillRect(cx - rowW / 2, y, 4, 4);
        ctx.fillRect(cx + rowW / 2 - 4, y, 4, 4);
        ctx.fillStyle = body;
      }
    }
  }

  // ornaments — twinkle in the accent colour
  const baseTierY = GROUND_Y - trunkH;
  const orn: [number, number][] = [
    [-0.18, 0.28],
    [0.14, 0.5],
    [-0.08, 0.72],
    [0.2, 0.84],
  ];
  for (let i = 0; i < orn.length; i++) {
    if ((i + t.kind) % 3 === 2) continue;
    const [ox, oy] = orn[i];
    const on = Math.floor((tick + i * 17 + t.kind * 29) / 20) % 3 !== 0;
    ctx.fillStyle = on ? css(th.accent) : '#FFFFFF';
    ctx.fillRect(Math.round(cx + ox * W - 2), Math.round(baseTierY - bodyH * (1 - oy) - 2), 4, 4);
  }

  // star
  const topY = GROUND_Y - H;
  ctx.save();
  ctx.shadowColor = '#FDE047';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#FDE047';
  ctx.fillRect(cx - 2, topY - 6, 4, 4);
  ctx.fillRect(cx - 4, topY - 4, 8, 2);
  ctx.fillRect(cx - 2, topY - 10, 4, 4);
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Backdrop                                                             */
/* ------------------------------------------------------------------ */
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

// fixed star field (cosmetic; positions from a tiny LCG so they never change between frames)
const STARS: { x: number; y: number; s: number; p: number }[] = (() => {
  let a = 12345;
  const rnd = () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296);
  const out = [];
  for (let i = 0; i < 70; i++) out.push({ x: rnd() * WORLD_W, y: rnd() * (GROUND_Y - 40), s: rnd() < 0.2 ? 2 : 1, p: rnd() * 60 });
  return out;
})();

export function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  dist: number,
  flakes: Flake[],
  animate: boolean,
  th: Theme,
  tick: number,
  speed: number,
) {
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, css(th.skyTop));
  sky.addColorStop(1, css(th.skyBot));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD_W, GROUND_Y);

  // twinkling stars (slow parallax)
  for (const s of STARS) {
    const tw = 0.35 + 0.65 * Math.abs(Math.sin((tick + s.p) / 24));
    ctx.fillStyle = css(th.snow, tw * 0.8);
    const x = (((s.x - dist * 0.04) % WORLD_W) + WORLD_W) % WORLD_W;
    ctx.fillRect(Math.round(x), Math.round(s.y), s.s, s.s);
  }

  // subtle grid (brand accent), slow parallax
  ctx.fillStyle = css(th.accent, 0.07);
  const gx = -((dist * 0.15) % 40);
  for (let x = gx; x < WORLD_W; x += 40) ctx.fillRect(Math.round(x), 0, 1, GROUND_Y);
  for (let y = 20; y < GROUND_Y; y += 40) ctx.fillRect(0, y, WORLD_W, 1);

  // glowing pixel "moon" — echoes the logo's square, tinted by the current theme
  glowBlob(ctx, 836, 56, 120, th.accent, 0.4);
  ctx.fillStyle = css(th.accent, 0.16);
  ctx.fillRect(804, 24, 64, 64);
  ctx.fillStyle = css(th.accent);
  ctx.fillRect(820, 40, 32, 32);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(820, 40, 32, 8);

  // horizon glow
  const hz = ctx.createLinearGradient(0, GROUND_Y - 90, 0, GROUND_Y);
  hz.addColorStop(0, css(th.accent, 0));
  hz.addColorStop(1, css(th.accent, 0.28));
  ctx.fillStyle = hz;
  ctx.fillRect(0, GROUND_Y - 90, WORLD_W, 90);

  // falling particles (snow in the cold stages, tinted by theme afterwards)
  ctx.fillStyle = css(th.snow, 0.8);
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

  // speed streaks: the faster Santa goes, the more glowing lines whip past
  const n = Math.min(16, Math.max(0, Math.floor((speed - 7) * 2)));
  for (let k = 0; k < n; k++) {
    const len = 30 + speed * 5 + (k % 4) * 14;
    const x = (((k * 211 - dist * (1.5 + (k % 3) * 0.4)) % (WORLD_W + 200)) + (WORLD_W + 200)) % (WORLD_W + 200) - 100;
    const y = 36 + ((k * 61) % (GROUND_Y - 90));
    ctx.fillStyle = css(th.accent, 0.1 + (k % 3) * 0.05);
    ctx.fillRect(Math.round(x), y, Math.round(len), 1);
  }

  // ground: glowing top line
  ctx.save();
  ctx.shadowColor = css(th.accent);
  ctx.shadowBlur = 18;
  ctx.fillStyle = css(th.ground);
  ctx.fillRect(0, GROUND_Y, WORLD_W, 5);
  ctx.restore();
  ctx.fillStyle = '#0a0a0a';
  ctx.fillRect(0, GROUND_Y + 5, WORLD_W, WORLD_H - GROUND_Y - 5);
  ctx.fillStyle = css(th.accent, 0.12);
  ctx.fillRect(0, GROUND_Y + 5, WORLD_W, 14);
  ctx.fillStyle = css(th.ground, 0.1);
  const off = -(dist % 48);
  for (let x = off; x < WORLD_W; x += 48) ctx.fillRect(Math.round(x), GROUND_Y + 5, 1, WORLD_H);
  ctx.fillRect(0, GROUND_Y + 28, WORLD_W, 1);
  ctx.fillRect(0, GROUND_Y + 50, WORLD_W, 1);
  // a few accent pixel blocks in the ground grid
  ctx.fillStyle = css(th.accent);
  for (let k = 0; k < 4; k++) {
    const x = ((k * 311 - dist * 1.0) % (WORLD_W + 200) + (WORLD_W + 200)) % (WORLD_W + 200) - 100;
    ctx.fillRect(Math.round(x), GROUND_Y + 29, 8, 8);
  }
}
