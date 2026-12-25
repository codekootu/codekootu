import type { Metadata } from 'next';
import ChristmasHallOfFame from '@/components/christmas/ChristmasHallOfFame';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Christmas 2026 Hall of Fame | Code Kootu',
  description: 'The final podium of the Code Kootu Christmas Arcade 2026.',
  robots: { index: true, follow: true },
};

export default async function ChristmasGamePage() {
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
      console.error('[christmas] hall of fame query failed:', error.code, error.message);
      return <ChristmasHallOfFame winners={[]} unavailable />;
    }

    // One best verified score per player; equal scores go to the earliest achievement.
    const bestByPlayer = new Map<string, { name: string; score: number }>();
    for (const row of data ?? []) {
      if (!bestByPlayer.has(row.user_id)) {
        bestByPlayer.set(row.user_id, { name: row.display_name, score: row.score });
      }
    }

    const winners = [...bestByPlayer.values()].slice(0, 3).map((row, index) => ({
      place: index + 1,
      name: row.name,
      score: row.score,
    }));

    return <ChristmasHallOfFame winners={winners} />;
  } catch (error) {
    console.error('[christmas] hall of fame service unavailable:', error instanceof Error ? error.message : 'unknown error');
    return <ChristmasHallOfFame winners={[]} unavailable />;
  }
}
