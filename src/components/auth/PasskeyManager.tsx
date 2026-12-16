'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Fingerprint, Loader2, Plus, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

type PasskeyRecord = {
  id: string;
  friendly_name?: string | null;
  created_at?: string;
  last_used_at?: string | null;
};

type Props = { tone?: 'public' | 'team' };

export default function PasskeyManager({ tone = 'public' }: Props) {
  const supabase = useMemo(() => createClient(), []);
  const team = tone === 'team';
  const [passkeys, setPasskeys] = useState<PasskeyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    const { data, error: listError } = await supabase.auth.passkey.list();
    if (listError) {
      setError(listError.message);
    } else {
      setPasskeys((data || []) as PasskeyRecord[]);
      setError('');
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => { void refresh(); }, [refresh]);

  const register = async () => {
    setWorking(true);
    setError('');
    setMessage('');
    try {
      const { data, error: registerError } = await supabase.auth.registerPasskey();
      if (registerError) throw registerError;
      setMessage(data?.friendly_name ? `Passkey added: ${data.friendly_name}` : 'Passkey added successfully.');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not register this passkey.');
    } finally {
      setWorking(false);
    }
  };

  const rename = async (passkey: PasskeyRecord) => {
    const nextName = window.prompt('Name this passkey (for example, iPhone or MacBook):', passkey.friendly_name || '');
    if (nextName === null) return;
    const friendlyName = nextName.trim().slice(0, 120);
    if (!friendlyName) return;
    setWorking(true);
    setError('');
    const { error: updateError } = await supabase.auth.passkey.update({
      passkeyId: passkey.id,
      friendlyName,
    });
    if (updateError) setError(updateError.message);
    else {
      setMessage('Passkey name updated.');
      await refresh();
    }
    setWorking(false);
  };

  const remove = async (passkey: PasskeyRecord) => {
    if (!window.confirm(`Remove the passkey "${passkey.friendly_name || 'this device'}"? You will no longer be able to sign in with it.`)) return;
    setWorking(true);
    setError('');
    const { error: deleteError } = await supabase.auth.passkey.delete({ passkeyId: passkey.id });
    if (deleteError) setError(deleteError.message);
    else {
      setMessage('Passkey removed.');
      await refresh();
    }
    setWorking(false);
  };

  const border = team ? 'border-[#e0231c]/20' : 'border-[#2dd4bf]/20';
  const accent = team ? 'text-[#e0231c]' : 'text-[#2dd4bf]';

  return (
    <section className={`rounded-2xl border ${border} bg-[#0a0e12] p-5 sm:p-6 space-y-4`}>
      <div className="flex items-start gap-3">
        <div className={`rounded-xl bg-white/5 p-3 ${accent}`}><Fingerprint className="w-6 h-6" /></div>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-medium text-white">Passkeys & biometrics</h2>
          <p className="text-xs text-[#9aa69e] mt-1 leading-relaxed">
            Sign in securely with Face ID, Touch ID, fingerprint, Windows Hello, your device PIN, or a synced password manager.
          </p>
        </div>
        <ShieldCheck className={`w-5 h-5 shrink-0 ${accent}`} />
      </div>

      <button type="button" onClick={register} disabled={working}
        className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg px-4 py-3 text-xs font-semibold border ${border} bg-white/5 hover:bg-white/10 text-white disabled:opacity-50`}>
        {working ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
        Add a passkey for this device
      </button>

      {message && <p role="status" className="text-xs text-emerald-400">{message}</p>}
      {error && <p role="alert" className="text-xs text-red-400 break-words">{error}</p>}

      <div className="border-t border-white/10 pt-3 space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-[10px] uppercase tracking-widest text-[#78837c]">Registered passkeys</p>
          <button type="button" onClick={() => void refresh()} disabled={loading || working} className="text-[#9aa69e] hover:text-white p-1" aria-label="Refresh passkeys">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
        {loading ? <p className="text-xs text-[#78837c]">Loading passkeys…</p> : passkeys.length === 0 ? (
          <p className="text-xs text-[#78837c]">No passkeys registered yet. Add one on this device to enable biometric sign-in.</p>
        ) : passkeys.map(passkey => (
          <div key={passkey.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-black/20 border border-white/5 px-3 py-3">
            <Fingerprint className={`w-4 h-4 ${accent}`} />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-white truncate">{passkey.friendly_name || 'Passkey'}</p>
              <p className="text-[10px] text-[#78837c]">Added {passkey.created_at ? new Date(passkey.created_at).toLocaleDateString() : 'date unavailable'}</p>
            </div>
            <button type="button" onClick={() => void rename(passkey)} disabled={working} className="text-[10px] text-[#9aa69e] hover:text-white px-2 py-1">Rename</button>
            <button type="button" onClick={() => void remove(passkey)} disabled={working} className="text-red-400 hover:text-red-300 p-1" aria-label={`Remove ${passkey.friendly_name || 'passkey'}`}>
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
      <p className="text-[10px] leading-relaxed text-[#78837c]">
        Keep at least one other sign-in method available before removing your last passkey. Passkeys are protected by your device or password manager; Code Kootu never receives your biometric data.
      </p>
    </section>
  );
}
