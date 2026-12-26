import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import ChristmasGame from '@/components/christmas/ChristmasGame';
import { canAccessChristmasGame } from '@/lib/christmas/launch';
import { isBlockedChristmasEmail } from '@/lib/christmas/blocked-emails';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Christmas Arcade — Endless Winter Run | CodeKootu',
  description: 'Play the CodeKootu Christmas Arcade. Play anonymously or sign in to save verified scores.',
  robots: { index: true, follow: true },
  keywords: ['CodeKootu Christmas Arcade', 'Christmas game', 'endless winter run', 'play online'],
  alternates: { canonical: 'https://www.codekootu.codes/christmas-game' },
  openGraph: { title: 'Christmas Arcade | CodeKootu', description: 'Play the endless winter run.', url: 'https://www.codekootu.codes/christmas-game', siteName: 'CodeKootu', type: 'website' },
  twitter: { card: 'summary', title: 'Christmas Arcade | CodeKootu', description: 'Play the endless winter run.' },
};

export default async function ChristmasGamePage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (user && isBlockedChristmasEmail(user.email)) {
    return <main className="flex min-h-screen items-center justify-center bg-black px-6 text-center text-white"><div className="max-w-md border border-red-500/30 p-8"><h1 className="text-xl font-bold">Gameplay unavailable</h1><p className="mt-3 text-sm text-white/60">This account cannot access game submissions.</p></div></main>;
  }
  if (user && !canAccessChristmasGame(user)) {
    return <main className="flex min-h-screen items-center justify-center bg-black px-6 text-center text-white"><div className="max-w-md border border-white/15 p-8"><h1 className="text-xl font-bold">Game access is not open yet</h1><p className="mt-3 text-sm text-white/60">Please check back when access opens.</p></div></main>;
  }

  let profile: { display_name: string; phone: string } | null = null;
  if (user) {
    const { data: review, error } = await supabase.from('game_profiles').select('review_status').eq('user_id', user.id).maybeSingle();
    if (error || review?.review_status === 'rejected') {
      return <main className="flex min-h-screen items-center justify-center bg-black px-6 text-center text-white"><div className="max-w-md border border-red-500/30 p-8"><h1 className="text-xl font-bold">Gameplay unavailable</h1><p className="mt-3 text-sm text-white/60">This account cannot currently access game submissions.</p></div></main>;
    }
    const result = await supabase.from('game_profiles').select('display_name, phone').eq('user_id', user.id).maybeSingle();
    profile = result.data;
  }

  return <ChristmasGame sessionEmail={user?.email?.toLowerCase() ?? null} initialProfile={profile ? { displayName: profile.display_name, phone: profile.phone } : null} />;
}
