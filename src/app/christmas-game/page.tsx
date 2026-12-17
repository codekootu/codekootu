import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import ChristmasGame from '@/components/christmas/ChristmasGame';
import ChristmasComingSoon from '@/components/christmas/ChristmasComingSoon';
import { canAccessChristmasGame } from '@/lib/christmas/launch';
import { isBlockedChristmasEmail } from '@/lib/christmas/blocked-emails';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Santa Tree Jump — Code Kootu Christmas Edition',
  description: 'A little Christmas arcade challenge from Code Kootu.',
  robots: { index: false },
};

function RestrictedAccess({ reason }: { reason: 'blocked' | 'review' }) {
  return (
    <main className="min-h-screen bg-black text-white flex items-center justify-center px-6">
      <section className="max-w-md border border-red-500/40 bg-red-950/20 p-8 text-center">
        <p className="text-xs font-bold tracking-[0.25em] uppercase text-red-400">Access restricted</p>
        <h1 className="mt-3 text-2xl font-bold">
          {reason === 'review' ? 'This account is under identity review.' : 'This account cannot access the game.'}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-white/65">
          {reason === 'review'
            ? 'Game access is disabled until the Code Kootu team completes its review. Contact the team if you believe this is a mistake.'
            : 'If you believe this is a mistake, contact the Code Kootu team.'}
        </p>
      </section>
    </main>
  );
}

export default async function ChristmasGamePage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Explicitly blocked email addresses are denied before loading player data.
  if (isBlockedChristmasEmail(user?.email)) return <RestrictedAccess reason="blocked" />;

  // The launch decision is made on the server; a client clock or supplied email cannot unlock it.
  if (!canAccessChristmasGame(user)) return <ChristmasComingSoon />;

  if (user) {
    const { data: review } = await supabase
      .from('game_profiles')
      .select('review_status')
      .eq('user_id', user.id)
      .maybeSingle();
    if (review?.review_status === 'pending' || review?.review_status === 'high_priority') {
      return <RestrictedAccess reason="review" />;
    }
  }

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
