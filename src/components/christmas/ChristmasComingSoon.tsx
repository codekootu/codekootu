'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Instagram, LockKeyhole, Snowflake, Sparkles, TreePine } from 'lucide-react';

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
    const boot = window.setTimeout(() => setReady(true), 1050);
    const tick = window.setInterval(() => setTime(remaining(UNLOCK_AT - Date.now())), 1000);
    fetch('/api/christmas/stats', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(d => { if (d && Number.isFinite(d.membersSoFar)) setMembers(d.membersSoFar); }).catch(() => {});
    return () => { window.clearTimeout(boot); window.clearInterval(tick); };
  }, []);

  if (!ready) return <main className="min-h-[100svh] grid place-items-center overflow-hidden bg-[#070b09] text-[#e9e2c9]"><div className="text-center"><div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-full border border-amber-100/20 bg-emerald-950/50 shadow-[0_0_70px_rgba(212,175,55,.13)]"><Snowflake className="h-6 w-6 animate-spin text-amber-200" style={{ animationDuration: '12s' }} /></div><p className="text-[9px] uppercase tracking-[.48em] text-amber-100/55">Code Kootu · Winter Atelier</p><div className="mx-auto mt-5 h-px w-36 overflow-hidden bg-white/10"><div className="h-full w-1/2 animate-pulse bg-amber-200/70" /></div></div></main>;

  return (
    <main className="relative isolate flex min-h-[100svh] items-center justify-center overflow-hidden bg-[#070b09] px-5 py-8 text-[#eee8d6] selection:bg-amber-200/20">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10" style={{background:'radial-gradient(ellipse at 50% 8%, rgba(35,83,57,.40), transparent 42%), radial-gradient(ellipse at 8% 85%, rgba(111,27,35,.20), transparent 38%), radial-gradient(ellipse at 92% 75%, rgba(176,137,54,.12), transparent 34%)'}} />
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 opacity-[.13]" style={{backgroundImage:'linear-gradient(rgba(230,214,170,.16) 1px,transparent 1px),linear-gradient(90deg,rgba(230,214,170,.16) 1px,transparent 1px)',backgroundSize:'64px 64px',maskImage:'radial-gradient(ellipse at center,black,transparent 78%)'}} />
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden -z-10">{Array.from({length:22},(_,i)=><span key={i} className="absolute block h-1 w-1 rounded-full bg-amber-100/60 animate-pulse" style={{left:`${(i*47)%100}%`,top:`${(i*31)%100}%`,animationDelay:`${(i%7)*.7}s`,animationDuration:`${3+(i%4)}s`}} />)}</div>

      <section className="mx-auto w-full max-w-5xl text-center">
        <div className="mb-7 flex items-center justify-center gap-3 text-[9px] font-medium uppercase tracking-[.42em] text-amber-100/60"><span className="h-px w-9 bg-amber-200/30"/>THE CODE KOOTU CHRISTMAS EDITION<span className="h-px w-9 bg-amber-200/30"/></div>
        <div className="relative mx-auto mb-7 grid h-20 w-20 place-items-center rounded-full border border-amber-100/25 bg-gradient-to-b from-emerald-900/60 to-[#101a13] shadow-[0_0_90px_rgba(198,161,76,.13)]">
          <TreePine className="h-9 w-9 text-amber-100" strokeWidth={1.1}/><span className="absolute -right-1 -top-1 text-amber-200"><Sparkles className="h-5 w-5"/></span>
        </div>
        <p className="mb-3 text-[10px] uppercase tracking-[.5em] text-emerald-200/75">A little wonder is on its way</p>
        <h1 className="font-serif text-5xl font-light tracking-[.035em] text-[#f2ead5] sm:text-7xl">The season of <span className="italic text-amber-200">wonder</span></h1>
        <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[#d5d1c2]/65 sm:text-base">Something special is being prepared behind the workshop doors. The lights are on, the snow is falling, and the countdown has begun.</p>

        <div className="mx-auto mt-9 grid max-w-lg grid-cols-4 gap-2 sm:gap-4" aria-label="Countdown to December 18">
          {([['DAYS',time.days],['HOURS',time.hours],['MINUTES',time.minutes],['SECONDS',time.seconds]] as const).map(([label,value])=><div key={label} className="border border-amber-100/15 bg-[#101710]/75 px-2 py-4 shadow-[inset_0_1px_rgba(255,255,255,.04)] sm:px-4 sm:py-5"><div className="font-serif text-3xl tabular-nums text-amber-100 sm:text-4xl">{String(value).padStart(2,'0')}</div><div className="mt-2 text-[8px] tracking-[.3em] text-amber-100/45">{label}</div></div>)}
        </div>
        <div className="mx-auto mt-9 max-w-3xl rounded-[2rem] border border-amber-100/15 bg-gradient-to-br from-[#17241a]/90 via-[#0d140f]/95 to-[#17100e]/90 p-3 shadow-[0_24px_100px_rgba(0,0,0,.45)] sm:p-5">
          <div className="relative flex aspect-[16/7] min-h-[150px] items-center justify-center overflow-hidden rounded-[1.4rem] border border-white/10" style={{background:'radial-gradient(ellipse at 50% 90%,rgba(40,92,54,.55),transparent 55%),linear-gradient(145deg,#18261b,#090e0b 55%,#241316)'}}>
            <video className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${videoReady && !videoFailed ? "opacity-100" : "opacity-0"}`} muted autoPlay loop playsInline preload="metadata" onCanPlay={() => setVideoReady(true)} onError={() => setVideoFailed(true)}><source src="/christmas/teaser.mp4" type="video/mp4" /></video>
            <div aria-hidden className="absolute bottom-0 left-0 right-0 h-1/2 opacity-40" style={{background:'linear-gradient(transparent,rgba(4,8,5,.9))'}}/>
            <div className="absolute inset-x-0 top-7 flex justify-center gap-8 text-amber-100/40"><Sparkles className="h-4 w-4"/><Snowflake className="h-3 w-3"/><Sparkles className="h-4 w-4"/></div>
            {!videoReady && <div className="relative z-10 px-4"><div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full border border-amber-100/35 bg-black/25"><LockKeyhole className="h-5 w-5 text-amber-100/80"/></div><p className="font-serif text-xl italic text-amber-50/90 sm:text-2xl">A Christmas transmission is being prepared</p><p className="mt-2 text-[8px] uppercase tracking-[.32em] text-amber-100/45">Your preview will appear here</p></div>}
            <span className="absolute bottom-3 right-4 text-[8px] uppercase tracking-[.25em] text-white/25">Coming soon</span>
          </div>
          <p className="px-2 pb-1 pt-4 text-[10px] tracking-[.08em] text-[#d5d1c2]/45">The little film is still being wrapped. Until then, keep an eye on our Christmas dispatch.</p>
        </div>

        <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <a href="https://www.instagram.com/code_kootu" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-amber-100/30 bg-amber-100/[.08] px-6 py-3 text-[10px] font-semibold uppercase tracking-[.22em] text-amber-50 transition hover:border-amber-100/60 hover:bg-amber-100/[.13]"><Instagram className="h-4 w-4"/>Stay tuned on Insta</a>
          <span className="text-[9px] uppercase tracking-[.2em] text-white/30">A new chapter opens December 18</span>
        </div>
        <p className="mt-5 text-[9px] tracking-[.18em] text-emerald-100/40">{members === null ? "COUNTING THE WORKSHOP CREW…" : `${members.toLocaleString()} MEMBERS IN THE WORKSHOP`}</p>
        <Link href="/christmas-game/terms" className="mt-4 inline-block text-[8px] tracking-[.18em] text-white/15 transition hover:text-amber-100/50">PARTICIPATION TERMS</Link>
        <p className="mt-3 text-[9px] tracking-[.22em] text-white/25">MADE WITH A LITTLE MAGIC BY CODE KOOTU</p>
      </section>
    </main>
  );
}
