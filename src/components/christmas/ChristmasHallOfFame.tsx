"use client";

type Winner = { place: number; name: string; score: number };

export default function ChristmasHallOfFame({
  winners,
  unavailable = false,
}: {
  winners: Winner[];
  unavailable?: boolean;
}) {
  const champion = winners.find((winner) => winner.place === 1);
  const runnerUp = winners.find((winner) => winner.place === 2);
  const third = winners.find((winner) => winner.place === 3);

  return (
    <main className="christmas-hof relative isolate min-h-screen overflow-hidden bg-[#070709] px-5 py-12 text-white sm:px-8 sm:py-16">
      <style>{`
        .christmas-hof { background-image: radial-gradient(ellipse at 50% 28%, rgba(138,25,38,.22), transparent 48%), radial-gradient(ellipse at 50% 100%, rgba(185,134,45,.10), transparent 48%), linear-gradient(180deg,#08080b 0%,#0b090a 54%,#050507 100%); }
        .christmas-hof:before { content:""; position:absolute; inset:0; pointer-events:none; opacity:.25; background-image:radial-gradient(1px 1px at 12% 18%,#fff 99%,transparent),radial-gradient(1px 1px at 82% 13%,#fff 99%,transparent),radial-gradient(2px 2px at 66% 42%,#fff 99%,transparent),radial-gradient(1px 1px at 28% 62%,#fff 99%,transparent),radial-gradient(1px 1px at 92% 74%,#fff 99%,transparent),radial-gradient(1px 1px at 45% 86%,#fff 99%,transparent); background-size:260px 240px; animation:hof-snow 18s linear infinite; }
        @keyframes hof-snow { from {background-position:0 0} to {background-position:90px 240px} }
        @keyframes hof-rise { from {opacity:0;transform:translateY(28px) scale(.97)} to {opacity:1;transform:translateY(0) scale(1)} }
        @keyframes hof-glow { 0%,100% {opacity:.48;transform:scale(.96)} 50% {opacity:.85;transform:scale(1.05)} }
        .hof-rise { animation:hof-rise 1.1s cubic-bezier(.2,.8,.2,1) both; }
        .hof-glow { animation:hof-glow 5s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .christmas-hof:before,.hof-rise,.hof-glow {animation:none!important} }
      `}</style>

      <div className="pointer-events-none absolute left-1/2 top-36 -z-10 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-[#b58a3b]/[.08] blur-[100px]" />
      <div className="mx-auto max-w-6xl">
        <header className="hof-rise text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[.48em] text-[#d5b875] sm:text-xs">Code Kootu presents</p>
          <div className="mx-auto mt-5 flex items-center justify-center gap-4 text-[#b9914b]/70">
            <span className="h-px w-12 bg-gradient-to-r from-transparent to-current sm:w-24" />
            <span className="text-lg">✦</span>
            <span className="h-px w-12 bg-gradient-to-l from-transparent to-current sm:w-24" />
          </div>
          <h1 className="mt-5 font-serif text-4xl font-medium tracking-[.08em] text-[#fff8e9] sm:text-6xl md:text-7xl">THE FINAL PODIUM</h1>
          <p className="mt-4 text-[10px] uppercase tracking-[.32em] text-white/45 sm:text-xs">Christmas Arcade · 2026</p>
          <p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-white/55 sm:text-base">Every run led to this moment. The challenge is over. These are the names that made it count.</p>
        </header>

        <section aria-label="First place champion" className="hof-rise relative mx-auto mt-16 max-w-4xl text-center" style={{ animationDelay: "180ms" }}>
          <div className="hof-glow pointer-events-none absolute left-1/2 top-1/2 h-72 w-[min(90vw,42rem)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(219,174,91,.19),rgba(174,40,45,.08)_42%,transparent_72%)] blur-2xl" />
          <div className="relative">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-[#d9b66e]/50 bg-gradient-to-br from-[#fff0b9]/20 via-[#9b6d2b]/15 to-transparent shadow-[0_0_70px_rgba(214,171,91,.22)]">
              <span className="text-4xl drop-shadow-[0_0_18px_rgba(255,216,133,.65)]">♛</span>
            </div>
            <p className="mt-7 text-[10px] font-bold uppercase tracking-[.55em] text-[#e7c77e] sm:text-xs">The 2026 Champion</p>
            {champion ? (
              <>
                <h2 className="mx-auto mt-5 max-w-full break-words font-serif text-5xl font-semibold leading-[1.04] tracking-tight text-transparent [background:linear-gradient(100deg,#fff4ce_0%,#e6c77f_30%,#fff9e8_52%,#b98b42_78%,#fff0bd_100%)] bg-clip-text drop-shadow-[0_8px_35px_rgba(205,161,78,.22)] sm:text-7xl md:text-8xl">{champion.name}</h2>
                <div className="mx-auto mt-8 inline-flex items-center gap-3 rounded-full border border-[#d5ae64]/35 bg-[#d4aa5c]/[.08] px-6 py-3 shadow-[0_0_45px_rgba(194,149,69,.10)]">
                  <span className="text-[#e7c77e]">✦</span>
                  <span className="font-mono text-lg font-semibold tabular-nums text-[#fff1c8] sm:text-2xl">{champion.score.toLocaleString("en-US")}</span>
                  <span className="text-[9px] uppercase tracking-[.28em] text-[#d8c08e]/65">points</span>
                </div>
              </>
            ) : (
              <p className="mt-8 font-serif text-3xl text-white/65">{unavailable ? "The final results are being prepared." : "The podium awaits."}</p>
            )}
            <p className="mt-7 text-[10px] uppercase tracking-[.3em] text-white/35">First place · Grand champion</p>
          </div>
        </section>

        <section aria-label="Second and third place" className="mx-auto mt-20 grid max-w-4xl gap-5 sm:grid-cols-2">
          <div className="hof-rise relative overflow-hidden rounded-2xl border border-[#b8c3d1]/20 bg-gradient-to-b from-[#b9c7d8]/[.10] to-white/[.025] px-6 py-8 text-center shadow-[0_20px_80px_rgba(0,0,0,.28)]" style={{ animationDelay: "360ms" }}>
            <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[#dce5f1]/65 to-transparent" />
            <span className="text-3xl text-[#d5deea]">Ⅱ</span>
            <p className="mt-3 text-[10px] font-bold uppercase tracking-[.4em] text-[#c5d0de]/70">Runner-up</p>
            <h3 className="mt-5 break-words font-serif text-3xl text-[#f0f2f5] sm:text-4xl">{runnerUp?.name ?? "—"}</h3>
            <p className="mt-4 font-mono text-xl tabular-nums text-[#d5deea]">{runnerUp ? runnerUp.score.toLocaleString("en-US") : "—"}</p>
            <p className="mt-2 text-[9px] uppercase tracking-[.25em] text-white/30">Second place</p>
          </div>
          <div className="hof-rise relative overflow-hidden rounded-2xl border border-[#b77b50]/20 bg-gradient-to-b from-[#a9653b]/[.11] to-white/[.025] px-6 py-8 text-center shadow-[0_20px_80px_rgba(0,0,0,.28)]" style={{ animationDelay: "520ms" }}>
            <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[#d99a70]/60 to-transparent" />
            <span className="text-3xl text-[#d99a70]">Ⅲ</span>
            <p className="mt-3 text-[10px] font-bold uppercase tracking-[.4em] text-[#d99a70]/75">Third place</p>
            <h3 className="mt-5 break-words font-serif text-3xl text-[#f0d7c8] sm:text-4xl">{third?.name ?? "—"}</h3>
            <p className="mt-4 font-mono text-xl tabular-nums text-[#d99a70]">{third ? third.score.toLocaleString("en-US") : "—"}</p>
            <p className="mt-2 text-[9px] uppercase tracking-[.25em] text-white/30">Third place</p>
          </div>
        </section>

        {unavailable && <p role="status" className="mt-8 text-center text-xs text-amber-200/70">The results could not be loaded right now. Please refresh in a moment.</p>}

        <footer className="mt-24 border-t border-white/10 pt-8 text-center">
          <p className="font-serif text-xl italic text-[#e7d4a8]/75 sm:text-2xl">The run ends. The legend remains.</p>
          <p className="mt-5 text-[9px] uppercase tracking-[.38em] text-white/30">With love · Team Code Kootu · Christmas 2026</p>
        </footer>
      </div>
    </main>
  );
}
