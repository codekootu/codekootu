'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Loader2, Lock, LogOut, Snowflake, Trophy, Sparkles, Volume2, VolumeX, Music2, Music4 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { ENGINE_VERSION, MAX_TICKS, MAX_INPUTS, MAX_JUMPS, Sim, TICK_RATE, WORLD_H, WORLD_W, GROUND_Y, levelForScore, scoreThresholdForLevel, encodeDuckStart, encodeDuckEnd } from '@/lib/christmas/engine';
import { drawDistractions } from './distractions';
import { validateName, validatePhone } from '@/lib/christmas/validation';
import { drawBackdrop, drawSanta, drawTree, makeFlakes, themeAt, type Flake } from './sprites';

type Phase = 'gate' | 'profile' | 'ready' | 'starting' | 'countdown' | 'playing' | 'paused' | 'saving' | 'saved' | 'guest-finished' | 'error';

interface Profile {
  displayName: string;
  phone: string;
}
interface Row {
  place: number;
  name: string;
  score: number;
  isMe: boolean;
}
interface Standing {
  best: number;
  place: number;
  total: number;
}
interface SavedResult {
  score: number;
  treesCleared: number;
  best: number | null;
  place: number | null;
  totalPlayers: number | null;
}

const TICK_MS = 1000 / TICK_RATE;
const REDIRECT_SECONDS = 15;
const JUMP_BUFFER_TICKS = 1; // near-instant touch response

/* ------------------------------------------------------------------ UI bits */

const btnPrimary =
  'inline-flex items-center justify-center gap-2 bg-[#DC2626] hover:bg-[#EF4444] disabled:opacity-50 disabled:hover:bg-[#DC2626] text-white text-xs font-bold tracking-[0.18em] uppercase px-6 py-3.5 border border-[#EF4444]/60 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';
const btnGhost =
  'inline-flex items-center justify-center gap-2 border border-white/25 hover:border-white text-white/80 hover:text-white text-xs font-bold tracking-[0.18em] uppercase px-5 py-3 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';
const inputCls =
  'w-full bg-black border border-white/25 focus:border-[#EF4444] outline-none px-3.5 py-3 text-sm text-white placeholder-white/30 font-mono transition-colors read-only:text-white/50 read-only:bg-white/[0.04] read-only:cursor-not-allowed';

function Frame({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative border border-white/15 bg-black ${className}`}>
      <span aria-hidden className="absolute -top-1 -left-1 h-2 w-2 bg-[#EF4444]" />
      <span aria-hidden className="absolute -bottom-1 -right-1 h-2 w-2 bg-white/70" />
      {children}
    </div>
  );
}

function LbRow({ r }: { r: Row }) {
  return (
    <li
      className={`flex items-center gap-3 px-3 py-2 text-xs font-mono ${
        r.isMe ? 'bg-[#DC2626]/20 border border-[#EF4444]/50' : 'bg-white/[0.03] border border-transparent'
      }`}
    >
      <span className={`w-8 text-right ${r.place <= 3 ? 'text-[#EF4444] font-bold' : 'text-white/50'}`}>{r.place}</span>
      <span className="flex-1 truncate text-white">{r.name}{r.isMe ? ' (you)' : ''}</span>
      <span className="text-[10px] text-white/40">L{levelForScore(r.score)}</span>
      <span className="tabular-nums text-white font-bold">{r.score}</span>
    </li>
  );
}

function Leaderboard({ rows, me, loading, total }: { rows: Row[]; me: Standing | null; loading: boolean; total: number }) {
  const [open, setOpen] = useState(false);
  const [allRows, setAllRows] = useState<Row[] | null>(null);
  const [allLoading, setAllLoading] = useState(false);
  const top = rows.slice(0, 5);
  const meInTop = top.some((r) => r.isMe);
  const count = Math.max(total, me?.total ?? 0, rows.length);

  // refresh the full list whenever the top list refreshes (e.g. after a run) while it's open
  useEffect(() => {
    if (open) void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);

  async function loadAll() {
    setAllLoading(true);
    try {
      const res = await fetch('/api/christmas/leaderboard?all=1', { cache: 'no-store' });
      if (res.ok) setAllRows(((await res.json()).top ?? []) as Row[]);
    } catch {
      /* non-critical */
    } finally {
      setAllLoading(false);
    }
  }

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) void loadAll();
  }

  const rest = (allRows ?? []).filter((r) => r.place > 5);

  return (
    <Frame className="p-5">
      <div className="flex items-center gap-2 mb-4">
        <Trophy className="h-4 w-4 text-[#EF4444]" />
        <h2 className="text-xs font-bold tracking-[0.25em] uppercase">Top 5</h2>
        <span className="ml-auto text-[10px] font-mono text-white/40 uppercase tracking-widest">best run per player</span>
      </div>
      {loading && rows.length === 0 ? (
        <div className="py-8 flex justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-white/50" />
        </div>
      ) : rows.length === 0 ? (
        <p className="py-6 text-xs text-white/50 font-mono">No scores yet — be the first on the board.</p>
      ) : (
        <ol className="space-y-px">
          {top.map((r) => <LbRow key={r.place} r={r} />)}
        </ol>
      )}

      {open && (
        <div className="mt-3 border-t border-white/10 pt-3">
          <div className="text-[10px] font-bold tracking-[0.25em] uppercase text-white/50 mb-2">All players</div>
          {allLoading && !allRows ? (
            <div className="py-4 flex justify-center"><Loader2 className="h-4 w-4 animate-spin text-white/50" /></div>
          ) : rest.length === 0 ? (
            <p className="text-[11px] font-mono text-white/40">Everyone on the board is already in the top 5.</p>
          ) : (
            <ol className="space-y-px max-h-80 overflow-y-auto pr-1">
              {rest.map((r) => <LbRow key={r.place} r={r} />)}
            </ol>
          )}
        </div>
      )}

      {count > 0 && (
        <button
          onClick={toggle}
          aria-expanded={open}
          className="mt-3 w-full text-[11px] font-mono uppercase tracking-widest text-white/70 hover:text-white border border-white/15 hover:border-white/40 py-2 transition-colors"
        >
          {open ? 'Show top 5 only' : `View all${count ? ` (${count} players)` : ''}`}
        </button>
      )}

      {me && !meInTop && (
        <p className="mt-4 text-[11px] font-mono text-white/60 border-t border-white/10 pt-3">
          Your best: <span className="text-white font-bold">{me.best}</span> · rank{' '}
          <span className="text-[#EF4444] font-bold">#{me.place}</span> of {me.total}
        </p>
      )}
    </Frame>
  );
}

/* ----------------------------------------------------------------- Sign-in */

function AuthGate() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState<null | 'google' | 'send' | 'verify'>(null);
  const [err, setErr] = useState<string | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const next = '/christmas-game';

  async function google() {
    setBusy('google');
    setErr(null);
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${origin}/auth/callback?next=${next}`, skipBrowserRedirect: true },
    });
    if (error || !data?.url) {
      setErr(error?.message ?? 'Could not start Google sign-in.');
      setBusy(null);
      return;
    }
    if (window.self !== window.top) {
      window.open(data.url, '_blank');
      setBusy(null);
    } else {
      window.location.href = data.url;
    }
  }

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy('send');
    setErr(null);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: `${origin}/auth/callback?next=${next}` },
    });
    setBusy(null);
    if (error) setErr(error.message);
    else setStep('code');
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy('verify');
    setErr(null);
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: code.trim(),
      type: 'email',
    });
    if (error) {
      setErr(error.message);
      setBusy(null);
      return;
    }
    router.refresh();
  }

  return (
    <Frame className="p-7 sm:p-9 max-w-md w-full mx-auto">
      <div className="flex items-center gap-2 text-[#EF4444] text-[10px] font-bold tracking-[0.3em] uppercase mb-3">
        <Lock className="h-3.5 w-3.5" /> Save your score
      </div>
      <h2 className="text-2xl font-bold tracking-tight mb-2">Sign in to save scores</h2>
      <p className="text-xs text-white/60 leading-relaxed mb-6">
        You can play anonymously. Sign in with Google or email to create your player profile and save future verified scores to the leaderboard.
      </p>

      {err && <div role="alert" className="mb-4 border border-[#EF4444]/50 bg-[#DC2626]/10 text-[#fca5a5] text-xs font-mono p-3">{err}</div>}

      <button onClick={google} disabled={busy !== null} className="w-full bg-white hover:bg-neutral-200 disabled:opacity-50 text-black text-xs font-bold tracking-wider uppercase py-3.5 flex items-center justify-center gap-3 transition-colors">
        {busy === 'google' ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden>
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
          </svg>
        )}
        Continue with Google
      </button>

      <div className="flex items-center gap-3 my-5 text-[10px] font-mono uppercase tracking-widest text-white/40">
        <span className="h-px flex-1 bg-white/15" /> or email code <span className="h-px flex-1 bg-white/15" />
      </div>

      {step === 'email' ? (
        <form onSubmit={sendCode} className="space-y-3">
          <label className="block text-[10px] font-mono uppercase tracking-widest text-white/50" htmlFor="gate-email">Email address</label>
          <input id="gate-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@gmail.com" className={inputCls} />
          <button type="submit" disabled={busy !== null} className={`${btnPrimary} w-full`}>
            {busy === 'send' ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Send code <ArrowRight className="h-4 w-4" /></>}
          </button>
        </form>
      ) : (
        <form onSubmit={verify} className="space-y-3">
          <p className="text-xs text-white/60 font-mono">
            Check <span className="text-white">{email}</span> for your code (or tap the link in the email).
          </p>
          <label className="block text-[10px] font-mono uppercase tracking-widest text-white/50" htmlFor="gate-code">One-time code</label>
          <input id="gate-code" inputMode="numeric" autoComplete="one-time-code" required maxLength={10} value={code} onChange={(e) => setCode(e.target.value.replace(/\s/g, ''))} placeholder="123456" className={`${inputCls} tracking-[0.4em] text-center`} />
          <button type="submit" disabled={busy !== null || code.length < 6} className={`${btnPrimary} w-full`}>
            {busy === 'verify' ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Verify & play'}
          </button>
          <button type="button" onClick={() => { setStep('email'); setCode(''); setErr(null); }} className="w-full text-[11px] font-mono text-white/50 hover:text-white underline">
            Use a different email
          </button>
        </form>
      )}
    </Frame>
  );
}

