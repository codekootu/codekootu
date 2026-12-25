import { json } from '@/lib/christmas/api-guard';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Public final leaderboard: one best verified score per approved player. */
export async function GET() {
  try {
    const admin = createAdminClient();
    const pageSize = 1000;
    const scores: { user_id: string; display_name: string; score: number; created_at: string; flagged: boolean }[] = [];
    for (let from = 0; ; from += pageSize) {
      const { data, error } = await admin
        .from('christmas_scores')
        .select('user_id, display_name, score, created_at, flagged')
        .eq('flagged', false)
        .order('score', { ascending: false })
        .order('created_at', { ascending: true })
        .range(from, from + pageSize - 1);
      if (error) throw error;
      scores.push(...(data ?? []));
      if (!data || data.length < pageSize) break;
    }

    const userIds = [...new Set(scores.map((row) => row.user_id))];
    const eligible = new Set<string>();
    for (let from = 0; from < userIds.length; from += pageSize) {
      const ids = userIds.slice(from, from + pageSize);
      const { data: profiles, error } = await admin
        .from('game_profiles')
        .select('user_id, review_status')
        .in('user_id', ids);
      if (error) throw error;
      for (const profile of profiles ?? []) {
        if (profile.review_status === 'clear' || profile.review_status === 'approved') eligible.add(profile.user_id);
      }
    }

    const bestByPlayer = new Map<string, { place: number; name: string; score: number }>();
    for (const row of scores) {
      if (eligible.has(row.user_id) && !bestByPlayer.has(row.user_id)) {
        bestByPlayer.set(row.user_id, { place: bestByPlayer.size + 1, name: row.display_name, score: row.score });
      }
    }
    return json({ participants: [...bestByPlayer.values()], total: bestByPlayer.size });
  } catch (error) {
    console.error('[christmas] public leaderboard query failed:', error instanceof Error ? error.message : 'unknown error');
    return json({ error: 'leaderboard_unavailable' }, 503);
  }
}
