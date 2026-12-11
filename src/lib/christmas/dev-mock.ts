/**
 * LOCAL DEV MOCK — lets you play the game without a Supabase project.
 *
 * Enabled only when NODE_ENV === 'development' AND CHRISTMAS_DEV_MOCK=1.
 * A production build can never enable it. State lives in server memory and is
 * wiped on restart. The run verification is the REAL engine replay.
 */
import { randomInt, randomUUID } from 'node:crypto';
import {
  BOT_MAX_STDEV_TICKS,
  BOT_MIN_SAMPLES,
  ENGINE_VERSION,
  MAX_TICKS,
  replayRun,
} from './engine';

export function isDevMock(): boolean {
  return process.env.NODE_ENV === 'development' && process.env.CHRISTMAS_DEV_MOCK === '1';
}

export const MOCK_USER = { id: 'dev-user', email: 'dev@example.com' };

interface MockScore { userId: string; name: string; score: number; at: number }
interface MockSession { seed: number; startedAt: number; status: 'active' | 'finished' | 'rejected' | 'expired' }
interface MockState {
  profile: { displayName: string; phone: string } | null;
  sessions: Map<string, MockSession>;
  scores: MockScore[];
}

const g = globalThis as unknown as { __christmasMock?: MockState };

function state(): MockState {
  if (!g.__christmasMock) {
    const now = Date.now();
    g.__christmasMock = {
      profile: null,
      sessions: new Map(),
      scores: [
        { userId: 'bot-1', name: 'Anjali K', score: 640, at: now - 900000 },
        { userId: 'bot-2', name: 'Rahul M', score: 410, at: now - 800000 },
        { userId: 'bot-3', name: 'Fathima S', score: 255, at: now - 700000 },
        { userId: 'bot-4', name: 'Arun V', score: 120, at: now - 600000 },
      ],
    };
  }
  return g.__christmasMock;
}

export function mockGetProfile() {
  return state().profile;
}

export function mockSaveProfile(displayName: string, phone: string) {
  state().profile = { displayName, phone };
}

export function mockStart() {
  const s = state();
  if (!s.profile) return { status: 409, body: { error: 'profile_required' } };
  for (const sess of s.sessions.values()) if (sess.status === 'active') sess.status = 'expired';
  const id = randomUUID();
  const seed = randomInt(0, 2 ** 32);
  s.sessions.set(id, { seed, startedAt: Date.now(), status: 'active' });
  return { status: 200, body: { sessionId: id, seed, engineVersion: ENGINE_VERSION, maxTicks: MAX_TICKS } };
}

function board() {
  const best = new Map<string, MockScore>();
  for (const sc of state().scores) {
    const cur = best.get(sc.userId);
    if (!cur || sc.score > cur.score || (sc.score === cur.score && sc.at < cur.at)) best.set(sc.userId, sc);
  }
  return [...best.values()].sort((a, b) => b.score - a.score || a.at - b.at);
}

export function mockLeaderboard() {
  const all = board();
  const top = all.slice(0, 20).map((r, i) => ({
    place: i + 1,
    name: r.name,
    score: r.score,
    achievedAt: new Date(r.at).toISOString(),
    isMe: r.userId === MOCK_USER.id,
  }));
  const idx = all.findIndex((r) => r.userId === MOCK_USER.id);
  const me = idx >= 0 ? { best: all[idx].score, place: idx + 1, total: all.length } : null;
  return { top, me };
}

export function mockFinish(sessionId: string, endTick: number, jumps: number[]) {
  const s = state();
  const sess = s.sessions.get(sessionId);
  if (!sess) return { status: 404, body: { error: 'session_not_found' } };
  if (sess.status !== 'active') return { status: 409, body: { error: 'session_not_active' } };
  sess.status = 'rejected'; // single use, consumed either way

  const replay = replayRun(sess.seed, jumps, endTick);
  if (!replay.ok) {
    console.warn('[christmas:mock] run rejected:', replay.reason);
    return { status: 422, body: { ok: false, error: 'run_rejected' } };
  }
  const elapsed = (Date.now() - sess.startedAt) / 1000;
  if (elapsed + 1 < replay.endTick / 60) {
    console.warn('[christmas:mock] run rejected: too_fast_for_real_time');
    return { status: 422, body: { ok: false, error: 'run_rejected' } };
  }

  const flagged =
    replay.leadSamples >= BOT_MIN_SAMPLES && replay.leadStdev !== null && replay.leadStdev < BOT_MAX_STDEV_TICKS;
  sess.status = 'finished';
  if (!flagged) {
    s.scores.push({ userId: MOCK_USER.id, name: s.profile?.displayName ?? 'Dev Player', score: replay.score, at: Date.now() });
  }
  const lb = mockLeaderboard();
  return {
    status: 200,
    body: {
      ok: true,
      score: replay.score,
      treesCleared: replay.cleared,
      pendingReview: flagged,
      best: lb.me?.best ?? null,
      place: lb.me?.place ?? null,
      totalPlayers: lb.me?.total ?? null,
    },
  };
}
