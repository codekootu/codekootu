import type { Metadata } from 'next';
import ChristmasHallOfFame from '@/components/christmas/ChristmasHallOfFame';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Christmas 2026 Hall of Fame | Code Kootu',
  description: 'The final leaderboard and closing tribute of the Code Kootu Christmas Arcade 2026.',
  robots: { index: true, follow: true },
};

export default async function ChristmasGamePage() {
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

    const bestByPlayer = new Map<string, { name: string; score: number }>();
    for (const row of scores) {
      if (eligible.has(row.user_id) && !bestByPlayer.has(row.user_id)) {
        bestByPlayer.set(row.user_id, { name: row.display_name, score: row.score });
      }
    }

    const winners = [...bestByPlayer.values()].map((row, index) => ({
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
