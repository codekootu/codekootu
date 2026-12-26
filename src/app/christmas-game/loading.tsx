'use client';

import { useEffect, useState } from 'react';

const messages = [
  'SIGNAL FOUND',
  'RECONSTRUCTING THE WINTER WORLD',
  'SYNCHRONIZING THE ARCADE',
  'WELCOME TO THE RUN',
];

const sparks = Array.from({ length: 28 }, (_, i) => ({
  angle: (i / 28) * 360,
  delay: `${(i % 7) * 90}ms`,
  distance: 105 + (i % 5) * 19,
}));

export default function ChristmasGameLoading() {
  const [message, setMessage] = useState(0);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const first = window.setTimeout(() => setRevealed(true), 850);
    const interval = window.setInterval(() => setMessage(v => (v + 1) % messages.length), 1350);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(interval);
    };
  }, []);

  return (
    <main className="ck-intro relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-[#050507] px-5 py-10 text-white">
      <div className="ck-world absolute inset-0" aria-hidden />
      <div className="ck-stars absolute inset-0" aria-hidden />
      <div className="ck-red-horizon absolute inset-x-0 top-1/2" aria-hidden />
      <div className="ck-vignette absolute inset-0" aria-hidden />

      <div className="relative z-10 flex w-full max-w-3xl flex-col items-center text-center">
        <div className={`ck-emblem relative mb-8 flex items-center justify-center ${revealed ? 'is-revealed' : ''}`}>
          <div className="ck-radar" aria-hidden />
          <div className="ck-radar ck-radar-two" aria-hidden />
          <div className="ck-crosshair" aria-hidden />
          <div className="ck-energy-core" aria-hidden />
          <div className="ck-particle-field" aria-hidden>
            {sparks.map((spark, i) => (
              <i
                key={i}
                style={{
                  '--angle': `${spark.angle}deg`,
                  '--distance': `${spark.distance}px`,
                  '--delay': spark.delay,
                } as React.CSSProperties}
              />
            ))}
          </div>
          <div className="ck-logo-frame">
            <img
              src="/brand/codekootu-logo.png"
              alt="Code Kootu"
              className="ck-logo"
              fetchPriority="high"
            />
            <span className="ck-logo-sweep" aria-hidden />
          </div>
          <span className="ck-emblem-caption">C · K / WINTER SYSTEM</span>
        </div>

        <div className="ck-copy">
          <p className="mb-4 flex items-center justify-center gap-3 font-mono text-[9px] font-bold tracking-[.42em] text-[#FF5968]">
            <span className="h-px w-10 bg-gradient-to-r from-transparent to-[#C91E3A]" />
            CHRISTMAS ARCADE · 2026
            <span className="h-px w-10 bg-gradient-to-l from-transparent to-[#C91E3A]" />
          </p>
          <h1 className="text-3xl font-black uppercase tracking-[.13em] sm:text-5xl">
            THE WINTER RUN<span className="text-[#F04455]">.</span>
          </h1>
          <p className="mt-4 text-[10px] font-mono tracking-[.28em] text-white/45" aria-live="polite">
            {messages[message]}
            <span className="ck-cursor ml-1">_</span>
          </p>
        </div>

        <div className="mt-12 w-full max-w-xs">
          <div className="ck-loading-line"><span /></div>
          <div className="mt-3 flex justify-between font-mono text-[8px] tracking-[.2em] text-white/30">
            <span>CODEKOOTU SYSTEMS</span>
            <span>PLEASE WAIT</span>
          </div>
        </div>
      </div>

      <div className="absolute bottom-7 left-0 right-0 text-center font-mono text-[8px] tracking-[.32em] text-white/20">
        BUILT FOR THE JOY OF PLAY
      </div>

      <style jsx>{`
        .ck-world {
          background:
            radial-gradient(ellipse at 50% 48%, rgba(201,30,58,.17), transparent 33%),
            linear-gradient(180deg, #050507 0%, #090609 52%, #050507 100%);
        }
        .ck-stars {
          opacity: .35;
          background-image: radial-gradient(1px 1px at 12% 20%, #fff 50%, transparent), radial-gradient(1px 1px at 78% 16%, #fff 50%, transparent), radial-gradient(1px 1px at 32% 76%, #fff 50%, transparent), radial-gradient(1px 1px at 88% 68%, #fff 50%, transparent), radial-gradient(1px 1px at 58% 34%, #fff 50%, transparent);
          background-size: 240px 220px;
          animation: stars-drift 18s linear infinite;
        }
        .ck-red-horizon {
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(255,50,75,.0), rgba(255,50,75,.35), rgba(255,50,75,0), transparent);
          box-shadow: 0 0 65px 18px rgba(201,30,58,.07);
        }
        .ck-vignette { background: radial-gradient(ellipse at center, transparent 15%, rgba(0,0,0,.68) 100%); }
        .ck-emblem { width: min(78vw, 390px); height: min(78vw, 390px); max-height: 390px; }
        .ck-radar, .ck-radar-two {
          position: absolute; inset: 8%; border: 1px solid rgba(255,255,255,.08); border-radius: 50%;
          opacity: 0; transform: scale(.2); animation: radar-build 1.4s cubic-bezier(.16,1,.3,1) .05s forwards, radar-breathe 5s ease-in-out 1.5s infinite;
        }
        .ck-radar::before, .ck-radar-two::before {
          content: ''; position: absolute; inset: 13%; border: 1px dashed rgba(255,75,95,.25); border-radius: 50%;
        }
        .ck-radar-two { inset: 19%; animation-delay: .2s, 1.8s; border-color: rgba(201,30,58,.28); }
        .ck-radar-two::before { inset: 18%; }
        .ck-crosshair {
          position: absolute; inset: 0; opacity: 0;
          background: linear-gradient(90deg, transparent 49.9%, rgba(255,255,255,.1) 50%, transparent 50.1%), linear-gradient(0deg, transparent 49.9%, rgba(255,255,255,.1) 50%, transparent 50.1%);
          mask-image: radial-gradient(circle, black 0%, transparent 67%);
          animation: crosshair-in .8s ease-out .25s forwards;
        }
        .ck-energy-core {
          position: absolute; width: 42%; aspect-ratio: 1; border-radius: 50%;
          background: radial-gradient(circle, rgba(255,255,255,.2), rgba(255,50,75,.13) 28%, rgba(201,30,58,.04) 58%, transparent 72%);
          filter: blur(8px); transform: scale(0); opacity: 0;
          animation: core-ignite 1.1s cubic-bezier(.16,1,.3,1) .35s forwards, core-pulse 3.5s ease-in-out 1.6s infinite;
        }
        .ck-particle-field { position: absolute; inset: 0; }
        .ck-particle-field i {
          position: absolute; left: 50%; top: 50%; width: 3px; height: 3px; border-radius: 50%;
          background: #ff6675; box-shadow: 0 0 12px 2px rgba(255,65,83,.75);
          transform: rotate(var(--angle)) translateX(var(--distance)) scale(0);
          opacity: 0;
          animation: particle-gather 1.25s cubic-bezier(.16,1,.3,1) var(--delay) forwards;
        }
        .ck-logo-frame {
          position: relative; z-index: 5; width: 74%; display: flex; align-items: center; justify-content: center;
          opacity: 0; transform: scale(.72); filter: blur(12px);
          animation: logo-materialize 1.25s cubic-bezier(.16,1,.3,1) .78s forwards;
        }
        .ck-logo {
          display: block; width: 100%; height: auto; object-fit: contain;
          filter: drop-shadow(0 0 24px rgba(255,255,255,.18)) drop-shadow(0 0 55px rgba(201,30,58,.22));
        }
        .ck-logo-sweep {
          position: absolute; inset: -10% -18%; pointer-events: none;
          background: linear-gradient(105deg, transparent 38%, rgba(255,255,255,.65) 49%, rgba(255,120,135,.32) 52%, transparent 63%);
          transform: translateX(-130%); mix-blend-mode: screen;
          animation: logo-sweep 1.15s ease-in-out 1.8s both;
        }
        .ck-emblem-caption {
          position: absolute; bottom: 1%; font: 8px ui-monospace, monospace; letter-spacing: .32em;
          color: rgba(255,255,255,.28); opacity: 0; animation: caption-in .6s ease-out 2.15s forwards;
        }
        .ck-copy { opacity: 0; transform: translateY(18px); animation: copy-in .8s cubic-bezier(.16,1,.3,1) 1.55s forwards; }
        .ck-cursor { color: #ff5968; animation: blink .8s steps(2) infinite; }
        .ck-loading-line { height: 2px; overflow: hidden; background: rgba(255,255,255,.1); }
        .ck-loading-line span {
          display: block; width: 35%; height: 100%; background: linear-gradient(90deg, #8e1428, #ff5968, #ffd0d4);
          box-shadow: 0 0 15px rgba(255,65,83,.8); animation: line-travel 1.5s ease-in-out infinite;
        }
        @keyframes radar-build { to { opacity: 1; transform: scale(1); } }
        @keyframes radar-breathe { 0%,100% { opacity: .55; } 50% { opacity: 1; } }
        @keyframes crosshair-in { to { opacity: .65; } }
        @keyframes core-ignite { 0% { opacity: 0; transform: scale(0); } 65% { opacity: 1; transform: scale(1.4); } 100% { opacity: .75; transform: scale(1); } }
        @keyframes core-pulse { 0%,100% { opacity: .55; transform: scale(.92); } 50% { opacity: 1; transform: scale(1.12); } }
        @keyframes particle-gather {
          0% { opacity: 0; transform: rotate(var(--angle)) translateX(calc(var(--distance) * 1.9)) scale(.2); }
          35% { opacity: 1; }
          100% { opacity: .12; transform: rotate(var(--angle)) translateX(0) scale(0); }
        }
        @keyframes logo-materialize { 0% { opacity: 0; transform: scale(.72); filter: blur(12px) brightness(2.5); } 65% { opacity: 1; filter: blur(0) brightness(1.6); } 100% { opacity: 1; transform: scale(1); filter: blur(0) brightness(1); } }
        @keyframes logo-sweep { to { transform: translateX(130%); } }
        @keyframes caption-in { to { opacity: 1; } }
        @keyframes copy-in { to { opacity: 1; transform: translateY(0); } }
        @keyframes blink { 50% { opacity: 0; } }
        @keyframes line-travel { 0% { transform: translateX(-120%); } 100% { transform: translateX(390%); } }
        @keyframes stars-drift { to { background-position: 120px 220px; } }
        @media (prefers-reduced-motion: reduce) {
          .ck-intro *, .ck-intro *::before, .ck-intro *::after { animation-duration: .01ms !important; animation-delay: 0ms !important; animation-iteration-count: 1 !important; }
        }
      `}</style>
    </main>
  );
}
