/**
 * Santa Tree Jump — deterministic simulation engine.
 *
 * This file is imported by BOTH the browser (to play) and the server (to replay
 * and verify). It must stay free of DOM, Date, Math.random and transcendental
 * math (sin/cos/pow...) so that identical (seed, jump ticks) always produce
 * identical results. Bump ENGINE_VERSION on ANY change to the rules below.
 */

export const ENGINE_VERSION = 3; // v3: 20 levels, speed keeps climbing past 15, harder clusters/gaps/trees per level
export const TICK_RATE = 60;
export const MAX_TICKS = 36000; // 10 minutes hard cap per run

export const WORLD_W = 960;
export const WORLD_H = 360;
export const GROUND_Y = 300; // y (canvas) of the ground line

export const SANTA_X = 140; // santa's left edge, relative to camera
export const SANTA_W = 26; // hitbox
export const SANTA_H = 40; // hitbox

export const GRAVITY = 0.62;
export const JUMP_V = 12.6;

export const MAX_JUMPS = 3000;

export const MAX_INPUTS = MAX_JUMPS;

// Bot heuristic: a human's jump timing (measured in ticks before the tree) is never this uniform.
// Shared by the finish route and the dev mock so both flag runs identically.
export const BOT_MIN_SAMPLES = 30;
export const BOT_MAX_STDEV_TICKS = 3.0;

export interface Tree {
  x: number; // world-space left edge of hitbox
  w: number; // hitbox width
  h: number; // hitbox height (visual tree is h + 8 tall)
  kind: number; // cosmetic variant 0..2
}

/**
 * Level thresholds (score at which each level starts). 20 levels.
 * Shared by the engine (difficulty) and the renderer (themes / HUD).
 */
export const LEVEL_AT = [
  0, 100, 250, 450, 700, 1000, 1350, 1750, 2200, 2700,
  3300, 4000, 4800, 5700, 6700, 7800, 9000, 10300, 11700, 13200,
];
export const MAX_LEVEL = LEVEL_AT.length;

/** 1-based level for a score. */
export function levelForScore(score: number): number {
  let l = 1;
  for (let i = 1; i < LEVEL_AT.length; i++) if (score >= LEVEL_AT[i]) l = i + 1;
  return l;
}

