'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';

type HallRow = { place: number; name: string; score: number };
export default function ChristmasArcadeLanding({ podium, podiumError }: { podium: HallRow[]; podiumError: boolean }) {
  const gameRef = useRef<HTMLElement>(null);
  const [opened, setOpened] = useState(false);
  function play() {
    setOpened(true);
    window.setTimeout(() => {\n      gameRef.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });\n      gameRef.current?.focus({ preventScroll: true });\n    }, 50);
  }
  const labels = ['CHAMPION', 'RUNNER-UP', 'THIRD PLACE'];
  const borders = ['border-[#D6AD58]/60', 'border-[#B8C0CC]/50', 'border-[#B87950]/50'];
  return <main className="min-h-screen overflow-hidden bg-[#09090B] text-white">
    <div aria-hidden className="pointer-events-none fixed inset-0 opacity-[0.16]" style={{ backgroundImage: 'linear-gradient(#ffffff0b 1px, transparent 1px),linear-gradient(90deg,#ffffff0b 1px,transparent 1px)', backgroundSize: '36px 36px' }} />
    <header className="relative z-10 border-b border-white/10"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
      <a href="/" aria-label="CodeKootu home"><Image src="/brand/codekootu-logo.png" alt="CodeKootu" width={154} height={42} priority className="h-8 w-auto object-contain" /></a>
      <span className="font-mono text-[10px] tracking-[0.24em] text-[#FF5362]">CHRISTMAS / 2026</span>
    </div></header>
    <div className="relative z-10 mx-auto max-w-6xl px-5 pb-20">
      <section className="py-14 text-center sm:py-20">
        <p className="font-mono text-[10px] font-bold tracking-[0.32em] text-[#FF5362]">CODE KOOTU · CHRISTMAS ARCADE</p>
        <h1 className="mx-auto mt-5 max-w-4xl text-4xl font-black leading-[1.02] tracking-tight sm:text-6xl md:text-7xl">ENDLESS <span className="text-[#FF5362]">WINTER</span> RUN</h1>
        <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[#A1A1AA] sm:text-base">An endless Christmas arcade challenge. Jump, duck, survive and beat the high score.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3 font-mono text-[10px] tracking-[0.16em] text-white/45"><span className="border border-white/10 px-3 py-2">JUMP</span><span className="text-[#FF5362]">/</span><span className="border border-white/10 px-3 py-2">DUCK</span><span className="text-[#FF5362]">/</span><span className="border border-white/10 px-3 py-2">SURVIVE</span></div>
      </section>
      <section aria-labelledby="hall-title" className="mx-auto max-w-4xl">
        <div className="mb-7 text-center"><p className="font-mono text-[10px] tracking-[0.28em] text-[#FF5362]">THE LEGACY</p><h2 id="hall-title" className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">THE CHRISTMAS 2026 HALL OF FAME</h2><p className="mt-2 text-sm text-[#A1A1AA]">Three names. One unforgettable run.</p></div>
        {podiumError ? <p role="status" className="border border-white/10 bg-[#151518] p-8 text-center text-sm text-[#A1A1AA]">Historical results are temporarily unavailable. The arcade is still open.</p> : podium.length === 0 ? <p role="status" className="border border-white/10 bg-[#151518] p-8 text-center text-sm text-[#A1A1AA]">No eligible scores are currently available.</p> : <div className="grid gap-3 sm:grid-cols-3">{podium.slice(0,3).map((row,index)=><article key={row.place} className={`rounded-xl border bg-[#151518] p-5 ${borders[index]} ${index===0?'sm:-translate-y-2':''}`}><p className="font-mono text-[10px] tracking-[0.2em] text-white/45">#{row.place} · {labels[index]}</p><h3 className="mt-4 truncate text-2xl font-bold">{row.name}</h3><p className="mt-4 font-mono text-2xl font-bold tabular-nums text-[#FF5362]">{row.score.toLocaleString()}</p><p className="mt-1 text-[9px] tracking-[0.2em] text-white/35">VERIFIED SCORE</p></article>)}</div>}
      </section>
      <section id="play" className="mx-auto mt-12 max-w-4xl text-center">
        <button type="button" onClick={play} className="w-full rounded-lg border border-[#FF5362] bg-[#C91E3A] px-6 py-6 text-base font-black tracking-[0.12em] text-white shadow-[0_12px_50px_#c91e3a30] transition-colors hover:bg-[#a81730] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:text-lg">▶ &nbsp; PLAY THE CHRISTMAS ARCADE</button>
        <p className="mt-3 font-mono text-[10px] tracking-[0.18em] text-white/40">FREE TO VIEW · MEMBER SIGN-IN REQUIRED TO SAVE SCORES</p>
      </section>
      {opened && <section ref={gameRef} tabIndex={-1} aria-label="Christmas arcade game" className="mx-auto mt-10 max-w-6xl scroll-mt-5 overflow-hidden rounded-xl border border-white/10 bg-[#111114] outline-none">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-4 sm:px-6"><div><p className="font-mono text-[10px] tracking-[0.24em] text-[#FF5362]">ARCADE / LIVE</p><h2 className="mt-1 text-xl font-bold">Santa Tree Jump</h2></div><a href="/christmas-game/leaderboard" className="font-mono text-[10px] tracking-[0.16em] text-white/65 underline underline-offset-4 hover:text-white">VIEW LEADERBOARD</a></div>
        <iframe title="Santa Tree Jump game" src="/christmas-game/play" className="block h-[1050px] w-full border-0 sm:h-[1120px]" loading="lazy" allow="gamepad" />
      </section>}
      <section className="mx-auto mt-14 max-w-4xl border-t border-white/10 pt-8 text-center"><a href="/christmas-game/leaderboard" className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#FF5362] hover:text-white">VIEW LEADERBOARD ↗</a><p className="mt-8 text-[10px] font-mono tracking-[0.2em] text-white/30">BUILT BY CODEKOOTU · THE RUN NEVER REALLY ENDS.</p><a href="/" className="mt-3 inline-block text-xs text-white/45 hover:text-white">Back to CodeKootu</a></section>
    </div>
  </main>;
}