/* --------------------------------------------------------- Player details */

function ProfileForm({
  email,
  initial,
  onSaved,
  onCancel,
}: {
  email: string;
  initial: Profile | null;
  onSaved: (p: Profile) => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(initial?.displayName ?? '');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [errs, setErrs] = useState<{ name?: string; phone?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const n = validateName(name);
    const p = validatePhone(phone);
    const next: typeof errs = {};
    if (!n.ok) next.name = n.error;
    if (!p.ok) next.phone = p.error;
    setErrs(next);
    if (!n.ok || !p.ok) return;

    setBusy(true);
    try {
      // NOTE: email is intentionally NOT sent — the server uses the verified session email.
      const res = await fetch('/api/christmas/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: n.value, phone: p.value }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.field === 'displayName') setErrs({ name: data.message });
        else if (data.field === 'phone') setErrs({ phone: data.message });
        else setErrs({ form: 'Could not save your details. Please try again.' });
        return;
      }
      onSaved({ displayName: data.displayName, phone: data.phone });
    } catch {
      setErrs({ form: 'Network error. Please try again.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Frame className="p-7 sm:p-9 max-w-md w-full mx-auto">
      <div className="text-[#EF4444] text-[10px] font-bold tracking-[0.3em] uppercase mb-3">Player card</div>
      <h2 className="text-2xl font-bold tracking-tight mb-2">Who&apos;s jumping?</h2>
      <p className="text-xs text-white/60 leading-relaxed mb-6">Your name appears on the leaderboard. Your email and phone stay private.</p>

      {errs.form && <div role="alert" className="mb-4 border border-[#EF4444]/50 bg-[#DC2626]/10 text-[#fca5a5] text-xs font-mono p-3">{errs.form}</div>}

      <form onSubmit={submit} className="space-y-5" noValidate>
        <div>
          <label htmlFor="pf-email" className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-white/50 mb-1.5">
            Email <Lock className="h-3 w-3" /> <span className="normal-case tracking-normal text-white/30">verified · locked</span>
          </label>
          <input id="pf-email" type="email" value={email} readOnly disabled aria-readonly="true" className={inputCls} />
        </div>
        <div>
          <label htmlFor="pf-name" className="block text-[10px] font-mono uppercase tracking-widest text-white/50 mb-1.5">Name</label>
          <input id="pf-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="name" placeholder="Your name" className={inputCls} aria-invalid={!!errs.name} />
          {errs.name && <p className="mt-1.5 text-[11px] text-[#fca5a5] font-mono">{errs.name}</p>}
        </div>
        <div>
          <label htmlFor="pf-phone" className="block text-[10px] font-mono uppercase tracking-widest text-white/50 mb-1.5">Phone number</label>
          <input id="pf-phone" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={24} autoComplete="tel" placeholder="+91 98765 43210" className={inputCls} aria-invalid={!!errs.phone} />
          {errs.phone && <p className="mt-1.5 text-[11px] text-[#fca5a5] font-mono">{errs.phone}</p>}
        </div>
        <div className="flex gap-3">
          <button type="submit" disabled={busy} className={`${btnPrimary} flex-1`}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Save & continue <ArrowRight className="h-4 w-4" /></>}
          </button>
          {onCancel && <button type="button" onClick={onCancel} className={btnGhost}>Cancel</button>}
        </div>
      </form>
    </Frame>
  );
}

/* ------------------------------------------------------------------- Game */

export default function ChristmasGame({
  sessionEmail,
  initialProfile,
}: {
  sessionEmail: string | null;
  initialProfile: Profile | null;
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [profile, setProfile] = useState<Profile | null>(initialProfile);
  const [phase, setPhase] = useState<Phase>(() => (!sessionEmail ? 'ready' : initialProfile ? 'ready' : 'profile'));
  const [introVisible, setIntroVisible] = useState(true);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setIntroVisible(false), reduced ? 450 : 2850);
    return () => window.clearTimeout(timer);
  }, []);
  const [editing, setEditing] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [liveScore, setLiveScore] = useState(0);
  const [result, setResult] = useState<SavedResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [lbTotal, setLbTotal] = useState(0);
  const [standing, setStanding] = useState<Standing | null>(null);
  const [lbLoading, setLbLoading] = useState(false);
  const [redirectIn, setRedirectIn] = useState<number | null>(null);
  const [socialConfirmed, setSocialConfirmed] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fullscreenStageRef = useRef<HTMLDivElement | null>(null);
  const [fullscreenFallback, setFullscreenFallback] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const phaseRef = useRef<Phase>(phase);
  const simRef = useRef<Sim | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const startLockRef = useRef(false);
  // Encoded event log: non-negative values are jump ticks; negative values
  // encode duck-start / duck-end ticks for deterministic server replay.
  const jumpsRef = useRef<number[]>([]);
  const jumpBufRef = useRef(0);
  const duckRef = useRef(false);
  const duckLoggedRef = useRef(false);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const flakesRef = useRef<Flake[]>([]);
  const countRef = useRef(3);
  const stageRef = useRef(0);
  const toastRef = useRef<{ text: string; from: number }>({ text: '', from: -1e9 });
  const pendingSubmitRef = useRef<{ sessionId: string; endTick: number; jumps: number[] } | null>(null);
  const musicContextRef = useRef<AudioContext | null>(null);
  const musicTimerRef = useRef<number | null>(null);
  const musicStepRef = useRef(0);
  const distractionSlotRef = useRef(-1);
  const soundOnRef = useRef(true);

  useEffect(() => {
    soundOnRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    const syncFullscreen = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  // react to sign-in / sign-out coming from the server component
  useEffect(() => {
    if (!sessionEmail) {
      setPhase('ready');
      setProfile(null);
    } else if (phaseRef.current === 'gate') {
      setPhase(profile ? 'ready' : 'profile');
    }
  }, [sessionEmail]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadBoard = useCallback(async () => {
    setLbLoading(true);
    try {
      const res = await fetch('/api/christmas/leaderboard', { cache: 'no-store' });
      if (res.ok) {
        const d = await res.json();
        setRows(d.top ?? []);
        setLbTotal(d.total ?? 0);
        setStanding(d.me ?? null);
      }
    } catch {
      /* leaderboard is non-critical */
    } finally {
      setLbLoading(false);
    }
  }, []);

  useEffect(() => {
    if (sessionEmail && profile) void loadBoard();
  }, [sessionEmail, profile, loadBoard]);

  const canvasVisible = !!((!sessionEmail || profile) && phase !== 'gate' && phase !== 'profile' && !editing);
  const currentLevel = levelForScore(liveScore);
  const levelStart = scoreThresholdForLevel(currentLevel);
  const nextLevel = scoreThresholdForLevel(currentLevel + 1);
  const levelProgress = Math.max(0, Math.min(100, ((liveScore - levelStart) / Math.max(1, nextLevel - levelStart)) * 100));

  /* ---- canvas setup + render loop ---- */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = WORLD_W * dpr;
    canvas.height = WORLD_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    if (flakesRef.current.length === 0) flakesRef.current = makeFlakes(90);

    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let wasPlaying = false;
    let lastRender = 0;

    const finish = (sim: Sim) => {
      const sessionId = sessionIdRef.current;
      if (!sessionId) {
        setLiveScore(sim.score);
        phaseRef.current = 'guest-finished';
        setPhase('guest-finished');
        return;
      }
      // Close a duck that was already recorded. The terminal release is
      // replayed after the final simulation tick and uses the reserved slot.
      if (duckLoggedRef.current) {
        if (jumpsRef.current.length >= MAX_INPUTS) {
          // Defensive fail-closed path: never submit a truncated input log.
          setErrorMsg('Input limit reached before the run could be safely recorded. Please start a new run.');
          phaseRef.current = 'error';
          setPhase('error');
          return;
        }
        jumpsRef.current.push(encodeDuckEnd(sim.tick));
        duckLoggedRef.current = false;
      }
      duckRef.current = false;
      pendingSubmitRef.current = { sessionId, endTick: sim.tick, jumps: jumpsRef.current.slice() };
      setLiveScore(sim.score);
      void submit();
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const ph = phaseRef.current;
      // Keep the decorative idle canvas light; gameplay simulation/rendering remains full-rate.
      if (ph !== 'playing' && now - lastRender < 1000 / 24) return;
      lastRender = now;
      const dt = Math.min(now - last, 100);
      last = now;
      const sim = simRef.current;

      if (ph === 'playing' && sim && !sim.dead) {
        if (!wasPlaying) {
          acc = 0;
          wasPlaying = true;
        }
        acc += dt;
        while (acc >= TICK_MS && !sim.dead && sim.tick < MAX_TICKS) {
          acc -= TICK_MS;
          // Log control-state changes on simulation ticks, not DOM event timing.
          // This prevents two input events from receiving the same tick on quick taps.
          const duckChanged = duckRef.current !== duckLoggedRef.current;
          if (duckChanged) {
            // beginDuck reserves one further slot for its mandatory release.
            // If a release cannot be represented, fail closed rather than
            // silently changing the replay state.
            if (jumpsRef.current.length < MAX_INPUTS) {
              jumpsRef.current.push(
                duckRef.current ? encodeDuckStart(sim.tick) : encodeDuckEnd(sim.tick)
              );
              duckLoggedRef.current = duckRef.current;
            }
            // Require a fresh jump press after releasing duck; never replay two
            // different actions on the same simulation tick.
            if (!duckRef.current) jumpBufRef.current = 0;
          }
          let press = false;
          if (jumpBufRef.current > 0) {
            if (sim.grounded && !duckRef.current) {
              if (jumpsRef.current.length < MAX_INPUTS && sim.jumpsApplied < MAX_JUMPS) {
                press = true;
                jumpsRef.current.push(sim.tick);
              }
              jumpBufRef.current = 0;
            } else jumpBufRef.current--;
          }
          sim.step(press, duckRef.current);
          if (sim.tick % 12 === 0) setLiveScore(sim.score); // 5 Hz UI update without per-frame React renders
        }
        if (sim.dead || sim.tick >= MAX_TICKS) {
          wasPlaying = false;
          phaseRef.current = 'saving';
          setPhase('saving');
          finish(sim);
        }
      }

      // draw — the palette follows the score (see themeAt in sprites.ts)
      const animateSnow = true;
      const dist = sim ? sim.dist : 0;
      const sc = sim ? sim.score : 0;
      const th = themeAt(sc);
      const tk = sim ? sim.tick : Math.floor(now / 16);
      if (sim && sim.tick < 2) stageRef.current = 0;
      const lvl = sim ? sim.level : 1;
      if (lvl > Math.max(1, stageRef.current)) {
        stageRef.current = lvl;
        toastRef.current = { text: `LEVEL ${lvl} · ${th.name}`, from: now };
      }

      drawBackdrop(ctx, dist, flakesRef.current, animateSnow, th, tk, sim ? sim.speed : 0);
      if (sim) {
        for (let i = Math.max(0, sim.nextIdx - 6); i < sim.trees.length; i++) {
          const t = sim.trees[i];
          const sx = t.x - sim.dist;
          if (sx > WORLD_W + 40) break;
          if (sx + t.w < -40) continue;
          drawTree(ctx, sx, t, th, tk);
        }
        drawSanta(ctx, sim.hgt, sim.grounded, sim.tick, th, sim.ducking);
        if (sim.dead) {
          ctx.fillStyle = 'rgba(220,38,38,0.25)';
          ctx.fillRect(0, 0, WORLD_W, WORLD_H);
        }
      } else {
        drawSanta(ctx, 0, true, tk, th, false);
      }

      if (sim && !sim.dead && phaseRef.current === 'playing') {
        drawDistractions(ctx, sim, distractionSlotRef, soundOnRef.current ? musicContextRef.current : null);
      }

      // HUD
      const glow = `rgb(${th.accent[0] | 0},${th.accent[1] | 0},${th.accent[2] | 0})`;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.save();
      ctx.shadowColor = glow;
      ctx.shadowBlur = 14;
      ctx.font = 'bold 20px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(`SCORE ${String(sc).padStart(4, '0')}`, 20, 16);
      ctx.restore();
      ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillText(`OBSTACLES ${sim ? sim.cleared : 0}`, 20, 44);
      ctx.fillStyle = glow;
      ctx.fillText(`LEVEL ${sim ? sim.level : th.index + 1} · ${th.name}`, 20, 60);
      ctx.textAlign = 'right';
      ctx.fillStyle = glow;
      ctx.fillText('CODE KOOTU · CHRISTMAS EDITION', WORLD_W - 20, GROUND_Y + 14);

      // level-up toast
      const age = now - toastRef.current.from;
      if (age >= 0 && age < 2200) {
        const a = age < 300 ? age / 300 : age > 1700 ? 1 - (age - 1700) / 500 : 1;
        ctx.save();
        ctx.globalAlpha = Math.max(0, a);
        ctx.textAlign = 'center';
        ctx.font = 'bold 28px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.shadowColor = glow;
        ctx.shadowBlur = 24;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(toastRef.current.text, WORLD_W / 2, 110 - Math.min(10, age / 40));
        ctx.restore();
      }
      ctx.textAlign = 'center';
      if (phaseRef.current === 'countdown') {
        ctx.font = 'bold 96px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(String(countRef.current), WORLD_W / 2, 90);
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvasVisible]);

  /* ---- input ---- */
  function beginDuck() {
    const sim = simRef.current;
    // Reserve two entries: one for duck-start and one for duck-end.
    if (phaseRef.current !== 'playing' || !sim || duckRef.current ||
        jumpsRef.current.length > MAX_INPUTS - 2) return;
    duckRef.current = true;
    playDuckSound();
  }

  function endDuck() {
    if (!duckRef.current) return;
    duckRef.current = false;
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current === 'saved' && e.code === 'Space') {
        e.preventDefault();
        void startRun();
        return;
      }
      if (phaseRef.current !== 'playing') return;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' ||
          e.code === 'ArrowDown' || e.code === 'KeyS') e.preventDefault();
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (!e.repeat) { jumpBufRef.current = JUMP_BUFFER_TICKS; playArcadeTone(620); }
      }
      if ((e.code === 'ArrowDown' || e.code === 'KeyS') && !e.repeat) beginDuck();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        endDuck();
      }
    };
    const onBlur = () => endDuck();
    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp, { passive: false });
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phaseRef.current !== 'playing') return;
    e.preventDefault();
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    if (phaseRef.current !== 'playing' || !start) return;
    e.preventDefault();
    const dx = Math.abs(e.clientX - start.x);
    const dy = Math.abs(e.clientY - start.y);
    if (dx <= 12 && dy <= 12) jumpBufRef.current = JUMP_BUFFER_TICKS;
  };

  /* ---- run lifecycle ---- */
  async function startRun() {
    // Fullscreen must be requested synchronously from the Start button gesture.
    const stage = fullscreenStageRef.current;
    if (stage && !document.fullscreenElement && stage.requestFullscreen) {
      void stage.requestFullscreen({ navigationUI: 'hide' }).then(
        () => setFullscreenFallback(false),
        () => setFullscreenFallback(true)
      );
    } else if (stage && !document.fullscreenElement) {
      setFullscreenFallback(true);
    }
    if (startLockRef.current) return;
    if (musicEnabled) startBgm();
    startLockRef.current = true;
    setErrorMsg(null);
    setResult(null);
    setRedirectIn(null);
    phaseRef.current = 'starting';
    setPhase('starting');
    try {
      let data: any = {};
      if (sessionEmail) {
        const res = await fetch('/api/christmas/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
        data = await res.json().catch(() => ({}));
        startLockRef.current = false;
        if (!res.ok) {
        setErrorMsg(
          data.error === 'rate_limited' || res.status === 429
            ? 'Easy there, Santa! Too many runs in a short time — wait a minute and try again.'
            : data.error === 'profile_required' || res.status === 409
              ? 'Your player details are missing. Save your name and phone number, then try again.'
              : data.error === 'unauthorized' || res.status === 401
                ? 'Your session expired or is not authorised. Sign in again and retry.'
                : data.error === 'start_failed'
                  ? 'The game server could not create a run. Please try again in a moment.'
                  : 'Could not start a run. Please try again.'
        );
          setPhase('error');
          return;
        }
        // Signed-in runs are verified by the server against its production engine.
        if (data.engineVersion !== ENGINE_VERSION) {
          setErrorMsg('The game was just updated. Please refresh the page and play again.');
          phaseRef.current = 'error';
          setPhase('error');
          return;
        }
        sessionIdRef.current = data.sessionId;
        simRef.current = new Sim(data.seed);
      } else {
        // Guest runs are local-only; no anonymous score is submitted or trusted.
        sessionIdRef.current = null;
        const seedBytes = new Uint32Array(1);
        crypto.getRandomValues(seedBytes);
        simRef.current = new Sim(seedBytes[0]);
      }
      startLockRef.current = false;
      jumpsRef.current = [];
      jumpBufRef.current = 0;
      duckRef.current = false;
      duckLoggedRef.current = false;
      pointerStartRef.current = null;
      countRef.current = 3;
      setCountdown(3);
      setLiveScore(0);
      phaseRef.current = 'countdown';
      setPhase('countdown');
      const iv = window.setInterval(() => {
        countRef.current -= 1;
        setCountdown(countRef.current);
        if (countRef.current <= 0) {
          window.clearInterval(iv);
          phaseRef.current = 'playing';
          setPhase('playing');
        }
      }, 800);
    } catch {
      startLockRef.current = false;
      setErrorMsg('Network error. Please try again.');
      phaseRef.current = 'error';
      setPhase('error');
    }
  }

  async function submit() {
    const payload = pendingSubmitRef.current;
    if (!payload) return;
    setPhase('saving');
    try {
      const res = await fetch('/api/christmas/finish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload), // input log only — the score is recomputed on the server
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        pendingSubmitRef.current = null;
        setResult(data as SavedResult);
        await loadBoard(); // finish loading the board BEFORE showing "saved" / starting the redirect timer
        setPhase('saved');
        setRedirectIn(REDIRECT_SECONDS);
        return;
      }
      pendingSubmitRef.current = null;
      setErrorMsg(
        data.reason === 'engine_version_mismatch'
          ? 'The game was updated while you were playing, so this run could not be saved. Refresh the page (Ctrl+Shift+R) and play again.'
          : data.error === 'run_rejected'
          ? 'This run could not be verified, so it was not saved. Play again to post a score.'
          : data.error === 'session_not_active'
            ? 'This run was already submitted or has expired.'
            : 'Could not save your score. Please try again.'
      );
      setPhase('error');
    } catch {
      // network failure: keep the payload so "Retry save" can resend it
      setErrorMsg('Network error while saving. Your run is kept — tap Retry save.');
      setPhase('error');
    }
  }

  // redirect to / after the save has been shown
  useEffect(() => {
    if (phase !== 'saved' || redirectIn === null) return;
    if (redirectIn <= 0) {
      router.push('/');
      return;
    }
    const t = window.setTimeout(() => setRedirectIn((s) => (s === null ? s : s - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [phase, redirectIn, router]);

  async function signOut() {
    await supabase.auth.signOut();
    router.refresh();
  }

  const showCanvas = (!sessionEmail || profile) && phase !== 'gate' && phase !== 'profile';
  const interactive = phase === 'playing';
  function getMusicContext() {
    if (typeof window === 'undefined') return null;
    try {
      const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return null;
      if (!musicContextRef.current) musicContextRef.current = new AudioContextClass();
      return musicContextRef.current;
    } catch { return null; }
  }

  // Original royalty-free chiptune: bright winter bells over a bouncy pulse.
  function startBgm() {
    if (musicTimerRef.current !== null) return;
    const audio = getMusicContext();
    if (!audio) return;
    void audio.resume().catch(() => undefined);
    const melody = [659, 784, 988, 784, 698, 880, 1047, 880, 659, 784, 988, 1319, 1175, 988, 880, 784];
    const bass = [165, 196, 220, 196];
    const playNote = (frequency: number, duration: number, volume: number, type: OscillatorType) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, audio.currentTime);
      gain.gain.setValueAtTime(0.0001, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(volume, audio.currentTime + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + duration);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start();
      osc.stop(audio.currentTime + duration + 0.025);
    };
    musicStepRef.current = 0;
    const tick = () => {
      const step = musicStepRef.current++ % melody.length;
      playNote(melody[step], 0.17, 0.018, 'triangle');
      if (step % 4 === 0) playNote(bass[Math.floor(step / 4) % bass.length], 0.2, 0.012, 'sine');
      if (step % 2 === 0) playNote(melody[step] * 2, 0.09, 0.006, 'sine');
    };
    tick();
    musicTimerRef.current = window.setInterval(tick, 215);
  }

  function stopBgm() {
    if (musicTimerRef.current !== null) window.clearInterval(musicTimerRef.current);
    musicTimerRef.current = null;
  }

  function toggleMusic() {
    const next = !musicEnabled;
    setMusicEnabled(next);
    if (next) window.setTimeout(() => startBgm(), 0);
    else stopBgm();
  }

  function playDuckSound() {
    if (!soundEnabled || typeof window === 'undefined') return;
    const audio = getMusicContext();
    if (!audio) return;
    void audio.resume().catch(() => undefined);
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, audio.currentTime);
    osc.frequency.exponentialRampToValueAtTime(235, audio.currentTime + 0.13);
    gain.gain.setValueAtTime(0.0001, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.055, audio.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.15);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + 0.17);
  }

  useEffect(() => () => {
    stopBgm();
    if (musicContextRef.current) void musicContextRef.current.close();
  }, []);

  function playArcadeTone(frequency = 660) {
    if (!soundEnabled || typeof window === 'undefined') return;
    try {
      const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;
      const audio = new AudioContextClass();
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = 'square';
      oscillator.frequency.setValueAtTime(frequency, audio.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(frequency * 1.45, audio.currentTime + 0.07);
      gain.gain.setValueAtTime(0.045, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.09);
      oscillator.connect(gain);
      gain.connect(audio.destination);
      oscillator.start();
      oscillator.stop(audio.currentTime + 0.1);
      oscillator.onended = () => { void audio.close(); };
    } catch { /* audio is an optional enhancement */ }
  }
  const togglePause = () => {
    if (phaseRef.current === 'playing') {
      endDuck();
      phaseRef.current = 'paused';
      setPhase('paused');
    } else if (phaseRef.current === 'paused') {
      phaseRef.current = 'playing';
      setPhase('playing');
    }
  };

  return (
    <div className="relative min-h-[100dvh] bg-black text-white font-sans selection:bg-[#DC2626]/40">
      {introVisible && (
        <div className="ck-arcade-intro fixed inset-0 z-[200] flex items-center justify-center overflow-hidden bg-[#050507]" role="status" aria-label="Loading Christmas Arcade">
          <div className="ck-intro-stars absolute inset-0" aria-hidden />
          <div className="ck-intro-orbit absolute h-[min(78vw,420px)] w-[min(78vw,420px)] rounded-full border border-white/10" aria-hidden />
          <div className="ck-intro-orbit ck-intro-orbit-two absolute h-[min(58vw,310px)] w-[min(58vw,310px)] rounded-full border border-[#ff5362]/25" aria-hidden />
          <div className="relative z-10 flex flex-col items-center px-6 text-center">
            <div className="ck-intro-logo-wrap relative flex h-32 w-64 items-center justify-center sm:h-40 sm:w-80">
              <span className="ck-intro-core absolute h-24 w-24 rounded-full bg-[#c91e3a]/20 blur-2xl" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/codekootu-logo.png" alt="Code Kootu" className="ck-intro-logo relative max-h-24 w-auto object-contain sm:max-h-32" />
            </div>
            <p className="ck-intro-kicker mt-7 font-mono text-[9px] tracking-[.42em] text-[#ff7180]">CODE KOOTU PRESENTS</p>
            <h1 className="ck-intro-title mt-3 text-2xl font-black tracking-[.14em] text-white sm:text-4xl">CHRISTMAS ARCADE</h1>
            <p className="mt-3 font-mono text-[9px] tracking-[.28em] text-white/40">THE WINTER RUN · 2026</p>
            <div className="ck-intro-progress mt-9 h-px w-52 overflow-hidden bg-white/15"><span className="block h-full w-1/3 bg-gradient-to-r from-[#8e1428] via-[#ff5362] to-white" /></div>
          </div>
          <style jsx>{`
            .ck-arcade-intro { animation: ck-intro-exit .65s ease 2.2s forwards; }
            .ck-intro-stars { opacity:.4; background-image:radial-gradient(1px 1px at 18% 24%,#fff 50%,transparent),radial-gradient(1px 1px at 76% 18%,#fff 50%,transparent),radial-gradient(1px 1px at 63% 78%,#fff 50%,transparent),radial-gradient(1px 1px at 31% 68%,#fff 50%,transparent); background-size:230px 210px; animation:ck-star-drift 14s linear infinite; }
            .ck-intro-orbit { box-shadow:0 0 70px rgba(201,30,58,.08),inset 0 0 50px rgba(201,30,58,.04); animation:ck-orbit-in 1.3s cubic-bezier(.16,1,.3,1) both,ck-orbit-pulse 4s ease-in-out 1.3s infinite; }
            .ck-intro-orbit-two { animation-delay:.18s,1.48s; }
            .ck-intro-logo { opacity:0; filter:blur(12px) brightness(2); transform:scale(.72); animation:ck-logo-in 1.15s cubic-bezier(.16,1,.3,1) .48s forwards; }
            .ck-intro-core { animation:ck-core-in 1.2s ease-out .2s both; }
            .ck-intro-kicker,.ck-intro-title { opacity:0; transform:translateY(14px); animation:ck-copy-in .7s ease-out 1s forwards; }
            .ck-intro-title { animation-delay:1.12s; }
            .ck-intro-progress span { animation:ck-progress 1.3s ease-in-out infinite; }
            @keyframes ck-intro-exit { to { opacity:0; visibility:hidden; pointer-events:none; } }
            @keyframes ck-orbit-in { from { opacity:0; transform:scale(.45) rotate(-35deg); } to { opacity:1; transform:scale(1) rotate(0); } }
            @keyframes ck-orbit-pulse { 50% { opacity:.45; transform:scale(1.035); } }
            @keyframes ck-logo-in { 65% { opacity:1; filter:blur(0) brightness(1.6); } to { opacity:1; filter:blur(0) brightness(1); transform:scale(1); } }
            @keyframes ck-core-in { from { opacity:0; transform:scale(.2); } to { opacity:1; transform:scale(1.6); } }
            @keyframes ck-copy-in { to { opacity:1; transform:translateY(0); } }
            @keyframes ck-progress { from { transform:translateX(-130%); } to { transform:translateX(390%); } }
            @keyframes ck-star-drift { to { background-position:120px 210px; } }
            @media(prefers-reduced-motion:reduce) { .ck-arcade-intro,.ck-arcade-intro * { animation-duration:.01ms!important; animation-delay:0ms!important; } }
          `}</style>
        </div>
      )}

      {/* grid backdrop */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 opacity-100"
        style={{
          backgroundImage:
            'radial-gradient(ellipse at 50% 18%, rgba(201,30,58,0.18), transparent 48%), linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      <header className="relative z-10 hidden sm:block border-b border-white/10 bg-black/80 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-3 flex items-center gap-4">
          <Link href="/" className="flex items-center gap-3 group" aria-label="Back to Code Kootu">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/codekootu-logo.png" alt="Code Kootu" className="h-9 w-auto" />
          </Link>
          <span className="hidden sm:inline text-[10px] font-bold tracking-[0.3em] uppercase text-[#EF4444]">Christmas Edition</span>
          <nav className="ml-auto flex items-center gap-2 sm:gap-3 text-[10px] font-bold tracking-[0.18em] uppercase">
            <Link href="/" className="inline-flex items-center gap-1.5 text-white/70 hover:text-white"><ArrowLeft className="h-3.5 w-3.5" /> Code Kootu</Link>
            <Link href="/christmas-game/leaderboard" className="inline-flex items-center gap-1.5 text-white/70 hover:text-white"><Trophy className="h-3.5 w-3.5" /> Leaderboard</Link>
            {sessionEmail && (
              <>
                <Link href="/portal/dashboard" className="hidden sm:inline text-white/70 hover:text-white">Dashboard</Link>
                <button onClick={signOut} className="inline-flex items-center gap-1.5 text-white/50 hover:text-[#EF4444]" title="Sign out"><LogOut className="h-3.5 w-3.5" /><span className="hidden sm:inline">Sign out</span></button>
              </>
            )}
          </nav>
        </div>
      </header>

      <div className="relative z-10 sm:hidden border-b border-[#27272a] bg-[#0A0A0C]/95 px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[9px] font-bold tracking-[0.13em] uppercase text-white/85">
            <Sparkles className="h-3.5 w-3.5 text-[#FF2A3C]" /><span>CODE KOOTU · CHRISTMAS ARCADE</span><Sparkles className="h-3.5 w-3.5 text-[#FF2A3C]" />
          </div>
          <div className="flex items-center gap-3"><span className="text-[8px] font-mono tracking-wider text-white/40">ENDLESS WINTER RUN</span><Link href="/christmas-game/leaderboard" className="text-[9px] font-mono font-bold tracking-wider text-[#FF5362]">RANKINGS ↗</Link></div>
        </div>
      </div>
      <main className="relative z-10 mx-auto max-w-6xl px-3 sm:px-6 py-4 sm:py-12">
        <div className="mb-5 sm:mb-8 text-center">
          <div className="inline-flex items-center gap-2 text-[10px] font-bold tracking-[0.35em] uppercase text-[#EF4444] mb-3">
            <Snowflake className="h-3.5 w-3.5" /> Code Kootu · Christmas Edition <Snowflake className="h-3.5 w-3.5" />
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight">Santa Tree <span className="text-[#EF4444]">Jump</span></h1>
          <p className="mt-3 text-xs sm:text-sm text-white/60 max-w-xl mx-auto">
            Jump over trees and duck under flying ornaments. Space / ↑ / W or tap to jump · ↓ / S to duck. Every run is replayed and verified on the server.
          </p>
          <p className="mt-2 inline-flex max-w-xl items-center justify-center rounded-lg border border-[#EF4444]/25 bg-[#DC2626]/10 px-3 py-2 text-[10px] sm:text-[11px] font-mono font-bold tracking-wide text-[#ffb4ae]">
            IMPORTANT: GLOWING FLYING ORNAMENTS ARE OBSTACLES, NOT PORTALS — DUCK UNDER THEM.
          </p>
        </div>

        {phase === 'gate' && <div className="mx-auto max-w-xl"><p className="mb-5 text-center text-sm text-white/65">Sign in to attach future scores to your player profile.</p><AuthGate /></div>}

        {sessionEmail && (phase === 'profile' || (editing && phase === 'ready')) && (
          <ProfileForm
            email={sessionEmail}
            initial={profile}
            onCancel={profile ? () => { setEditing(false); setPhase('ready'); } : undefined}
            onSaved={(p) => {
              setProfile(p);
              setEditing(false);
              setPhase('ready');
            }}
          />
        )}

        {showCanvas && !editing && (
          <div className="grid gap-4 sm:gap-6">
            <div ref={fullscreenStageRef} className={fullscreenFallback ? 'fixed inset-0 z-[100] overflow-y-auto bg-[#05070a] p-3 sm:p-6' : 'relative'}>
              {(fullscreenFallback || isFullscreen) && <button type="button" onClick={() => {
                setFullscreenFallback(false);
                if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
              }} className="mb-3 border border-white/25 px-4 py-2 text-xs text-white">Exit full screen</button>}
              <div className="sm:hidden mb-3 grid grid-cols-3 gap-2">
                <div className="rounded-xl border border-[#27272a] bg-[#111114] px-3 py-2.5"><div className="text-[9px] font-mono tracking-[0.18em] text-white/45">LEVEL</div><div className="mt-1 text-xl font-bold font-mono tabular-nums text-white">{String(currentLevel).padStart(2, '0')}</div></div>
                <div className="rounded-xl border border-[#27272a] bg-[#111114] px-3 py-2.5"><div className="text-[9px] font-mono tracking-[0.18em] text-white/45">SCORE</div><div className="mt-1 text-xl font-bold font-mono tabular-nums text-[#FF2A3C]">{liveScore}</div></div>
                <div className="rounded-xl border border-[#27272a] bg-[#111114] px-3 py-2.5"><div className="text-[9px] font-mono tracking-[0.18em] text-white/45">BEST</div><div className="mt-1 text-xl font-bold font-mono tabular-nums text-[#FF2A3C]">{standing?.best ?? 0}</div></div>
              </div>
              <div className="sm:hidden mb-3 rounded-xl border border-[#27272a] bg-[#111114] px-3 py-3">
                <div className="mb-2 flex items-center justify-between gap-2 text-[9px] font-mono uppercase tracking-wider"><span className="text-white/55">LEVEL {String(currentLevel).padStart(2, '0')} PROGRESS</span><span className="text-[#FF2A3C]">{Math.round(levelProgress)}% <span className="text-white/45">TO LEVEL {String(currentLevel + 1).padStart(2, '0')}</span></span></div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[#303036]"><div className="h-full rounded-full bg-gradient-to-r from-[#B91C32] to-[#FF2A3C] shadow-[0_0_12px_rgba(255,42,60,.65)] transition-[width] duration-150" style={{ width: `${levelProgress}%` }} /></div>
              </div>
              <div className="mb-2 flex justify-end gap-2">
                <button type="button" onClick={() => setSoundEnabled(v => !v)} aria-pressed={soundEnabled} className="inline-flex items-center gap-2 rounded-lg border border-[#27272a] bg-[#111114] px-3 py-2 text-[9px] font-mono font-bold tracking-[0.16em] text-white/80">{soundEnabled ? <Volume2 className="h-3.5 w-3.5 text-[#FF2A3C]" /> : <VolumeX className="h-3.5 w-3.5 text-white/45" />}SFX {soundEnabled ? 'ON' : 'OFF'}</button>
                <button type="button" onClick={toggleMusic} aria-pressed={musicEnabled} className="inline-flex items-center gap-2 rounded-lg border border-[#27272a] bg-[#111114] px-3 py-2 text-[9px] font-mono font-bold tracking-[0.16em] text-white/80">{musicEnabled ? <Music2 className="h-3.5 w-3.5 text-[#FF2A3C]" /> : <Music4 className="h-3.5 w-3.5 text-white/45" />}MUSIC {musicEnabled ? 'ON' : 'OFF'}</button>
              </div>
              <div className="hidden sm:block mb-3 border border-white/10 bg-white/[0.03] p-3">
                <div className="mb-2 flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-white/55">
                  <span>Level {currentLevel}</span><span>{Math.round(levelProgress)}% to level {currentLevel + 1}</span>
                </div>
                <div className="h-1.5 overflow-hidden bg-white/10">
                  <div className="h-full bg-gradient-to-r from-[#DC2626] to-[#EAB308] transition-[width] duration-150" style={{ width: `${levelProgress}%` }} />
                </div>
              </div>
              <Frame className="rounded-xl border-[#27272a] bg-[#111114] shadow-[0_0_36px_rgba(201,30,58,.10)]">
                <div
                  className="relative w-full aspect-[16/7] sm:aspect-[8/3] select-none overflow-hidden rounded-xl"
                  style={{ touchAction: 'none' }}
                  onPointerDown={onPointerDown}
                  onPointerUp={onPointerUp}
                  onPointerCancel={() => { pointerStartRef.current = null; endDuck(); }}
                >
                  <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-label="Santa Tree Jump game" role="img" />

                  {phase === 'countdown' && <div className="sr-only" aria-live="assertive">{countdown}</div>}

                  {!interactive && phase !== 'countdown' && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/55 p-4 text-center">
                      {phase === 'ready' && (
                        <div className="space-y-4">
                          <p className="text-xs font-mono text-white/70">Playing as <span className="text-white font-bold">{sessionEmail ? profile?.displayName : 'Guest'}</span></p>
                          <label className="mx-auto flex max-w-sm cursor-pointer items-start gap-3 border border-white/15 bg-white/[.04] p-3 text-left text-[10px] leading-5 text-white/70 transition hover:border-[#EF4444]/50">
                            <input type="checkbox" required checked={socialConfirmed} onChange={(e) => setSocialConfirmed(e.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-[#DC2626]" />
                            <span><strong className="block text-white">Before you play</strong>I have liked, shared and commented on the Christmas reel, and followed <strong className="text-white">@code_kootu</strong>. <Link href="/christmas-game/terms" className="text-[#EF4444] underline underline-offset-2">Read terms</Link>.</span>
                          </label>
                          <button onClick={() => void startRun()} disabled={!socialConfirmed} className={btnPrimary}>Start run <ArrowRight className="h-4 w-4" /></button>
                          {!socialConfirmed && <p className="text-[9px] font-mono text-white/35">Tick the confirmation to enable your run.</p>}
                          {sessionEmail && <div>
                            <button onClick={() => setEditing(true)} className="text-[11px] font-mono text-white/50 hover:text-white underline">Edit player details</button>
                          </div>}
                        </div>
                      )}
                      {phase === 'starting' && <div className="flex items-center gap-3 text-xs font-mono"><Loader2 className="h-4 w-4 animate-spin" /> Getting your run from the server…</div>}
                      {phase === 'saving' && (
                        <div className="space-y-2">
                          <Loader2 className="h-6 w-6 animate-spin mx-auto text-[#EF4444]" />
                          <p className="text-sm font-bold">Run over!</p>
                          <p className="text-xs font-mono text-white/60">Verifying and saving your score… {liveScore > 0 ? `(${liveScore})` : ''}</p>
                        </div>
                      )}
                      {phase === 'error' && (
                        <div className="space-y-4 max-w-sm">
                          <p role="alert" className="text-xs font-mono text-[#fca5a5]">{errorMsg}</p>
                          <div className="flex gap-3 justify-center">
                            {pendingSubmitRef.current ? (
                              <button onClick={() => void submit()} className={btnPrimary}>Retry save</button>
                            ) : (
                              <button onClick={() => setPhase('ready')} className={btnPrimary}>Back</button>
                            )}
                          </div>
                        </div>
                      )}
                      {phase === 'guest-finished' && (
                        <div className="space-y-4 max-w-md">
                          <p className="text-[10px] font-bold tracking-[0.3em] uppercase text-[#FF5362]">GUEST RUN COMPLETE</p>
                          <p className="text-5xl font-black tabular-nums">{liveScore}</p>
                          <p className="text-xs font-mono leading-6 text-white/65">You played anonymously. This run is not on the leaderboard. Sign in before your next run to save verified scores.</p>
                          <div className="flex flex-wrap justify-center gap-3">
                            <button onClick={() => { phaseRef.current = 'gate'; setPhase('gate'); }} className={btnPrimary}>Sign in to save scores</button>
                            <button onClick={() => { phaseRef.current = 'ready'; setPhase('ready'); }} className={btnGhost}>Play again as guest</button>
                          </div>
                        </div>
                      )}
                      {phase === 'saved' && result && (
                        <div className="space-y-3 w-full max-w-md">
                          <div className="text-[10px] font-bold tracking-[0.3em] uppercase text-[#EF4444]">Score saved ✓</div>
                          <div className="text-5xl font-bold tabular-nums">{result.score}</div>
                          <p className="text-xs font-mono text-white/70">
                            {result.treesCleared} trees cleared
                            {result.place ? <> · rank <span className="text-white font-bold">#{result.place}</span>{result.totalPlayers ? ` of ${result.totalPlayers}` : ''}</> : null}
                            {result.best !== null && result.best !== result.score ? <> · best {result.best}</> : null}
                          </p>
                          {redirectIn !== null ? (
                            <p className="text-[11px] font-mono text-white/60" aria-live="polite">Returning to Code Kootu in {redirectIn}s…</p>
                          ) : (
                            <p className="text-[11px] font-mono text-white/40">Auto-return cancelled.</p>
                          )}
                          <div className="flex flex-wrap gap-2 justify-center pt-1">
                            <button onClick={() => { setRedirectIn(null); void startRun(); }} className={btnPrimary}>Play again</button>
                            <button onClick={() => router.push('/')} className={btnGhost}>Back to Code Kootu</button>
                            {redirectIn !== null && <button onClick={() => setRedirectIn(null)} className={btnGhost}>Stay</button>}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </Frame>

              <div className="fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 mx-auto grid max-w-2xl grid-cols-[minmax(0,1fr)_64px_minmax(0,1fr)] gap-2 rounded-2xl border border-white/10 bg-[#08090c]/90 p-2 shadow-[0_12px_40px_rgba(0,0,0,.65)] backdrop-blur-xl [@media(max-width:1024px)_and_(pointer:coarse)]:grid hidden">
                <button
                  type="button"
                  disabled={!interactive}
                  onPointerDown={(e) => { e.preventDefault(); jumpBufRef.current = JUMP_BUFFER_TICKS; playArcadeTone(620); }}
                  className="min-h-[76px] rounded-xl select-none touch-none border border-[#FF2A3C] bg-[#B91C32] hover:bg-[#DC263F] active:bg-[#7F1D2D] disabled:opacity-50 text-white text-sm font-black tracking-[0.16em] uppercase shadow-[0_0_18px_rgba(220,38,38,0.35)]"
                  aria-label="Jump"
                >↑ JUMP</button>
                <button
                  type="button"
                  onClick={togglePause}
                  disabled={phase !== 'playing' && phase !== 'paused'}
                  className="min-h-[76px] rounded-xl select-none touch-none border border-[#34343a] bg-[#111114] text-white text-xl font-black disabled:opacity-30"
                  aria-label={phase === 'paused' ? 'Resume game' : 'Pause game'}
                >{phase === 'paused' ? '▶' : 'Ⅱ'}</button>
                <button
                  type="button"
                  disabled={!interactive}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* optional */ }
                    beginDuck();
                  }}
                  onPointerUp={endDuck}
                  onPointerCancel={endDuck}
                  onLostPointerCapture={endDuck}
                  className="min-h-[76px] rounded-xl select-none touch-none border border-[#34343a] bg-[#111114] hover:bg-[#1c1c22] active:bg-[#292930] disabled:opacity-50 text-white text-sm font-black tracking-[0.16em] uppercase"
                  aria-label="Duck"
                >↓ DUCK</button>
              </div>
              <p className="mt-2 mb-28 hidden [@media(max-width:1024px)_and_(pointer:coarse)]:block text-[10px] leading-relaxed font-mono text-white/55">
                Use JUMP and DUCK controls. Tapping the game also jumps.
              </p>
              <p className="mt-2 hidden [@media(hover:hover)_and_(pointer:fine)]:block text-[10px] leading-relaxed font-mono text-white/55">
                Keyboard: Space / ↑ / W to jump · ↓ / S to duck. Flying ornaments are obstacles — duck under them, don't jump into them.
              </p>
              <p className="mt-3 text-[11px] font-mono text-white/40 flex items-center gap-2">
                {sessionEmail ? <><Lock className="h-3 w-3" /> Signed in as {sessionEmail} · scores are verified on the server.</> : <>Playing as guest · sign in before a run to save scores.</>}
              </p>
            </div>


          </div>
        )}

        <div className="mt-6 text-center"><Link href="/christmas-game/terms" className="text-[9px] tracking-[.18em] text-white/25 transition hover:text-amber-100/65">TERMS & CONDITIONS</Link></div>

        {/* Code Kootu promo */}
        <section className="mt-12 relative border border-white/15 bg-black p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-5">
          <span aria-hidden className="absolute -top-1 -right-1 h-3 w-3 bg-[#EF4444]" />
          <div className="flex-1">
            <div className="text-[10px] font-bold tracking-[0.3em] uppercase text-[#EF4444] mb-1">Built by Code Kootu</div>
            <p className="text-sm text-white/80">A collective of engineers turning real community problems into prototypes. Got a problem worth solving? Bring it to the workbench.</p>
          </div>
          <div className="flex gap-3">
            <Link href="/" className={btnPrimary}>Explore Code Kootu</Link>
            <Link href="/portal/dashboard" className={btnGhost}>Submit an idea</Link>
          </div>
        </section>
      </main>
    </div>
  );
}
