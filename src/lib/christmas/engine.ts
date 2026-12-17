/**
 * Santa Tree Jump — deterministic, server-replayable simulation.
 * Keep this module free of browser APIs and wall-clock time. Any rules change
 * requires an ENGINE_VERSION bump so older active sessions cannot be replayed
 * against different physics.
 */
export const ENGINE_VERSION = 15;
export const TICK_RATE = 60;
export const MAX_TICKS = TICK_RATE * 60 * 60 * 24; // 24 h safety bound; a run ends only on a crash
export const WORLD_W = 960;
export const WORLD_H = 360;
export const GROUND_Y = 300;
export const SANTA_X = 140;
export const SANTA_W = 26;
export const SANTA_H = 40;
export const DUCK_H = 22;
export const GRAVITY = 0.62;
export const JUMP_V = 12.6;
export const MAX_JUMPS = 150_000;
export const MAX_INPUTS = 400_000;
export const BOT_MIN_SAMPLES = 30;
export const BOT_MAX_STDEV_TICKS = 3.0;

export interface Obstacle {
  x: number;
  w: number;
  h: number;
  kind: number;
  type: 'ground' | 'air';
  /** Score awarded when this obstacle is cleared (only the first part of a pattern carries points). */
  pts?: number;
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
/**
 * DIFFICULTY SCHEDULE  (everything is keyed to SCORE, so it matches what players see)
 *
 * Only + - * / and Math.sqrt are used (no exp/pow/log): those are exactly rounded
 * everywhere, so the browser and the server replay stay bit-identical for 24 h.
 *
 *   stage      speed (px/tick)   what it should feel like
 *   0-1k       6 -> 13           gentle opening
 *   1k-8k      13 -> 28          a steady, noticeable climb
 *   8k-13k     28 -> 35          really tough: big clusters, tall trees, little breathing room
 *   13k-20k    35 -> 41.5        extremely hard: timing windows shrink toward ~65ms
 *   20k+       -> 43.5 (flat)    very quick, still humanly doable, and the same forever
 *
 * Never raise the top speed to 46 or above: a 26px tree and the 20px hitbox could then
 * be skipped between two ticks.
 */
type Knots = readonly (readonly [number, number])[];
function lerpTable(x: number, t: Knots): number {
  if (x <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) {
    if (x < t[i][0]) {
      const x0 = t[i - 1][0], y0 = t[i - 1][1], x1 = t[i][0], y1 = t[i][1];
      return y0 + (y1 - y0) * ((x - x0) / (x1 - x0));
    }
  }
  return t[t.length - 1][1];
}
export const SPEED_BY_SCORE: Knots = [
  [0, 6.2], [300, 9.5], [1000, 13], [2000, 15.5], [3000, 17.8], [4000, 20], [5000, 22],
  [6000, 24], [7000, 26], [8000, 28], [10000, 31], [12000, 33.5], [13000, 35],
  [15000, 37.2], [17500, 39.6], [20000, 41.5], [25000, 43], [30000, 43.5],
];
/** 0 = reference-easy patterns, 1 = the hardest patterns the game ever produces. */
export const DIFFICULTY_BY_SCORE: Knots = [
  [0, 0], [1000, 0], [3000, 0.1], [5000, 0.22], [8000, 0.45], [10000, 0.58],
  [13000, 0.78], [15000, 0.88], [20000, 1],
];
/**
 * The tables are keyed to "stage". Up to 4000, stage == score. After that the climb is
 * stretched so the hardest setting arrives after about 20 minutes of play.
 */
const STRETCH_FROM = 4000;
const STRETCH = 3.65;
const PEAK_STAGE = 30000;
export const PEAK_SCORE = Math.ceil(STRETCH_FROM + (PEAK_STAGE - STRETCH_FROM) * STRETCH);
function stageFor(score: number): number {
  return score <= STRETCH_FROM ? score : STRETCH_FROM + (score - STRETCH_FROM) / STRETCH;
}
export function speedForScore(score: number): number { return lerpTable(stageFor(score), SPEED_BY_SCORE); }
export function difficultyForScore(score: number): number { return lerpTable(stageFor(score), DIFFICULTY_BY_SCORE); }
/**
 * Points per cleared pattern. They grow with the difficulty, so the score climbs
 * faster as the game gets faster. Speed is keyed to score, so higher values here also
 * make each difficulty stage arrive sooner in real time.
 */
export const POINTS_BY_SCORE: Knots = [
  [0, 10], [1000, 14], [2000, 20], [4000, 32], [8000, 50], [13000, 70], [20000, 90],
];
export function pointsForScore(score: number): number {
  return Math.floor(lerpTable(stageFor(score), POINTS_BY_SCORE));
}

/*
 * JUMP PHYSICS (exact). The sim integrates in discrete ticks (hgt += vy, THEN vy -= g)
 * so hgt(n) = JUMP_V*n - G*n(n-1)/2: the continuous parabola with launch speed
 * JUMP_V + G/2. Using plain JUMP_V under-estimates the apex by ~6px and the airtime
 * by ~1 tick, which is enough to make "guaranteed" gaps unfair.
 */
const JUMP_EFF = JUMP_V + GRAVITY / 2;
const AIR_TICKS = (2 * JUMP_EFF) / GRAVITY; // ticks from take-off to landing
/** Ticks spent below height h on ONE side of a jump (rise to h, or fall from h). */
function ticksBelow(h: number): number {
  const disc = JUMP_EFF * JUMP_EFF - 2 * GRAVITY * h;
  const above = disc <= 0 ? 0 : (2 * Math.sqrt(disc)) / GRAVITY;
  return (AIR_TICKS - above) / 2;
}

/*
 * FAIRNESS RULES - these never loosen, which is what keeps a brutal run skill-based:
 *  1. Every cluster is clearable in ONE jump with >= SLACK_TICKS of valid take-off timing.
 *  2. Every gap is >= the UNCONDITIONAL bound (gapNeeded): even if the player jumps at the
 *     very last valid tick on obstacle A, obstacle B is still fully beatable. (The screen
 *     only shows ~790px ahead, so at a jump decision the next obstacle is usually
 *     off-screen: a gap that only works for "early" jumps would be blind luck.)
 *  3. Difficulty comes from speed, cluster size/height, duck frequency and shrinking
 *     breathing room - never from hidden traps.
 */
const SLACK_TICKS = 4; // ~67ms
const GAP_MARGIN_TICKS = 1.5;
const GAP_EXTRA_TICKS = 14; // random extra clear ground at max difficulty
const TALL_EXTRA = 40; // tallest trees drift from 34..82 up to 74..122 (apex is ~134)
const CLUSTER_MAX = 10;
/** Score at which clusters of 2,3,...,CLUSTER_MAX trees unlock. */
const CLUSTER_GATE_S = [300, 1400, 3500, 6000, 8500, 11000, 14000, 17000, 20000];
/** Share of tree patterns that are "full" (pushed to the one-jump limit) at difficulty 1. */
const FULL_CLUSTER_SHARE = 0.6;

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
  /** Points banked from cleared obstacles (see Obstacle.pts). */
  points = 0;
  /** mulberry32 - integer-only PRNG state, identical everywhere. */
  private rngState = 0;
  private rand(): number {
    this.rngState = (this.rngState + 0x6d2b79f5) >>> 0;
    let t = this.rngState;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  private genX = 720;
  private lastWasAir = false;
  private genPoints = 0; // points of everything generated so far (mirror of Sim.points)
  private spawned = 0;
  private tail: Tail = { air: false, late: 0, span: 0 };
  nextIdx = 0;
  constructor(seed: number) {
    this.seed = seed >>> 0;
    this.rngState = this.seed;
    this.ensureObstacles();
  }
  get score(): number { return this.points + Math.floor(this.dist / 100); }
  get level(): number { return levelForScore(this.score); }
  get speed(): number {
    // Pure function of the current score: no gusts, no per-tick modifiers, so every
    // gap the generator computed from this same curve stays fair for the whole run.
    return speedForScore(this.score);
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
        this.points += o.pts ?? 10;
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
  /**
   * Build the next pattern. `genX` is the END of the previous pattern; the new pattern
   * is placed after a gap computed from the real shapes on both sides of it, so the
   * spacing is exact, never a guess.
   */
  private spawn() {
    const r = () => this.rand();
    const base = this.genX;
    // The score Santa will have when his front edge reaches this spot: an exact mirror
    // of Sim.score, so the schedule is keyed to what the player actually sees.
    const S = this.genPoints + Math.floor(Math.max(0, base - SANTA_X - SANTA_W) / 100);
    const s = speedForScore(S);
    const p = difficultyForScore(S);

    // Duck (air) obstacles: one hazard you cannot jump. They appear after a warm-up, get
    // likelier with difficulty, and never come back to back so each one stays readable.
    const airChance = base > 1500 ? 0.14 + 0.24 * p : 0;
    const makeAir = !this.lastWasAir && airChance > 0 && r() < airChance;
    this.lastWasAir = makeAir;

    // ---- roll the pattern's shape (relative offsets) ----
    const parts: { dx: number; w: number; h: number; kind: number; type: 'ground' | 'air' }[] = [];
    let topH: number; // tallest ground part, or -1 for a duck obstacle
    let late = 0;
    if (makeAir) {
      const w = 54 + Math.floor(r() * 24);
      parts.push({ dx: 0, w, h: 18, kind: Math.floor(r() * 4), type: 'air' });
      topH = -1;
    } else {
      topH = this.rollCluster(parts, S, s, p);
      // latest valid take-off: Santa must already be high enough when his front edge reaches each tree
      late = Infinity;
      for (const q of parts) late = Math.min(late, q.dx / s - ticksBelow(q.h));
    }
    const span = parts[parts.length - 1].dx + parts[parts.length - 1].w;

    // ---- spacing ----
    // Easy end: the reference rule (one full jump + 110px of clear ground, plus a random
    // extra up to about one more jump). Hard end: the minimum eases down to the exact
    // unconditional bound and the random extra shrinks to a few ticks, so obstacles
    // arrive almost back to back - but never closer than fairness allows.
    const air = AIR_TICKS * s;
    let gap = 0;
    if (this.spawned > 0) {
      const need = gapNeeded(this.tail, topH, s);
      let minPx = (1 - p) * (air * 0.95 + 110) + p * need;
      if (minPx < need) minPx = need;
      const extraPx = (1 - p) * (air * 0.95 + 160) + p * (GAP_EXTRA_TICKS * s);
      gap = Math.floor(minPx + r() * extraPx);
    }
    const x0 = base + gap;
    const pts = pointsForScore(S);
    let end = x0;
    for (let i = 0; i < parts.length; i++) {
      const q = parts[i];
      this.obstacles.push({ x: x0 + q.dx, w: q.w, h: q.h, kind: q.kind, type: q.type, pts: i === 0 ? pts : 0 });
      end = x0 + q.dx + q.w;
    }
    this.genPoints += pts;
    this.genX = end;
    this.tail = { air: makeAir, late, span };
    this.spawned++;
  }

  /**
   * Reference cluster logic, scaled up with difficulty: 1..N trees, shrunk until ONE jump
   * (with SLACK_TICKS of timing margin) can clear the whole cluster. Returns the tallest
   * tree's height.
   */
  private rollCluster(
    parts: { dx: number; w: number; h: number; kind: number; type: 'ground' | 'air' }[],
    S: number, s: number, p: number,
  ): number {
    const r = () => this.rand();

    // Largest cluster unlocked at this score.
    let maxK = 1;
    for (let k = 2; k <= CLUSTER_MAX; k++) if (stageFor(S) >= CLUSTER_GATE_S[k - 2]) maxK = k;

    // Start: the reference odds (28% pairs, 12% triples). Each extra tree is `ratio` as
    // likely as the one before; ratio climbs toward 0.95 so late clusters run long.
    const pMulti = 0.28 + 0.62 * p;
    const ratio = 0.12 / 0.28 + 0.52 * p;
    const roll = r();
    let count = 1;
    let thr = pMulti;
    for (let k = 2; k <= maxK; k++) {
      if (roll < thr) count = k;
      thr *= ratio;
    }
    // "Full" clusters: ask for the biggest cluster unlocked, then let the fit loop below
    // cut it back to the very limit of what one jump can clear. Those leave only
    // ~SLACK_TICKS of timing room and make up a growing share of the late game.
    const p3 = p * p * p;
    if (maxK > 1 && r() < FULL_CLUSTER_SHARE * p3) count = maxK;

    // Trees get taller: 34..82 at the start, drifting to 74..122.
    const extraH = Math.floor(p * TALL_EXTRA);
    const loH = 34 + extraH;
    const heights: number[] = [];
    const widths: number[] = [];
    const gaps: number[] = [];
    for (let i = 0; i < count; i++) {
      heights.push(loH + Math.floor(r() * 49));
      widths.push(26 + Math.floor(r() * 17)); // 26..42
      gaps.push(16 + Math.floor(r() * 18)); // 16..33 inside cluster
    }

    // EXACT take-off window (ticks) for the first n trees: Santa must already be above each
    // tree when his front edge reaches it, and stay above it until his rear edge has passed.
    const windowTicks = (n: number): number => {
      let x = 0;
      let latest = Infinity;
      let earliest = -Infinity;
      for (let i = 0; i < n; i++) {
        if (i > 0) x += gaps[i];
        const tb = ticksBelow(heights[i]);
        latest = Math.min(latest, x / s - tb);
        earliest = Math.max(earliest, (x + widths[i] + SANTA_W) / s + tb - AIR_TICKS);
        x += widths[i];
      }
      return latest - earliest;
    };
    // Drop trees from the back until one jump fits; if even one tree is too tight
    // (very tall at very high speed), lower that tree.
    while (count > 1 && windowTicks(count) < SLACK_TICKS) count--;
    while (heights[0] > 34 && windowTicks(1) < SLACK_TICKS) heights[0]--;

    let dx = 0;
    let top = 0;
    for (let i = 0; i < count; i++) {
      if (i > 0) dx += gaps[i];
      parts.push({ dx, w: widths[i], h: heights[i], kind: Math.floor(r() * 4), type: 'ground' });
      if (heights[i] > top) top = heights[i];
      dx += widths[i];
    }
    return top;
  }
}

/** What the previous pattern leaves behind, as far as spacing is concerned. */
interface Tail {
  air: boolean; // duck obstacle (Santa stays on the ground)
  late: number; // ground pattern: latest valid take-off, in ticks relative to the front edge reaching its first tree
  span: number; // px from the first part's left edge to the last part's right edge
}

/**
 * Smallest clear ground (px) after `prev` such that, whatever valid timing the player
 * used on `prev`, `next` still has >= SLACK_TICKS of valid timing left.
 */
function gapNeeded(prev: Tail, nextTop: number, s: number): number {
  // ticks of preparation the next pattern needs before its first edge arrives
  const prep = nextTop < 0 ? 3 : 1 + SLACK_TICKS + ticksBelow(nextTop);
  if (prev.air) return (prep + GAP_MARGIN_TICKS) * s + SANTA_W; // release the duck once the rear clears
  // latest landing = latest take-off + one full jump
  return (prev.late + AIR_TICKS + prep + GAP_MARGIN_TICKS) * s - prev.span;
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
