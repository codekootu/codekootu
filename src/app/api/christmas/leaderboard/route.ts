import type { NextRequest } from 'next/server';
import { json, requireUser } from '@/lib/christmas/api-guard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Leaderboard (best run per player; ties broken by earliest timestamp). No emails/phones.
 * Default: top 20.  ?all=1 : everyone (up to 1000).
 */
export async function GET(req: NextRequest) {
  const { supabase, user } = await requireUser();
  if (!user) return json({ error: 'unauthorized' }, 401);

  const all = req.nextUrl.searchParams.get('all') === '1';
  const [top, me] = await Promise.all([
    supabase.rpc('christmas_leaderboard', { p_limit: all ? 1000 : 20, p_offset: 0 }),
    supabase.rpc('christmas_my_standing'),
  ]);
  if (top.error) {
    console.error('[christmas] leaderboard failed:', top.error.code, top.error.message);
    return json({ error: 'leaderboard_failed' }, 500);
  }
  const rows = top.data ?? [];
  const m = Array.isArray(me.data) ? me.data[0] : me.data;
  return json({
    top: rows.map((r: any) => ({
      place: r.place,
      name: r.display_name,
      score: r.score,
      achievedAt: r.achieved_at,
      isMe: r.is_me,
    })),
    total: rows[0]?.total_players ?? m?.total_players ?? 0,
    me: m ? { best: m.best_score, place: m.place, total: m.total_players } : null,
  });
}
