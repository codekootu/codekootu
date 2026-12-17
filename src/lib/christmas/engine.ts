/**
 * Santa Tree Jump — deterministic, server-replayable simulation.
 * Keep this module free of browser APIs and wall-clock time. Any rules change
 * requires an ENGINE_VERSION bump so older active sessions cannot be replayed
 * against different physics.
 */
export const ENGINE_VERSION = 11;
export const TICK_RATE = 60;
export const MAX_TICKS = 216000; // 60-minute abuse-safety ceiling; levels themselves are unbounded
export const WORLD_W = 960;
export const WORLD_H = 360;
export const GROUND_Y = 300;
export const SANTA_X = 140;
export const SANTA_W = 26;
export const SANTA_H = 40;
export const DUCK_H = 22;
export const GRAVITY = 0.62;
export const JUMP_V = 12.6;
export const MAX_JUMPS = 18000;
export const MAX_INPUTS = 54000;
export const BOT_MIN_SAMPLES = 30;
export const BOT_MAX_STDEV_TICKS = 3.0;

export interface Obstacle {
  x: number;
  w: number;
  h: number;
  kind: number;
  type: 'ground' | 'air';
}
export type Tree = Obstacle;

export const LEVEL_AT = [0, 100, 250, 450, 700, 1000, 1350, 1750, 2200, 2700, 3300, 4000, 4800, 5700, 6700, 7800, 9000, 10300, 11700, 13200];
export const MAX_LEVEL = Number.POSITIVE_INFINITY;
export function levelForScore(score: number): number {
  let level = 1;
  for (let i = 1; i < LEVEL_AT.length; i++) if (score >= LEVEL_AT[i]) level = i + 1;
  if (score >= LEVEL_AT[LEVEL_AT.length - 1]) {
    const extra = score - LEVEL_AT[LEVEL_AT.length - 1];
    level += Math.floor(extra / 1800);
  }
  return level;
}
export function scoreThresholdForLevel(level: number): number {
  if (level <= LEVEL_AT.length) return LEVEL_AT[Math.max(0, level - 1)];
  return LEVEL_AT[LEVEL_AT.length - 1] + (level - LEVEL_AT.length) * 1800;
}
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
export function speedAt(dist: number): number {
  // A logarithmic ramp keeps the opening forgiving and continues increasing
  // over long runs without making speed alone render the game impossible.
  return 6.2 + 1.15 * Math.log1p(Math.max(0, dist) / 4000);
}
function windowAbove(height: number, speed: number): number {
  const disc = JUMP_V * JUMP_V - 2 * GRAVITY * height;
  if (disc <= 0) return 0;
  return (2 * Math.sqrt(disc) / GRAVITY) * speed;
}
const AIR_TICKS = (2 * JUMP_V) / GRAVITY;

/**
 * Input encoding stored in the existing integer[] audit column:
 * jump = tick (>= 0), duck-start = -(tick+1),
 * duck-end = -(MAX_TICKS+tick+1). This preserves the current DB contract.
 */
export function encodeDuckStart(tick: number) { return -(tick + 1); }
export function encodeDuckEnd(tick: number) { return -(MAX_TICKS + tick + 1); }
function decodeInput(value: number): { tick: number; type: 'jump' | 'duck-start' | 'duck-end' } | null {
  if (!Number.isInteger(value)) return null;
  if (value >= 0 && value < MAX_TICKS) return { tick: value, type: 'jump' };
  if (value < 0 && value >= -MAX_TICKS) return { tick: -value - 1, type: 'duck-start' };
  if (value < 0 && value >= -(2 * MAX_TICKS + 1)) return { tick: -value - MAX_TICKS - 1, type: 'duck-end' };
  return null;
}