/** mulberry32 — integer-only PRNG, identical everywhere. */
function makeRng(seed: number) {
  let a = seed >>> 0;
  return function next(): number {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Scroll speed (px per tick) as a function of distance travelled. */
export function speedAt(dist: number): number {
  // fast ramp to 15, then a slow climb that keeps pushing until 21
  if (dist <= 27200) return 6.4 + dist / 3200;
  const s = 15 + (dist - 27200) / 45000;
  return s > 21 ? 21 : s;
}

/** How many horizontal px Santa stays above height `hgt` during one jump at speed s. */
function windowAbove(hgt: number, s: number): number {
  const disc = JUMP_V * JUMP_V - 2 * GRAVITY * hgt;
  if (disc <= 0) return 0;
  return ((2 * Math.sqrt(disc)) / GRAVITY) * s;
}

const AIR_TICKS = (2 * JUMP_V) / GRAVITY;

export class Sim {
  readonly seed: number;
  tick = 0;
  dist = 0; // camera offset in world px
  hgt = 0; // santa feet height above ground
  vy = 0;
  grounded = true;
  dead = false;
  cleared = 0;
  jumpsApplied = 0;
  trees: Tree[] = [];

  private rng: () => number;
  private genX = 720; // next world x available for a spawn
  private nextIdx = 0; // first tree not yet passed

  constructor(seed: number) {
    this.seed = seed >>> 0;
    this.rng = makeRng(this.seed);
    this.ensureTrees();
  }

  get score(): number {
    return this.cleared * 10 + Math.floor(this.dist / 100);
  }

  get speed(): number {
    return speedAt(this.dist);
  }

  /** Advance exactly one tick. Returns true if a jump was actually applied. */
  step(jumpPressed: boolean): boolean {
    if (this.dead) return false;
    let jumped = false;
    if (jumpPressed && this.grounded) {
      this.vy = JUMP_V;
      this.grounded = false;
      this.jumpsApplied++;
      jumped = true;
    }
    if (!this.grounded) {
      this.hgt += this.vy;
      this.vy -= GRAVITY;
      if (this.hgt <= 0) {
        this.hgt = 0;
        this.vy = 0;
        this.grounded = true;
      }
    }
    this.dist += speedAt(this.dist);
    this.tick++;
    this.ensureTrees();

    const left = this.dist + SANTA_X;
    const right = left + SANTA_W;
    for (let i = this.nextIdx; i < this.trees.length; i++) {
      const t = this.trees[i];
      if (t.x >= right) break;
      if (right > t.x && left < t.x + t.w && this.hgt < t.h) {
        this.dead = true;
        return jumped;
      }
    }
    while (this.nextIdx < this.trees.length) {
      const t = this.trees[this.nextIdx];
      if (t.x + t.w < left) {
        this.cleared++;
        this.nextIdx++;
      } else break;
    }
    return jumped;
  }

  /** Distance (px) from santa's front edge to the next tree's left edge. */
  nextTreeLead(): number | null {
    const right = this.dist + SANTA_X + SANTA_W;
    for (let i = this.nextIdx; i < this.trees.length; i++) {
      const t = this.trees[i];
      if (t.x + t.w > this.dist + SANTA_X) return t.x - right;
    }
    return null;
  }

  private ensureTrees() {
    const horizon = this.dist + WORLD_W + 600;
    while (this.genX < horizon) this.spawn();
    // drop trees far behind the camera to keep memory flat (keep indices valid)
  }

  private spawn() {
    const r = this.rng;
    const x0 = this.genX;
    const s = speedAt(x0);
    const air = AIR_TICKS * s;

    // difficulty progress 0..1 over the first 60k px (pure arithmetic => deterministic)
    const prog = x0 >= 60000 ? 1 : x0 / 60000;

    // level difficulty 0..1 (level 1 => 0, level 20 => 1); integer-derived => deterministic
    const lvl = levelForScore(this.score);
    const d = (lvl - 1) / (MAX_LEVEL - 1);

    // choose cluster size, harder as distance and level grow
    let count = 1;
    const roll = r();
    if (x0 > 2000 && roll < 0.3 + 0.18 * d) count = 2;
    if (x0 > 9000 && roll < 0.14 + 0.18 * d) count = 3;

    const heights: number[] = [];
    const widths: number[] = [];
    const gaps: number[] = [];
    for (let i = 0; i < count; i++) {
      heights.push(34 + Math.floor(r() * (49 + Math.floor(prog * 12) + Math.floor(d * 10)))); // 34..82, up to 104 at L20
      widths.push(26 + Math.floor(r() * 17)); // 26..42
      gaps.push(16 + Math.floor(r() * 18)); // 16..33 inside cluster
    }

    // shrink the cluster until one jump can clear it
    for (;;) {
      let hMax = 0;
      let span = 0;
      for (let i = 0; i < count; i++) {
        if (heights[i] > hMax) hMax = heights[i];
        span += widths[i] + (i > 0 ? gaps[i] : 0);
      }
      const win = windowAbove(hMax, s);
      if (count === 1 || span + SANTA_W + 3 * s <= win) break;
      count--;
    }

    let x = x0;
    for (let i = 0; i < count; i++) {
      if (i > 0) x += gaps[i];
      this.trees.push({
        x,
        w: widths[i],
        h: heights[i],
        kind: Math.floor(r() * 3),
      });
      x += widths[i];
    }

    // Minimum gap stays above one full jump cycle (~air px) minus the cluster, so every
    // layout is still clearable; the random spread shrinks as the run gets longer.
    const spread = (air * 0.95 + 160) * (1 - 0.55 * prog) * (1 - 0.2 * d);
    const gap = Math.floor(air * 0.88 + 60 + r() * spread);
    this.genX = x + gap;
  }
}

/** Standard deviation helper for the human-variance heuristic (jump lead measured in ticks). */
export function stdev(xs: number[]): number {
  if (xs.length === 0) return 0;
  let m = 0;
  for (const v of xs) m += v;
  m /= xs.length;
  let s = 0;
  for (const v of xs) s += (v - m) * (v - m);
  return Math.sqrt(s / xs.length);
}

export interface ReplayResult {
  ok: boolean;
  reason?: string;
  endTick: number;
  score: number;
  cleared: number;
  jumps: number;
  dist: number;
  leadStdev: number | null;
  leadSamples: number;
}

/**
 * Server-side verification: replay a recorded run from its seed.
 * `jumps` are the ticks at which a jump was *applied*; each must be physically possible.
 */
export function replayRun(seed: number, jumps: number[], claimedEndTick: number): ReplayResult {
  const fail = (reason: string, sim?: Sim): ReplayResult => ({
    ok: false,
    reason,
    endTick: sim?.tick ?? 0,
    score: 0,
    cleared: 0,
    jumps: 0,
    dist: 0,
    leadStdev: null,
    leadSamples: 0,
  });

  if (!Number.isInteger(claimedEndTick) || claimedEndTick < 1 || claimedEndTick > MAX_TICKS) {
    return fail('bad_end_tick');
  }
  if (jumps.length > MAX_JUMPS) return fail('too_many_jumps');
  let prev = -1;
  for (const j of jumps) {
    if (!Number.isInteger(j) || j < 0 || j >= claimedEndTick || j <= prev) return fail('bad_jump_list');
    prev = j;
  }

  const sim = new Sim(seed);
  const leads: number[] = [];
  let ji = 0;
  while (!sim.dead && sim.tick < MAX_TICKS) {
    const pressed = ji < jumps.length && jumps[ji] === sim.tick;
    if (pressed) {
      if (!sim.grounded) return fail('impossible_jump', sim);
      const lead = sim.nextTreeLead();
      if (lead !== null) leads.push(lead / sim.speed); // lead in ticks, speed-independent
      ji++;
    }
    sim.step(pressed);
    if (sim.tick > claimedEndTick) return fail('end_tick_mismatch', sim);
  }
  if (ji !== jumps.length) return fail('unused_jumps', sim);
  if (sim.tick !== claimedEndTick) return fail('end_tick_mismatch', sim);

  return {
    ok: true,
    endTick: sim.tick,
    score: sim.score,
    cleared: sim.cleared,
    jumps: sim.jumpsApplied,
    dist: Math.floor(sim.dist),
    leadStdev: leads.length ? stdev(leads) : null,
    leadSamples: leads.length,
  };
}
