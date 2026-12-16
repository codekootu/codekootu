'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Fingerprint, Loader2, ShieldCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import PasskeyManager from '@/components/auth/PasskeyManager';

export default function TeamSecurityPage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const verifyMember = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.replace('/team/login');
        return;
      }
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.role || profile.role === 'public') {
        await supabase.auth.signOut();
        router.replace('/team/login?error=team-access-required');
        return;
      }
      setChecking(false);
    };
    void verifyMember();
  }, [router, supabase]);

  if (checking) {
    return <div className="min-h-[100dvh] bg-[#05070a] text-white flex items-center justify-center gap-3"><Loader2 className="w-5 h-5 animate-spin text-[#e0231c]" /> Verifying membership…</div>;
  }

  return (
    <main className="min-h-[100dvh] bg-[#05070a] text-[#dfe7e0] p-5 sm:p-10">
      <div className="max-w-3xl mx-auto space-y-8">
        <Link href="/team/dashboard" className="inline-flex items-center gap-2 text-xs text-[#78837c] hover:text-white"><ArrowLeft className="w-4 h-4" /> Back to Workbench</Link>
        <header className="space-y-3">
          <div className="flex items-center gap-3 text-[#e0231c]"><ShieldCheck className="w-6 h-6" /><span className="text-[10px] uppercase tracking-[0.25em] font-mono">Account security</span></div>
          <h1 className="text-3xl sm:text-4xl font-light text-white">Security & Passkeys</h1>
          <p className="text-sm text-[#9aa69e] max-w-xl">Add a device-bound or synced passkey for faster, phishing-resistant Workbench access. Your device verifies you with Face ID, Touch ID, fingerprint, Windows Hello, or a device PIN.</p>
        </header>
        <PasskeyManager tone="team" />
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-xs text-[#9aa69e] leading-relaxed">
          <div className="flex items-center gap-2 text-white mb-2"><Fingerprint className="w-4 h-4 text-[#e0231c]" /> Recovery reminder</div>
          Keep your existing password sign-in and a second recovery route available. If you lose access to a device, remove its passkey after signing in through your recovery method.
        </div>
      </div>
    </main>
  );
}
