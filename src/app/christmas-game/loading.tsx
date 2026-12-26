'use client';

import { useEffect, useState } from 'react';

const stages = [
  'WAKING THE WINTER WORLD',
  'BUILDING YOUR RUNWAY',
  'TUNING THE ARCADE ENGINE',
  'ALMOST READY, PLAYER',
];

const flakes = [
  { left: '8%', top: '18%', delay: '-1s', size: 3 },
  { left: '17%', top: '72%', delay: '-5s', size: 2 },
  { left: '28%', top: '12%', delay: '-3s', size: 4 },
  { left: '76%', top: '17%', delay: '-7s', size: 3 },
  { left: '88%', top: '39%', delay: '-2s', size: 2 },
  { left: '69%', top: '78%', delay: '-6s', size: 4 },
  { left: '42%', top: '88%', delay: '-4s', size: 2 },
  { left: '94%', top: '76%', delay: '-8s', size: 3 },
  { left: '5%', top: '48%', delay: '-9s', size: 2 },
  { left: '57%', top: '8%', delay: '-3.5s', size: 2 },
  { left: '35%', top: '62%', delay: '-6.5s', size: 3 },
  { left: '83%', top: '91%', delay: '-1.5s', size: 2 },
];

export default function ChristmasGameLoading() {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setStage(value => (value + 1) % stages.length), 1550);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <main className="ck-loader relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-[#050507] px-5 py-10 text-white">
      <div className="ck-loader-grid pointer-events-none absolute inset-0" aria-hidden />
      <div className="ck-loader-vignette pointer-events-none absolute inset-0" aria-hidden />
      <div className="ck-loader-glow ck-loader-glow-a pointer-events-none absolute" aria-hidden />
      <div className="ck-loader-glow ck-loader-glow-b pointer-events-none absolute" aria-hidden />
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        {flakes.map((flake, index) => (
          <span key={index} className="ck-loader-flake" style={{ left: flake.left, top: flake.top, animationDelay: flake.delay, width: flake.size, height: flake.size }} />
        ))}
        <span className="ck-loader-scanline" />
      </div>

      <section className="relative z-10 flex w-full max-w-xl flex-col items-center text-center">
        <div className="ck-loader-brand relative mb-8 flex items-center justify-center">
          <span className="ck-loader-orbit ck-loader-orbit-outer" />
          <span className="ck-loader-orbit ck-loader-orbit-inner" />
          <span className="ck-loader-orbit-dot" />
          <span className="ck-loader-logo-halo" />
          <img
            src="/brand/codekootu-logo.png"
            alt="Code Kootu"
            className="relative z-10 h-auto w-[min(68vw,270px)] object-contain drop-shadow-[0_0_28px_rgba(255,255,255,.13)]"
            fetchPriority="high"
          />
        </div>

        <div className="mb-3 flex items-center gap-3">
          <span className="h-px w-8 bg-gradient-to-r from-transparent to-[#C91E3A]" />
          <p className="font-mono text-[9px] font-bold tracking-[.38em] text-[#FF5968]">CHRISTMAS ARCADE · 2026</p>
          <span className="h-px w-8 bg-gradient-to-l from-transparent to-[#C91E3A]" />
        </div>

        <h1 className="ck-loader-title text-balance text-3xl font-black uppercase tracking-[.11em] sm:text-5xl">
          The winter run<span className="text-[#F04455]">.</span>
        </h1>
        <p className="mt-3 max-w-sm text-[11px] leading-6 text-white/45 sm:text-xs">
          A little winter magic is getting everything ready. Stay sharp.
        </p>

        <div className="mt-10 w-full max-w-[360px]">
          <div className="mb-3 flex items-center justify-between gap-4 font-mono text-[9px] tracking-[.2em]">
            <span className="text-white/75" aria-live="polite">{stages[stage]}</span>
            <span className="flex items-center gap-2 text-[#FF5968]"><span className="ck-loader-live-dot" /> INITIALIZING</span>
          </div>
          <div className="ck-loader-progress relative h-[3px] overflow-hidden rounded-full bg-white/10">
            <span className="ck-loader-progress-beam absolute inset-y-0 left-0 w-[36%] rounded-full" />
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {['GAME ENGINE', 'WINTER TRACK', 'CONTROLS'].map((label, index) => (
              <div key={label} className="flex items-center justify-center gap-1.5 font-mono text-[7px] tracking-[.12em] text-white/30 sm:text-[8px]">
                <span className={`ck-loader-step-dot ${stage >= index ? 'is-lit' : ''}`} />
                {label}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex items-center gap-2 text-[8px] font-mono tracking-[.28em] text-white/25">
          <span className="text-[#C91E3A]">✦</span>
          BUILT FOR THE JOY OF PLAY
          <span className="text-[#C91E3A]">✦</span>
        </div>
      </section>

      <style jsx>{`
        .ck-loader-grid {
          opacity: .2;
          background-image: linear-gradient(rgba(255,255,255,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.045) 1px, transparent 1px);
          background-size: 42px 42px;
          mask-image: radial-gradient(ellipse at center, black 10%, transparent 78%);
        }
        .ck-loader-vignette { background: radial-gradient(ellipse at center, transparent 20%, rgba(0,0,0,.55) 100%); }
        .ck-loader-glow { width: 42rem; height: 24rem; border-radius: 50%; filter: blur(90px); opacity: .12; pointer-events: none; }
        .ck-loader-glow-a { top: 4%; left: -20rem; background: #C91E3A; animation: glow-drift 8s ease-in-out infinite alternate; }
        .ck-loader-glow-b { right: -22rem; bottom: 0; background: #8A182B; animation: glow-drift 9s ease-in-out infinite alternate-reverse; }
        .ck-loader-brand { width: min(82vw, 340px); min-height: 170px; }
        .ck-loader-logo-halo { position: absolute; width: 72%; aspect-ratio: 1; border-radius: 50%; background: radial-gradient(circle, rgba(255,255,255,.1), rgba(201,30,58,.055) 38%, transparent 72%); animation: halo-breathe 3.4s ease-in-out infinite; }
        .ck-loader-orbit { position: absolute; border: 1px solid rgba(255,255,255,.09); border-radius: 50%; }
        .ck-loader-orbit-outer { width: 100%; aspect-ratio: 1; border-top-color: rgba(255,65,83,.65); border-right-color: rgba(255,255,255,.02); animation: orbit-spin 14s linear infinite; }
        .ck-loader-orbit-inner { width: 84%; aspect-ratio: 1; border-bottom-color: rgba(255,65,83,.35); border-left-color: rgba(255,255,255,.02); animation: orbit-spin 19s linear infinite reverse; }
        .ck-loader-orbit-dot { position: absolute; z-index: 2; width: 7px; height: 7px; top: 4%; left: 50%; border-radius: 50%; background: #FF5968; box-shadow: 0 0 16px #FF5968; transform: translateX(-50%); animation: orbit-dot 14s linear infinite; transform-origin: 0 157px; }
        .ck-loader-title { animation: title-in .8s cubic-bezier(.2,.8,.2,1) both; text-shadow: 0 0 34px rgba(255,255,255,.08); }
        .ck-loader-flake { position: absolute; display: block; border-radius: 50%; background: rgba(255,255,255,.75); box-shadow: 0 0 9px rgba(255,255,255,.4); animation: snow-fall 8s linear infinite; }
        .ck-loader-scanline { position: absolute; left: 0; right: 0; height: 1px; top: -2%; background: linear-gradient(90deg, transparent, rgba(255,255,255,.12), transparent); animation: scan 7s linear infinite; }
        .ck-loader-live-dot { width: 5px; height: 5px; border-radius: 50%; background: #FF5968; box-shadow: 0 0 10px #FF5968; animation: live-pulse 1.1s ease-in-out infinite; }
        .ck-loader-progress-beam { background: linear-gradient(90deg, #8E1428, #FF5968, #FFD0D4); box-shadow: 0 0 14px rgba(255,65,83,.65); animation: progress-sweep 1.65s cubic-bezier(.65,0,.35,1) infinite; }
        .ck-loader-step-dot { width: 5px; height: 5px; flex: none; border-radius: 50%; background: rgba(255,255,255,.2); transition: background .4s, box-shadow .4s; }
        .ck-loader-step-dot.is-lit { background: #FF5968; box-shadow: 0 0 8px rgba(255,65,83,.8); }
        @keyframes orbit-spin { to { transform: rotate(360deg); } }
        @keyframes halo-breathe { 0%,100% { opacity: .55; transform: scale(.94); } 50% { opacity: 1; transform: scale(1.06); } }
        @keyframes orbit-dot { to { transform: translateX(-50%) rotate(360deg); } }
        @keyframes title-in { from { opacity: 0; transform: translateY(12px); letter-spacing: .22em; } to { opacity: 1; transform: translateY(0); letter-spacing: .11em; } }
        @keyframes snow-fall { 0% { transform: translate3d(0,-15px,0); opacity: 0; } 15% { opacity: .8; } 85% { opacity: .5; } 100% { transform: translate3d(28px,120px,0); opacity: 0; } }
        @keyframes scan { to { transform: translateY(105vh); } }
        @keyframes live-pulse { 50% { opacity: .35; transform: scale(.7); } }
        @keyframes progress-sweep { 0% { transform: translateX(-120%); } 100% { transform: translateX(380%); } }
        @keyframes glow-drift { to { transform: translate(5rem,2rem) scale(1.15); opacity: .2; } }
        @media (prefers-reduced-motion: reduce) {
          .ck-loader *, .ck-loader *::before, .ck-loader *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; scroll-behavior: auto !important; }
        }
      `}</style>
    </main>
  );
}