export class Sim {
  readonly seed: number;
  tick = 0;
  dist = 0;
  hgt = 0;
  vy = 0;
  grounded = true;
  ducking = false;
  dead = false;
  cleared = 0;
  jumpsApplied = 0;
  obstacles: Obstacle[] = [];
  // Alias retained for existing render integrations.
  get trees() { return this.obstacles; }
  private rng: () => number;
  private genX = 720;
  private lastWasAir = false;
  private nextIdx = 0;
  constructor(seed: number) {
    this.seed = seed >>> 0;
    this.rng = makeRng(this.seed);
    this.ensureObstacles();
  }
  get score(): number { return this.cleared * 10 + Math.floor(this.dist / 100); }
  get level(): number { return levelForScore(this.score); }
  get speed(): number {
    // No gusts / no per-tick modifiers: every gap is computed from this exact
    // speed, so spacing stays fair for the whole run.
    return speedAt(this.dist);
  }
  step(jumpPressed: boolean, duckHeld = false): boolean {
    if (this.dead) return false;
    this.ducking = duckHeld;
    let jumped = false;
    if (jumpPressed && this.grounded && !this.ducking) {
      this.vy = JUMP_V;
      this.grounded = false;
      this.jumpsApplied++;
      jumped = true;
    }
    if (!this.grounded) {
      this.hgt += this.vy;
      this.vy -= this.ducking ? 1.25 : GRAVITY; // ducking in air fast-falls
      if (this.hgt <= 0) {
        this.hgt = 0;
        this.vy = 0;
        this.grounded = true;
      }
    }
    this.dist += this.speed;
    this.tick++;
    this.ensureObstacles();

    const left = this.dist + SANTA_X + 3;
    const right = this.dist + SANTA_X + SANTA_W - 3;
    const santaBottom = GROUND_Y - this.hgt;
    const santaTop = santaBottom - (this.ducking && this.grounded ? DUCK_H : SANTA_H);
    for (let i = this.nextIdx; i < this.obstacles.length; i++) {
      const o = this.obstacles[i];
      if (o.x >= right) break;
      if (right > o.x && left < o.x + o.w) {
        if (o.type === 'ground') {
          const obstacleTop = GROUND_Y - o.h;
          if (santaBottom > obstacleTop && santaTop < GROUND_Y) {
            this.dead = true;
            return jumped;
          }
        } else {
          // Two narrow hazard rails make ducking mandatory. The lower rail
          // sits just above the crouched head: standing collides, ducking
          // clears it. The upper rail intersects Santa's jump arc.
          const lowerTop = GROUND_Y - 38;
          const lowerBottom = GROUND_Y - 24;
          const upperTop = GROUND_Y - 160;
          const upperBottom = GROUND_Y - 140;
          const hitsLower = santaBottom > lowerTop && santaTop < lowerBottom;
          const hitsUpper = santaBottom > upperTop && santaTop < upperBottom;
          if (hitsLower || hitsUpper) {
            this.dead = true;
            return jumped;
          }
        }
      }
    }
    while (this.nextIdx < this.obstacles.length) {
      const o = this.obstacles[this.nextIdx];
      if (o.x + o.w < this.dist + SANTA_X) {
        this.cleared++;
        this.nextIdx++;
      } else break;
    }
    return jumped;
  }
  nextTreeLead(): number | null {
    const right = this.dist + SANTA_X + SANTA_W;
    for (let i = this.nextIdx; i < this.obstacles.length; i++) {
      const o = this.obstacles[i];
      if (o.x + o.w > this.dist + SANTA_X) return o.x - right;
    }
    return null;
  }
  private ensureObstacles() {
    const horizon = this.dist + WORLD_W + 600;
    while (this.genX < horizon) this.spawn();
  }
  private spawn() {
    const r = this.rng;
    const x0 = this.genX;
    const s = speedAt(x0);
    const air = AIR_TICKS * s; // horizontal px covered by one full jump

    // Flying ornaments become more common as distance grows, but never spawn
    // back-to-back; this preserves a readable reaction window.
    const airChance = x0 > 1500 ? Math.min(0.46, 0.12 + 0.055 * Math.log1p(x0 / 5000)) : 0;
    const makeAir = !this.lastWasAir && airChance > 0 && r() < airChance;
    this.lastWasAir = makeAir;

    let end: number;
    if (makeAir) {
      const w = 54 + Math.floor(r() * 24);
      this.obstacles.push({ x: x0, w, h: 18, kind: Math.floor(r() * 4), type: 'air' });
      end = x0 + w;
    } else {
      end = this.spawnTreeCluster(x0, s);
    }

    // Spacing tightens gradually with distance, but retains a generous
    // guaranteed recovery window after every obstacle.
    const pressure = Math.log1p(x0 / 7000);
    const clearFactor = Math.max(0.78, 0.98 - pressure * 0.035);
    const randomFactor = Math.max(0.48, 0.95 - pressure * 0.045);
    const gap = Math.floor(air * clearFactor + 110 + r() * (air * randomFactor + 160));
    this.genX = end + gap;
  }

