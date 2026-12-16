/**
 * Santa Tree Jump — deterministic, server-replayable simulation.
 * Keep this module free of browser APIs and wall-clock time. Any rules change
 * requires an ENGINE_VERSION bump so older active sessions cannot be replayed
 * against different physics.
 */
export const ENGINE_VERSION = 9;
export const TICK_RATE = 60;
export const MAX_TICKS = 36000; // server-enforced 10 minute hard cap
export const WORLD_W = 960;
export const WORLD_H = 360;
export const GROUND_Y = 300;
export const SANTA_X = 140;
export const SANTA_W = 26;
export const SANTA_H = 40;
export const DUCK_H = 22;
export const GRAVITY = 0.62;
export const JUMP_V = 12.6;
export const MAX_JUMPS = 3000;
export const MAX_INPUTS = 9000;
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
  // Smoothly approaches a hard cap; no level ceiling.
  return Math.min(25, 6.4 + dist / 3200);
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
  private nextIdx = 0;
  constructor(seed: number) {
    this.seed = seed >>> 0;
    this.rng = makeRng(this.seed);
    this.ensureObstacles();
  }
  get score(): number { return this.cleared * 10 + Math.floor(this.dist / 100); }
  get level(): number { return levelForScore(this.score); }
  get speed(): number {
    const base = speedAt(this.dist);
    // Brief deterministic gust every 37–53 seconds, derived from simulation tick.
    const cycle = this.tick % 2700;
    return cycle > 2250 && cycle < 2370 ? Math.min(25, base * 1.08) : base;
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
          // A paired overhead gate makes ducking mandatory: the lower rail
          // catches a standing/running Santa, while the upper rail catches
          // the peak of a jump. A grounded duck clears both rails.
          const lowerTop = GROUND_Y - o.h - 27;
          const lowerBottom = lowerTop + 22;
          const upperTop = GROUND_Y - 130;
          const upperBottom = upperTop + 20;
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
    const lvl = levelForScore(Math.floor(x0 / 100) + this.cleared * 10);
    const tier = Math.log2(Math.max(1, lvl));

    // Difficulty continues to scale beyond the early levels. Cluster and
    // mixed jump/duck patterns add variety without relying only on raw speed.
    const airChance = Math.min(0.84, 0.16 + tier * 0.085);
    const comboChance = Math.min(0.82, 0.08 + tier * 0.085);
    const clusterChance = Math.min(0.82, 0.10 + tier * 0.055);
    const makeAir = x0 > 520 && r() < airChance;
    const makeCombo = x0 > 1800 && r() < comboChance;
    const makeCluster = !makeAir && x0 > 900 && r() < clusterChance;

    const width = makeAir ? 54 + Math.floor(r() * 24) : 30 + Math.floor(r() * 18);
    const height = makeAir ? 18 : 34 + Math.floor(r() * (40 + Math.min(22, tier * 2)));
    this.obstacles.push({
      x: x0, w: width, h: height, kind: Math.floor(r() * 4),
      type: makeAir ? 'air' : 'ground',
    });

    let patternEnd = x0 + width;
    if (makeCluster) {
      const count = Math.min(9, 2 + Math.floor(tier / 1.5) + Math.floor(r() * 2));
      for (let n = 0; n < count; n++) {
        const clusterGap = Math.ceil(s * (13 + Math.floor(r() * 13)) + 12);
        const clusterX = patternEnd + clusterGap;
        const clusterW = 28 + Math.floor(r() * 24);
        const clusterH = 32 + Math.floor(r() * (42 + Math.min(18, tier * 2)));
        this.obstacles.push({
          x: clusterX, w: clusterW, h: clusterH,
          kind: Math.floor(r() * 4), type: 'ground',
        });
        patternEnd = clusterX + clusterW;
      }
    }

    // Recovery windows tighten progressively, with a playable lower bound.
    const recoveryTicks = Math.max(30, 66 - Math.floor(tier * 3));
    const variedGap = (minimumTicks: number): number => {
      const roll = r();
      let extraTicks: number;
      if (roll < 0.30) extraTicks = Math.floor(r() * 8);
      else if (roll < 0.78) extraTicks = 8 + Math.floor(r() * 20);
      else if (roll < 0.95) extraTicks = 28 + Math.floor(r() * 28);
      else extraTicks = 56 + Math.floor(r() * 42);
      return Math.ceil(s * (minimumTicks + extraTicks) + 92);
    };
    let gap = variedGap(recoveryTicks);

    if (makeCombo) {
      const secondType: Obstacle['type'] = makeAir ? 'ground' : 'air';
      const comboRecoveryTicks = Math.max(34, 50 + Math.floor(r() * 30) - Math.floor(tier * 1.5));
      const secondX = patternEnd + Math.ceil(s * comboRecoveryTicks + 100);
      const secondW = secondType === 'air' ? 54 + Math.floor(r() * 20) : 32 + Math.floor(r() * 16);
      this.obstacles.push({
        x: secondX, w: secondW,
        h: secondType === 'air' ? 18 : 38 + Math.floor(r() * 25),
        kind: Math.floor(r() * 4), type: secondType,
      });
      patternEnd = secondX + secondW;
      gap = variedGap(Math.max(32, 68 - Math.floor(tier * 3)));
    }
    this.genX = patternEnd + gap;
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
