'use client';

import { useEffect, useMemo, useState } from 'react';
import { Fingerprint, ShieldCheck, X, Loader2, ArrowRight, LockKeyhole } from 'lucide-react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

const STORAGE_PREFIX = 'codekootu:passkey-onboarding-dismissed:';

export default function PasskeyOnboardingPrompt() {
  const supabase = useMemo(() => createClient(), []);
  const [open, setOpen] = useState(false);
  const [checking, setChecking] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    const check = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !active) { setChecking(false); return; }

      try {
        const key = STORAGE_PREFIX + user.id;
        if (window.localStorage.getItem(key) === '1') {
          setChecking(false);
          return;
        }
        const { data, error: listError } = await supabase.auth.passkey.list();
        if (!active) return;
        if (!listError && (!data || data.length === 0)) setOpen(true);
      } catch {
        // A transient passkey-list failure must not block Workbench access.
      } finally {
        if (active) setChecking(false);
      }
    };
    void check();
    return () => { active = false; };
  }, [supabase]);

  const dismiss = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      try { window.localStorage.setItem(STORAGE_PREFIX + user.id, '1'); } catch {}
    }
    setOpen(false);
  };

  const register = async () => {
    setWorking(true);
    setError('');
    try {
      if (!window.isSecureContext || !('PublicKeyCredential' in window)) {
        throw new Error('Passkeys need a supported browser in a secure context (HTTPS). Open codekootu.codes in an up-to-date browser, then try again.');
      }
      const { error: registerError } = await supabase.auth.registerPasskey();
      if (registerError) throw registerError;
      setSuccess(true);
      await dismiss();
    } catch (err) {
      const e = err as Error & { code?: string; name?: string };
      if (e.name === 'NotAllowedError') {
        setError('Your browser or device cancelled the request, or the authenticator was unavailable. Nothing was changed. Make sure your device screen lock is enabled, then select Set up now and approve the browser prompt.');
      } else if (e.code === 'webauthn_credential_exists') {
        setError('This authenticator is already registered to your account. Refresh the Security & Passkeys page to see it.');
      } else if (e.code === 'webauthn_verification_failed') {
        setError('Your device created a response, but Supabase could not verify it. Check that you are using https://codekootu.codes (not a preview URL), then retry. Do not remove existing passkeys.');
      } else if (e.code === 'webauthn_challenge_expired') {
        setError('The security request expired before it was completed. Please start setup again.');
      } else {
        setError(e.message || 'Passkey setup could not be completed. Your usual password sign-in remains available.');
      }
    } finally {
      setWorking(false);
    }
  };

  if (checking || !open) return success ? (
    <div role="status" className="fixed bottom-5 right-5 z-[120] rounded-xl border border-emerald-500/30 bg-[#0a0e12] px-4 py-3 text-sm text-emerald-300 shadow-2xl">
      <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Passkey added. This device can now use passkey sign-in.</span>
    </div>
  ) : null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby="passkey-onboarding-title">
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-[#e0231c]/30 bg-[#0a0e12] p-6 shadow-[0_25px_90px_rgba(0,0,0,0.75)] sm:p-8">
        <button type="button" onClick={() => void dismiss()} aria-label="Close passkey setup notice" className="absolute right-4 top-4 rounded-lg p-2 text-[#78837c] hover:bg-white/5 hover:text-white">
          <X className="h-4 w-4" />
        </button>
        <div className="mb-5 inline-flex rounded-2xl border border-[#e0231c]/25 bg-[#e0231c]/10 p-3 text-[#ff625b]">
          <Fingerprint className="h-7 w-7" />
        </div>
        <p className="mb-2 text-[10px] font-mono uppercase tracking-[0.25em] text-[#e0231c]">Workbench security update</p>
        <h2 id="passkey-onboarding-title" className="mb-3 pr-7 text-2xl font-light text-white sm:text-3xl">Biometric & device-lock sign-in is now available.</h2>
        <p className="mb-5 text-sm leading-relaxed text-[#aab4ad]">
          You can add a passkey to this account and use your device's built-in security to sign in next time—without typing your password.
        </p>
        <div className="mb-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <Fingerprint className="mb-2 h-4 w-4 text-[#e0231c]" />
            <p className="text-xs font-medium text-white">Biometrics</p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#78837c]">Face ID, Touch ID, or fingerprint—where supported.</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <LockKeyhole className="mb-2 h-4 w-4 text-[#e0231c]" />
            <p className="text-xs font-medium text-white">Device lock</p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#78837c]">Windows Hello, device PIN, or a compatible password manager.</p>
          </div>
        </div>
        <div className="mb-5 rounded-xl border border-[#e0231c]/15 bg-[#e0231c]/[0.06] p-3 text-[11px] leading-relaxed text-[#b8c0ba]">
          <strong className="text-white">Your privacy:</strong> Code Kootu does not receive or store your fingerprint or face data. Your device or password manager keeps the passkey's private key and verifies you locally. Passkeys are optional; your current password sign-in will continue to work.
        </div>
        {error && <p role="alert" className="mb-4 rounded-lg border border-red-500/25 bg-red-500/10 p-3 text-xs leading-relaxed text-red-300">{error}</p>}
        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="button" onClick={() => void register()} disabled={working} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#e0231c] px-4 py-3 text-xs font-semibold text-white transition hover:bg-[#c91e19] disabled:opacity-60">
            {working ? <Loader2 className="h-4 w-4 animate-spin" /> : <Fingerprint className="h-4 w-4" />}
            {working ? 'Waiting for your device…' : 'Set up now'}
            {!working && <ArrowRight className="h-3.5 w-3.5" />}
          </button>
          <button type="button" onClick={() => void dismiss()} disabled={working} className="rounded-xl border border-white/10 px-4 py-3 text-xs text-[#aab4ad] hover:bg-white/5 disabled:opacity-60">
            Maybe later
          </button>
        </div>
        <p className="mt-4 text-center text-[10px] leading-relaxed text-[#78837c]">
          You can set this up anytime from <Link href="/team/security" onClick={() => void dismiss()} className="text-white underline underline-offset-2">Security & Passkeys</Link> in the Workbench.
        </p>
      </div>
    </div>
  );
}
