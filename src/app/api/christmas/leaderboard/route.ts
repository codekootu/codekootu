import { json, requireUser } from '@/lib/christmas/api-guard';
import { isDevMock, mockLeaderboard } from '@/lib/christmas/dev-mock';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Top 20 (best run per player; ties broken by earliest timestamp). No emails/phones. */
export async function GET() {
  if (isDevMock()) return json(mockLeaderboard());

  const { supabase, user } = await requireUser();
  if (!user) return json({ error: 'unauthorized' }, 401);

  const [top, me] = await Promise.all([
    supabase.rpc('christmas_top20'),
    supabase.rpc('christmas_my_standing'),
  ]);
  if (top.error) {
    console.error('[christmas] leaderboard failed:', top.error.code, top.error.message);
    return json({ error: 'leaderboard_failed' }, 500);
  }
  const m = Array.isArray(me.data) ? me.data[0] : me.data;
  return json({
    top: (top.data ?? []).map((r: any) => ({
      place: r.place,
      name: r.display_name,
      score: r.score,
      achievedAt: r.achieved_at,
      isMe: r.is_me,
    })),
    me: m ? { best: m.best_score, place: m.place, total: m.total_players } : null,
  });
}