  /** Reference cluster logic: 1-3 trees, shrunk until ONE jump can clear it. */
  private spawnTreeCluster(x0: number, s: number): number {
    const r = this.rng;
    let count = 1;
    const roll = r();
    const pressure = Math.log1p(x0 / 6000);
    const twoChance = Math.min(0.58, 0.16 + pressure * 0.105);
    const threeChance = Math.min(0.27, Math.max(0, pressure - 1.2) * 0.075);
    const fourChance = Math.min(0.12, Math.max(0, pressure - 2.2) * 0.035);
    if (roll < fourChance) count = 4;
    else if (roll < fourChance + threeChance) count = 3;
    else if (roll < fourChance + threeChance + twoChance) count = 2;

    const heights: number[] = [];
    const widths: number[] = [];
    const gaps: number[] = [];
    for (let i = 0; i < count; i++) {
      heights.push(34 + Math.floor(r() * 49)); // 34..82
      widths.push(26 + Math.floor(r() * 17)); // 26..42
      gaps.push(16 + Math.floor(r() * 18)); // 16..33 inside cluster
    }

    // A cluster must always be beatable with a single jump.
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
      this.obstacles.push({
        x, w: widths[i], h: heights[i], kind: Math.floor(r() * 4), type: 'ground',
      });
      x += widths[i];
    }
    return x;
  }
}

export function stdev(xs: number[]): number {
  if (!xs.length) return 0;
  let mean = 0;
  for (const x of xs) mean += x;
  mean /= xs.length;
  let sum = 0;
  for (const x of xs) sum += (x - mean) * (x - mean);
  return Math.sqrt(sum / xs.length);
}
export interface ReplayResult {
  ok: boolean; reason?: string; endTick: number; score: number; cleared: number;
  jumps: number; dist: number; leadStdev: number | null; leadSamples: number;
}
export function replayRun(seed: number, inputs: number[], claimedEndTick: number): ReplayResult {
  const fail = (reason: string, sim?: Sim): ReplayResult => ({
    ok: false, reason, endTick: sim?.tick ?? 0, score: 0, cleared: 0, jumps: 0,
    dist: 0, leadStdev: null, leadSamples: 0,
  });
  if (!Number.isInteger(claimedEndTick) || claimedEndTick < 1 || claimedEndTick > MAX_TICKS) return fail('bad_end_tick');
  if (inputs.length > MAX_INPUTS) return fail('too_many_inputs');
  const decoded = inputs.map(decodeInput);
  if (decoded.some((v) => !v)) return fail('bad_input');
  const events = decoded as { tick: number; type: 'jump' | 'duck-start' | 'duck-end' }[];
  let prev = -1;
  let jumpEvents = 0;
  for (let i = 0; i < events.length; i++) {
    const event = events[i];
    // A terminal duck-end may be recorded at endTick because the game can
    // finish on the same simulation step that a held duck causes a collision.
    // It is consumed after the final simulated step and cannot affect physics.
    const terminalRelease = event.tick === claimedEndTick &&
      event.type === 'duck-end' && i === events.length - 1;
    if (event.tick < 0 || event.tick > claimedEndTick ||
        (event.tick === claimedEndTick && !terminalRelease) ||
        event.tick <= prev) return fail('bad_input_order');
    if (event.type === 'jump' && ++jumpEvents > MAX_JUMPS) return fail('too_many_jumps');
    prev = event.tick;
  }
  const sim = new Sim(seed);
  const leads: number[] = [];
  let ei = 0;
  let duckHeld = false;
  while (!sim.dead && sim.tick < MAX_TICKS) {
    let jump = false;
    while (ei < events.length && events[ei].tick === sim.tick) {
      const event = events[ei++];
      if (event.type === 'jump') {
        if (!sim.grounded || duckHeld) return fail('impossible_jump', sim);
        jump = true;
        const lead = sim.nextTreeLead();
        if (lead !== null) leads.push(lead / sim.speed);
      } else if (event.type === 'duck-start') {
        if (duckHeld) return fail('duplicate_duck_start', sim);
        duckHeld = true;
      } else {
        if (!duckHeld) return fail('duck_not_active', sim);
        duckHeld = false;
      }
    }
    sim.step(jump, duckHeld);
    if (sim.tick > claimedEndTick) return fail('end_tick_mismatch', sim);
  }
  if (sim.tick !== claimedEndTick) return fail('end_tick_mismatch', sim);
  // A release at the terminal tick closes a held duck without advancing the
  // simulation. Every duck-start must have exactly one matching duck-end.
  if (ei < events.length && events[ei].tick === claimedEndTick &&
      events[ei].type === 'duck-end' && duckHeld) {
    duckHeld = false;
    ei++;
  }
  if (ei !== events.length) return fail('unused_inputs', sim);
  if (duckHeld) return fail('unreleased_duck', sim);
  return {
    ok: true, endTick: sim.tick, score: sim.score, cleared: sim.cleared,
    jumps: sim.jumpsApplied, dist: Math.floor(sim.dist),
    leadStdev: leads.length ? stdev(leads) : null, leadSamples: leads.length,
  };
}
