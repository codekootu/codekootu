'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Instagram, LockKeyhole, Snowflake, Sparkles } from 'lucide-react';

const UNLOCK_AT = new Date('2026-12-18T00:00:00+05:30').getTime();
type Remaining = { days: number; hours: number; minutes: number; seconds: number };
function remaining(ms: number): Remaining {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

export default function ChristmasComingSoon() {
  const [ready, setReady] = useState(false);
  const [time, setTime] = useState<Remaining>(() => remaining(UNLOCK_AT - Date.now()));
  const [members, setMembers] = useState<number | null>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    const boot = window.setTimeout(() => setReady(true), 650);
    const tick = window.setInterval(() => setTime(remaining(UNLOCK_AT - Date.now())), 1000);
    fetch('/api/christmas/stats', { cache: 'no-store' })
      .then((r) => r.ok ? r.json() : null)
      .then((d) => { if (d && Number.isFinite(d.membersSoFar)) setMembers(d.membersSoFar); })
      .catch(() => {});
    return () => { window.clearTimeout(boot); window.clearInterval(tick); };
  }, []);

  if (!ready) return (
    <main className="grid h-[100svh] place-items-center overflow-hidden bg-[#05070a] text-[#dfe7e0]">
      <div className="text-center">
        <Snowflake className="mx-auto mb-4 h-7 w-7 animate-spin text-[#e0231c]" style={{ animationDuration: '8s' }} />
        <p className="text-[9px] font-bold uppercase tracking-[.42em] text-white/45">Code Kootu · Christmas Edition</p>
      </div>
    </main>
  );

  const units = [['DAYS', time.days], ['HRS', time.hours], ['MIN', time.minutes], ['SEC', time.seconds]] as const;

  return (
    <main className="relative isolate h-[100svh] min-h-0 overflow-hidden bg-[#05070a] px-4 py-3 text-[#dfe7e0] sm:px-7 sm:py-5">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10" style={{ backgroundImage: 'radial-gradient(ellipse at 15% 15%, rgba(224,35,28,.15), transparent 38%), radial-gradient(ellipse at 85% 80%, rgba(224,35,28,.08), transparent 38%), linear-gradient(rgba(223,231,224,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(223,231,224,.035) 1px, transparent 1px)', backgroundSize: 'auto,auto,34px 34px,34px 34px' }} />
      <div aria-hidden className="pointer-events-none absolute -left-24 top-1/3 -z-10 h-64 w-64 rounded-full bg-[#e0231c]/[.07] blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -right-24 bottom-0 -z-10 h-72 w-72 rounded-full bg-white/[.035] blur-3xl" />

      <div className="mx-auto flex h-full w-full max-w-6xl flex-col">
        <header className="flex shrink-0 items-center justify-between border-b border-white/10 pb-3">
          <Link href="/" className="flex items-center gap-2.5" aria-label="Code Kootu home">
            <span className="grid h-8 w-8 place-items-center border border-[#e0231c]/55 bg-[#e0231c]/10 text-[#e0231c]"><Snowflake className="h-4 w-4" /></span>
            <span className="text-[11px] font-extrabold uppercase tracking-[.24em] text-white">CODE KOOTU</span>
          </Link>
          <span className="text-[8px] font-bold uppercase tracking-[.28em] text-white/35 sm:text-[9px]">A Christmas special · 2026</span>
        </header>

        <section className="grid min-h-0 flex-1 content-center items-center gap-5 py-4 md:grid-cols-[1.02fr_.98fr] md:gap-9 md:py-5">
          <div className="flex min-h-0 flex-col justify-center text-center md:text-left">
            <div className="mb-3 inline-flex items-center justify-center gap-2 text-[9px] font-bold uppercase tracking-[.3em] text-[#e0231c] md:justify-start">
              <span className="h-px w-6 bg-[#e0231c]/70" /> THE CHRISTMAS DROP <span className="h-px w-6 bg-[#e0231c]/70" />
            </div>
            <h1 className="font-sans text-[clamp(2.25rem,6vw,5.2rem)] font-black leading-[.92] tracking-[-.065em] text-white">
              SANTA TREE<br /><span className="text-[#e0231c]">JUMP.</span>
            </h1>
            <p className="mx-auto mt-4 max-w-md text-xs leading-6 text-[#dfe7e0]/65 sm:text-sm md:mx-0">
              A little Christmas chaos is coming. Get ready to jump, dodge, and climb your way onto the leaderboard.
            </p>

            <div className="mt-5 grid grid-cols-4 gap-2 sm:mt-6 sm:max-w-md sm:gap-3">
              {units.map(([label, value]) => (
                <div key={label} className="border border-white/15 bg-white/[.035] px-1 py-3 sm:py-4">
                  <div className="font-mono text-2xl font-bold tabular-nums text-white sm:text-3xl">{String(value).padStart(2, '0')}</div>
                  <div className="mt-1 text-[8px] font-bold tracking-[.2em] text-white/35">{label}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 md:justify-start">
              <span className="inline-flex items-center gap-2 text-[9px] font-mono uppercase tracking-[.12em] text-white/45"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#e0231c]" /> Unlocks 18.12.2026 · 12:00 AM IST</span>
              <span className="text-white/15">/</span>
              <span className="text-[9px] font-mono uppercase tracking-[.12em] text-white/45">{members === null ? 'Counting players…' : `${members.toLocaleString()} members so far`}</span>
            </div>
            <div className="mt-5 flex flex-col items-center gap-3 sm:flex-row md:items-start">
              <a href="https://www.instagram.com/code_kootu" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 border border-[#e0231c]/70 bg-[#e0231c] px-6 text-[10px] font-extrabold uppercase tracking-[.18em] text-white transition hover:bg-[#c91f19]">
                <Instagram className="h-4 w-4" /> Stay tuned on Insta
              </a>
              <span className="inline-flex items-center gap-2 text-[9px] uppercase tracking-[.15em] text-white/35"><LockKeyhole className="h-3 w-3" /> The game is under wraps</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl md:max-w-none">
            <div className="absolute -inset-2 border border-[#e0231c]/15" />
            <div className="relative border border-white/15 bg-[#0b0e12] p-2 sm:p-3">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-[8px] font-bold uppercase tracking-[.25em] text-white/40">Transmission // 001</span>
                <span className="flex items-center gap-1.5 text-[8px] font-mono uppercase tracking-widest text-[#e0231c]"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#e0231c]" /> Incoming</span>
              </div>
              <div className="relative aspect-[16/9] overflow-hidden border border-white/10 bg-[#05070a]" style={{ backgroundImage: 'radial-gradient(ellipse at 50% 85%, rgba(224,35,28,.18), transparent 52%), linear-gradient(rgba(223,231,224,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(223,231,224,.05) 1px, transparent 1px)', backgroundSize: 'auto,28px 28px,28px 28px' }}>
                <video className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${videoReady && !videoFailed ? 'opacity-100' : 'opacity-0'}`} muted autoPlay loop playsInline preload="metadata" poster="/christmas/poster.webp" onCanPlay={() => setVideoReady(true)} onError={() => setVideoFailed(true)}>
                  <source src="/christmas/teaser.mp4" type="video/mp4" />
                </video>
                {!videoReady && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                    <div className="relative mb-3 grid h-14 w-14 place-items-center border border-[#e0231c]/55 bg-[#e0231c]/10 text-[#e0231c]">
                      <Snowflake className="h-7 w-7" />
                      <Sparkles className="absolute -right-2 -top-2 h-4 w-4 text-white/65" />
                    </div>
                    <p className="text-[clamp(1.05rem,2.4vw,1.8rem)] font-black uppercase tracking-[.08em] text-white">Something’s loading…</p>
                    <p className="mt-2 text-[8px] font-mono uppercase tracking-[.24em] text-white/35">Santa is preparing the run</p>
                  </div>
                )}
                <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/70 to-transparent" />
                <span className="absolute bottom-3 right-3 text-[8px] font-mono uppercase tracking-[.2em] text-white/45">CODE KOOTU // XMAS 26</span>
              </div>
              <div className="mt-2 flex items-center justify-between px-1">
                <span className="text-[8px] uppercase tracking-[.18em] text-white/30">A challenge is taking shape</span>
                <span className="text-[8px] font-mono text-white/25">18—12—26</span>
              </div>
            </div>
          </div>
        </section>

        <footer className="flex shrink-0 items-center justify-between border-t border-white/10 pt-3">
          <Link href="/christmas-game/terms" className="text-[8px] font-bold uppercase tracking-[.2em] text-white/30 transition hover:text-white/70">Terms & conditions</Link>
          <span className="inline-flex items-center gap-1.5 text-[8px] uppercase tracking-[.2em] text-white/25"><Sparkles className="h-3 w-3 text-[#e0231c]/70" /> Made by Code Kootu</span>
        </footer>
      </div>
    </main>
  );
}
