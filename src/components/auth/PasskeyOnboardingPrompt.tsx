'use client';

import { useEffect, useMemo, useState } from 'react';
import { Fingerprint, ShieldCheck, X, Loader2, ArrowRight, LockKeyhole } from 'lucide-react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

export default function PasskeyOnboardingPrompt() {
  const supabase = useMemo(() => createClient(), []);
  const [open, setOpen] = useState(false);
  const [checking, setChecking] = useState(true);
  const [hasPasskey, setHasPasskey] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    const check = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !active) { setChecking(false); return; }

      try {
        const { data, error: listError } = await supabase.auth.passkey.list();
        if (!active) return;
        // If the list endpoint is temporarily unavailable, still show setup guidance.
        // Existing passkeys are only assumed when the server positively returns them.
        if (!listError && Array.isArray(data) && data.length > 0) {
          setHasPasskey(true);
          setOpen(false);
        } else {
          setHasPasskey(false);
          setOpen(true);
        }
      } catch {
        if (active) {
          setHasPasskey(false);
          setOpen(true);
        }
      } finally {
        if (active) setChecking(false);
      }
    };
    void check();
    return () => { active = false; };
  }, [supabase]);

  const dismiss = () => setOpen(false);

  const register = async () => {
    setWorking(true);
    setError('');
    try {
      if (!window.isSecureContext || !('PublicKeyCredential' in window)) {
        throw new Error('Passkeys need a supported browser in a secure context (HTTPS). Open https://codekootu.codes in an up-to-date browser, then try again.');
      }
      const { error: registerError } = await supabase.auth.registerPasskey();
      if (registerError) throw registerError;
      setHasPasskey(true);
      setOpen(false);
      setSuccess(true);
    } catch (err) {
      const e = err as Error & { code?: string; name?: string };
      if (e.name === 'NotAllowedError') {
        setError('Your browser or device cancelled the request, or the authenticator was unavailable. Nothing was changed. Enable your device screen lock, then select Add passkey and approve the browser prompt.');
      } else if (e.code === 'webauthn_credential_exists') {
        setError('This authenticator is already registered to your account. Refresh this page or open Security & Passkeys to check your registered devices.');
      } else if (e.code === 'webauthn_verification_failed') {
        setError('Supabase could not verify the device response. Use https://codekootu.codes (not a preview URL) and retry. Do not remove existing passkeys.');
      } else if (e.code === 'webauthn_challenge_expired') {
        setError('The security request expired. Select Add passkey and start again.');
      } else {
        setError(e.message || 'Passkey setup could not be completed. Your password sign-in remains available.');
      }
    } finally {
      setWorking(false);
    }
  };

  if (checking) return null;

  return (
    <>
      {!hasPasskey && (
        <div className="fixed bottom-4 right-4 z-[105] w-[min( calc(100vw - 2rem), 24rem)] rounded-xl border border-[#e0231c]/35 bg-[#0a0e12] p-4 shadow-2xl">
          <div className="flex items-start gap-3">
            <Fingerprint className="mt-0.5 h-5 w-5 shrink-0 text-[#ff625b]" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white">Protect this device with a passkey</p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#aab4ad]">You haven't confirmed a passkey for this account yet. Add one to use Face ID, Touch ID, fingerprint, Windows Hello, or your device PIN next time.</p>
              <button type="button" onClick={() => { setError(''); setOpen(true); }} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#e0231c] px-3 py-2 text-[11px] font-semibold text-white hover:bg-[#c91e19]">
                <Fingerprint className="h-3.5 w-3.5" /> Add a passkey for this device
              </button>
            </div>
          </div>
        </div>
      )}

      {success && (
        <div role="status" className="fixed bottom-5 left-5 z-[120] rounded-xl border border-emerald-500/30 bg-[#0a0e12] px-4 py-3 text-sm text-emerald-300 shadow-2xl">
          <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Passkey added. This device can now use passkey sign-in.</span>
        </div>
      )}

      {open && !hasPasskey && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby="passkey-onboarding-title">
          <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-[#e0231c]/30 bg-[#0a0e12] p-6 shadow-[0_25px_90px_rgba(0,0,0,0.75)] sm:p-8">
            <button type="button" onClick={dismiss} aria-label="Close passkey setup notice" className="absolute right-4 top-4 rounded-lg p-2 text-[#78837c] hover:bg-white/5 hover:text-white"><X className="h-4 w-4" /></button>
            <div className="mb-5 inline-flex rounded-2xl border border-[#e0231c]/25 bg-[#e0231c]/10 p-3 text-[#ff625b]"><Fingerprint className="h-7 w-7" /></div>
            <p className="mb-2 text-[10px] font-mono uppercase tracking-[0.25em] text-[#e0231c]">Workbench security update</p>
            <h2 id="passkey-onboarding-title" className="mb-3 pr-7 text-2xl font-light text-white sm:text-3xl">Add a passkey for this device.</h2>
            <p className="mb-5 text-sm leading-relaxed text-[#aab4ad]">Set up a faster, phishing-resistant way to access your Workbench. Your device can verify you with Face ID, Touch ID, fingerprint, Windows Hello, a device PIN, or a compatible password manager.</p>
            <div className="mb-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3"><Fingerprint className="mb-2 h-4 w-4 text-[#e0231c]" /><p className="text-xs font-medium text-white">Biometrics</p><p className="mt-1 text-[11px] leading-relaxed text-[#78837c]">Face ID, Touch ID, or fingerprint—where supported.</p></div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3"><LockKeyhole className="mb-2 h-4 w-4 text-[#e0231c]" /><p className="text-xs font-medium text-white">Device lock</p><p className="mt-1 text-[11px] leading-relaxed text-[#78837c]">Windows Hello, device PIN, or a compatible password manager.</p></div>
            </div>
            <div className="mb-5 rounded-xl border border-[#e0231c]/15 bg-[#e0231c]/[0.06] p-3 text-[11px] leading-relaxed text-[#b8c0ba]"><strong className="text-white">Your privacy:</strong> Code Kootu does not receive or store your fingerprint or face data. Your device or password manager keeps the passkey's private key and verifies you locally. Passkeys are optional; password sign-in remains available.</div>
            {error && <p role="alert" className="mb-4 rounded-lg border border-red-500/25 bg-red-500/10 p-3 text-xs leading-relaxed text-red-300">{error}</p>}
            <div className="flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={() => void register()} disabled={working} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#e0231c] px-4 py-3 text-xs font-semibold text-white transition hover:bg-[#c91e19] disabled:opacity-60">
                {working ? <Loader2 className="h-4 w-4 animate-spin" /> : <Fingerprint className="h-4 w-4" />}{working ? 'Waiting for your device…' : 'Add passkey now'}{!working && <ArrowRight className="h-3.5 w-3.5" />}
              </button>
              <button type="button" onClick={dismiss} disabled={working} className="rounded-xl border border-white/10 px-4 py-3 text-xs text-[#aab4ad] hover:bg-white/5 disabled:opacity-60">Maybe later</button>
            </div>
            <p className="mt-4 text-center text-[10px] leading-relaxed text-[#78837c]">You can return any time from <Link href="/team/security" className="text-white underline underline-offset-2">Security & Passkeys</Link>.</p>
          </div>
        </div>
      )}
    </>
  );
}
