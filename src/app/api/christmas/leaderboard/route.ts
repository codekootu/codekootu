import { json } from '@/lib/christmas/api-guard';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Public final podium: approved, non-flagged best score per player. No private fields. */
export async function GET() {
  try {
    const admin = createAdminClient();
    const { data: scores, error: scoresError } = await admin
      .from('christmas_scores')
      .select('user_id, display_name, score, created_at, flagged')
      .eq('flagged', false)
      .order('score', { ascending: false })
      .order('created_at', { ascending: true })
      .limit(1000);
    if (scoresError) throw scoresError;

    const userIds = [...new Set((scores ?? []).map((row) => row.user_id))];
    if (!userIds.length) return json({ top: [], total: 0 });

    const { data: profiles, error: profilesError } = await admin
      .from('game_profiles')
      .select('user_id, review_status')
      .in('user_id', userIds);
    if (profilesError) throw profilesError;

    const eligible = new Set(
      (profiles ?? [])
        .filter((profile) => profile.review_status === 'clear' || profile.review_status === 'approved')
        .map((profile) => profile.user_id),
    );
    const bestByPlayer = new Map<string, { place: number; name: string; score: number }>();
    for (const row of scores ?? []) {
      if (eligible.has(row.user_id) && !bestByPlayer.has(row.user_id)) {
        bestByPlayer.set(row.user_id, {
          place: bestByPlayer.size + 1,
          name: row.display_name,
          score: row.score,
        });
      }
      if (bestByPlayer.size === 3) break;
    }
    return json({ top: [...bestByPlayer.values()], total: bestByPlayer.size });
  } catch (error) {
    console.error('[christmas] public podium query failed:', error instanceof Error ? error.message : 'unknown error');
    return json({ error: 'podium_unavailable' }, 503);
  }
}
