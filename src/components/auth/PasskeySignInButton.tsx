'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Fingerprint, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

type Props = {
  destination: '/portal/dashboard' | '/team/dashboard';
  tone?: 'public' | 'team';
};

export default function PasskeySignInButton({ destination, tone = 'public' }: Props) {
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const team = tone === 'team';

  const signIn = async () => {
    setLoading(true);
    setError('');
    try {
      const { data, error: authError } = await supabase.auth.signInWithPasskey();
      if (authError) throw authError;
      if (!data.user) throw new Error('Passkey sign-in did not return an account.');

      if (team) {
        // A valid public-portal passkey must never grant Workbench access.
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .maybeSingle();

        if (profileError || !profile || !profile.role || profile.role === 'public') {
          await supabase.auth.signOut();
          throw new Error('This passkey belongs to an account without Team Workbench membership.');
        }
      }

      window.location.assign(destination);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Passkey sign-in failed.';
      setError(message);
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={signIn}
        disabled={loading}
        className={`w-full rounded-xl border px-4 py-3.5 text-xs font-semibold tracking-wide flex items-center justify-center gap-3 transition-all disabled:opacity-50 ${team
          ? 'border-[#e0231c]/45 bg-[#e0231c]/10 hover:bg-[#e0231c]/20 text-white'
          : 'border-[#2dd4bf]/40 bg-[#2dd4bf]/10 hover:bg-[#2dd4bf]/20 text-[#2dd4bf]'}`}
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Fingerprint className="w-4 h-4" />}
        <span>{loading ? 'Verifying passkey…' : 'Continue with a passkey'}</span>
      </button>
      {error && <p role="alert" className="text-xs text-red-400 font-mono">{error}</p>}
    </div>
  );
}
