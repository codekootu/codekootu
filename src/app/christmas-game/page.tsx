import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import ChristmasGame from '@/components/christmas/ChristmasGame';
import { MOCK_USER, isDevMock, mockGetProfile } from '@/lib/christmas/dev-mock';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Santa Tree Jump — Code Kootu Christmas Edition',
  description: 'Help Santa jump the Christmas trees. Members-only mini-game with a live Top 20 leaderboard.',
  robots: { index: false },
};

export default async function ChristmasGamePage() {
  if (isDevMock()) {
    return <ChristmasGame sessionEmail={MOCK_USER.email} initialProfile={mockGetProfile()} devMock />;
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile: { displayName: string; phone: string } | null = null;
  if (user) {
    const { data } = await supabase
      .from('game_profiles')
      .select('display_name, phone')
      .eq('user_id', user.id)
      .maybeSingle();
    if (data) profile = { displayName: data.display_name, phone: data.phone };
  }

  return (
    <ChristmasGame
      sessionEmail={user?.email?.toLowerCase() ?? null}
      initialProfile={profile}
    />
  );
}
