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
    const { data: scores, error: scoresError } = await admin
      .from('christmas_scores')
      .select('user_id, display_name, score, created_at, flagged')
      .eq('flagged', false)
      .order('score', { ascending: false })
      .order('created_at', { ascending: true })
      .limit(1000);

    if (scoresError) throw scoresError;

    const userIds = [...new Set((scores ?? []).map((row) => row.user_id))];
    if (userIds.length === 0) return <ChristmasHallOfFame winners={[]} />;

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

    const bestByPlayer = new Map<string, { name: string; score: number }>();
    for (const row of scores ?? []) {
      if (eligible.has(row.user_id) && !bestByPlayer.has(row.user_id)) {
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
    console.error('[christmas] hall of fame query failed:', error instanceof Error ? error.message : 'unknown error');
    return <ChristmasHallOfFame winners={[]} unavailable />;
  }
}
