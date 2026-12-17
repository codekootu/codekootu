import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import ChristmasGame from '@/components/christmas/ChristmasGame';
import ChristmasComingSoon from '@/components/christmas/ChristmasComingSoon';
import { canAccessChristmasGame } from '@/lib/christmas/launch';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Santa Tree Jump — Code Kootu Christmas Edition',
  description: 'A little Christmas arcade challenge from Code Kootu.',
  robots: { index: false },
};

export default async function ChristmasGamePage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  // The launch decision is made on the server; a client clock or supplied email cannot unlock it.
  if (!canAccessChristmasGame(user)) return <ChristmasComingSoon />;

  let profile: { displayName: string; phone: string } | null = null;
  if (user) {
    const { data } = await supabase.from('game_profiles').select('display_name, phone').eq('user_id', user.id).maybeSingle();
    if (data) profile = { displayName: data.display_name, phone: data.phone };
  }
  const suggestedName = typeof user?.user_metadata?.full_name === 'string'
    ? user.user_metadata.full_name
    : typeof user?.user_metadata?.name === 'string'
      ? user.user_metadata.name
      : '';

  return <ChristmasGame sessionEmail={user?.email?.toLowerCase() ?? null} initialProfile={profile} suggestedName={suggestedName} />;
}
