import type { NextRequest } from 'next/server';
import { assertSameOrigin, json, readJson, requireUser } from '@/lib/christmas/api-guard';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  BOT_MAX_STDEV_TICKS,
  BOT_MIN_SAMPLES,
  ENGINE_VERSION,
  MAX_INPUTS,
  MAX_TICKS,
  replayRun,
} from '@/lib/christmas/engine';
import { UUID_RE } from '@/lib/christmas/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Finish a run. The body carries ONLY the recorded input (jump ticks) and the tick the
 * run ended on. There is deliberately no `score` field: the score is recomputed here by
 * replaying the run from the server-issued seed.
 */
export async function POST(req: NextRequest) {
  const blocked = assertSameOrigin(req);
  if (blocked) return blocked;

  const { supabase, user } = await requireUser();
  if (!user) return json({ error: 'unauthorized' }, 401);

  const body = (await readJson(req, 4 * 1024 * 1024)) as {
    sessionId?: unknown;
    endTick?: unknown;
    jumps?: unknown;
  } | null;
  if (!body || typeof body !== 'object') return json({ error: 'bad_request' }, 400);

  const { sessionId, endTick, jumps } = body;
  if (typeof sessionId !== 'string' || !UUID_RE.test(sessionId)) return json({ error: 'bad_request' }, 400);
  if (typeof endTick !== 'number' || !Number.isInteger(endTick) || endTick < 1 || endTick > MAX_TICKS) {
    return json({ error: 'bad_request' }, 400);
  }
  if (!Array.isArray(jumps) || jumps.length > MAX_INPUTS || !jumps.every((j) => typeof j === 'number')) {
    return json({ error: 'bad_request' }, 400);
  }

  const admin = createAdminClient();

  // Only the owner's own, still-active session can be finished.
  const { data: sess, error: sessErr } = await admin
    .from('game_sessions')
    .select('seed, status, engine_version')
    .eq('id', sessionId)
    .eq('user_id', user.id)
    .maybeSingle();
  if (sessErr) {
    console.error('[christmas] session lookup failed:', sessErr.code, sessErr.message);
    return json({ error: 'finish_failed' }, 500);
  }
  if (!sess) return json({ error: 'session_not_found' }, 404);
  if (sess.status !== 'active') return json({ error: 'session_not_active' }, 409);

  // Server-side replay with the server's own seed.
  let rejectReason: string | null = null;
  let ticks = 0;
  let score = 0;
  let trees = 0;
  let flagged = false; // audit note on the session only; never hides the score

  if (sess.engine_version !== ENGINE_VERSION) {
    rejectReason = 'engine_version_mismatch';
  } else {
    const replay = replayRun(Number(sess.seed), jumps as number[], endTick);
    if (!replay.ok) {
      rejectReason = replay.reason ?? 'replay_failed';
    } else {
      ticks = replay.endTick;
      score = replay.score;
      trees = replay.cleared;
      if (
        replay.leadSamples >= BOT_MIN_SAMPLES &&
        replay.leadStdev !== null &&
        replay.leadStdev < BOT_MAX_STDEV_TICKS
      ) {
        flagged = true;
      }
    }
  }

  const { data, error } = await admin.rpc('christmas_finalize_run', {
    p_session_id: sessionId,
    p_user_id: user.id,
    p_reject: rejectReason,
    p_claimed_end: endTick,
    p_ticks: ticks,
    p_score: score,
    p_trees: trees,
    p_jump_ticks: jumps,
    p_flagged: flagged,
  });

  if (error) {
    if (error.message.includes('session_not_active')) return json({ error: 'session_not_active' }, 409);
    if (error.message.includes('session_not_found')) return json({ error: 'session_not_found' }, 404);
    if (error.message.includes('profile_required')) return json({ error: 'profile_required' }, 409);
    console.error('[christmas] finalize failed:', error.code, error.message);
    return json({ error: 'finish_failed' }, 500);
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.o_saved) {
    // Always log the precise reason server-side (it is also stored on the session row).
    const why = rejectReason ?? row?.o_reason ?? 'unknown';
    console.warn('[christmas] run rejected:', why, { sessionId, endTick, ticks, score, inputs: jumps.length });
    // The client only gets a reason for harmless operational cases; anti-cheat reasons stay generic.
    const safe = why === 'engine_version_mismatch' ? why : undefined;
    return json({ ok: false, error: 'run_rejected', ...(safe ? { reason: safe } : {}) }, 422);
  }

  const { data: standing } = await supabase.rpc('christmas_my_standing');
  const s = Array.isArray(standing) ? standing[0] : standing;

  return json({
    ok: true,
    score: row.o_score,
    treesCleared: trees,
    best: s?.best_score ?? null,
    place: s?.place ?? null,
    totalPlayers: s?.total_players ?? null,
  });
}
