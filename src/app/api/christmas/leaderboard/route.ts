import { json } from '@/lib/christmas/api-guard';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Public, read-only final podium. Only the three approved, non-flagged players'
 * best verified scores are returned. No email, phone, or user ID is exposed.
 */
export async function GET() {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('christmas_scores')
      .select('user_id, display_name, score, created_at, flagged, game_profiles!inner(review_status)')
      .eq('flagged', false)
      .in('game_profiles.review_status', ['clear', 'approved'])
      .order('score', { ascending: false })
      .order('created_at', { ascending: true })
      .limit(1000);

    if (error) {
      console.error('[christmas] public podium query failed:', error.code, error.message);
      return json({ error: 'podium_unavailable' }, 503);
    }

    const bestByPlayer = new Map<string, { place: number; name: string; score: number }>();
    for (const row of data ?? []) {
      if (!bestByPlayer.has(row.user_id)) {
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
    console.error('[christmas] public podium service unavailable:', error instanceof Error ? error.message : 'unknown error');
    return json({ error: 'podium_unavailable' }, 503);
  }
}
