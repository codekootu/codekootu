"use client";

type Participant = { place: number; name: string; score: number };

export default function ChristmasHallOfFame({
  winners,
  unavailable = false,
}: {
  winners: Participant[];
  unavailable?: boolean;
}) {
  const champion = winners.find((player) => player.place === 1);
  const runnerUp = winners.find((player) => player.place === 2);
  const third = winners.find((player) => player.place === 3);
  const others = winners.filter((player) => player.place > 3);

  return (
    <main className="christmas-hof min-h-screen overflow-hidden bg-[#08090c] px-5 py-12 text-white sm:px-8 sm:py-16">
      <style>{`
        .christmas-hof { background: radial-gradient(ellipse at 50% 24%, rgba(119,30,39,.17), transparent 48%), linear-gradient(180deg,#090a0d 0%,#0c0c0e 58%,#08090c 100%); }
      `}</style>
      <div className="mx-auto max-w-6xl">
        <header className="text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[.42em] text-[#c7a66a] sm:text-xs">Code Kootu presents</p>
          <div className="mx-auto mt-5 flex items-center justify-center gap-4 text-[#b9914b]/70">
            <span className="h-px w-12 bg-gradient-to-r from-transparent to-current sm:w-24" />
            <span className="text-lg">✦</span>
            <span className="h-px w-12 bg-gradient-to-l from-transparent to-current sm:w-24" />
          </div>
          <h1 className="mt-5 font-serif text-4xl font-medium tracking-[.07em] text-[#fff8e9] sm:text-6xl md:text-7xl">THE FINAL PODIUM</h1>
          <p className="mt-4 text-[10px] uppercase tracking-[.3em] text-white/45 sm:text-xs">Christmas Arcade · 2026</p>
          <p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-white/55 sm:text-base">A celebration of every player who took part, and the champions who rose to the top.</p>
        </header>

        {champion ? (
          <section aria-label="First place champion" className="mx-auto mt-16 max-w-4xl border-y border-[#c7a66a]/30 py-12 text-center sm:py-16">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#d9b66e]/50 bg-[#b58a3b]/10">
              <span className="text-3xl text-[#e7c77e]">♛</span>
            </div>
            <p className="mt-7 text-[10px] font-bold uppercase tracking-[.5em] text-[#e7c77e] sm:text-xs">2026 Grand Champion</p>
            <h2 className="mx-auto mt-5 max-w-full break-words font-serif text-5xl font-semibold leading-tight tracking-tight text-[#f2d99d] sm:text-7xl md:text-8xl">{champion.name}</h2>
            <p className="mt-6 font-mono text-xl tabular-nums text-[#fff1c8] sm:text-2xl">{champion.score.toLocaleString("en-US")} <span className="text-xs uppercase tracking-[.2em] text-[#d8c08e]/65">points</span></p>
            <p className="mt-5 text-[10px] uppercase tracking-[.3em] text-white/40">First place</p>
          </section>
        ) : (
          <p className="mt-16 text-center text-white/60">{unavailable ? "The final results are temporarily unavailable." : "The podium awaits."}</p>
        )}

        <section aria-label="Second and third place" className="mx-auto mt-12 grid max-w-4xl gap-5 sm:grid-cols-2">
          <div className="border border-[#b8c3d1]/20 bg-white/[.035] px-6 py-8 text-center">
            <span className="text-2xl text-[#d5deea]">Ⅱ</span>
            <p className="mt-3 text-[10px] font-bold uppercase tracking-[.35em] text-[#c5d0de]/70">Runner-up</p>
            <h3 className="mt-5 break-words font-serif text-3xl text-[#f0f2f5] sm:text-4xl">{runnerUp?.name ?? "—"}</h3>
            <p className="mt-4 font-mono text-xl tabular-nums text-[#d5deea]">{runnerUp ? runnerUp.score.toLocaleString("en-US") : "—"}</p>
          </div>
          <div className="border border-[#b77b50]/20 bg-[#a9653b]/[.045] px-6 py-8 text-center">
            <span className="text-2xl text-[#d99a70]">Ⅲ</span>
            <p className="mt-3 text-[10px] font-bold uppercase tracking-[.35em] text-[#d99a70]/75">Third place</p>
            <h3 className="mt-5 break-words font-serif text-3xl text-[#f0d7c8] sm:text-4xl">{third?.name ?? "—"}</h3>
            <p className="mt-4 font-mono text-xl tabular-nums text-[#d99a70]">{third ? third.score.toLocaleString("en-US") : "—"}</p>
          </div>
        </section>

        <section aria-labelledby="all-players-heading" className="mx-auto mt-20 max-w-5xl">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-white/15 pb-5">
            <div>
              <p className="text-[10px] uppercase tracking-[.35em] text-[#c7a66a]">The full leaderboard</p>
              <h2 id="all-players-heading" className="mt-2 font-serif text-3xl text-white sm:text-4xl">Every player. Every run.</h2>
            </div>
            <p className="text-xs text-white/45">{winners.length} eligible participants</p>
          </div>
          {others.length ? (
            <div className="overflow-hidden border-y border-white/10">
              <div className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] gap-3 px-4 py-3 text-[9px] uppercase tracking-[.25em] text-white/35 sm:px-6">
                <span>Rank</span><span>Participant</span><span className="text-right">Score</span>
              </div>
              {others.map((player) => (
                <div key={player.place} className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-3 border-t border-white/[.07] px-4 py-4 sm:px-6">
                  <span className="font-mono text-sm tabular-nums text-white/40">{String(player.place).padStart(2, "0")}</span>
                  <span className="min-w-0 break-words text-sm font-medium text-white/85 sm:text-base">{player.name}</span>
                  <span className="text-right font-mono text-sm tabular-nums text-white/65 sm:text-base">{player.score.toLocaleString("en-US")}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-white/40">{winners.length ? "The top three are the complete eligible leaderboard." : "No eligible results are available."}</p>
          )}
        </section>

        {unavailable && <p role="status" className="mt-8 text-center text-xs text-amber-200/70">The results could not be loaded. Please refresh in a moment.</p>}
        <footer className="mt-24 border-t border-white/10 pt-8 text-center">
          <p className="font-serif text-xl italic text-[#e7d4a8]/75 sm:text-2xl">The run ends. The legend remains.</p>
          <p className="mt-5 text-[9px] uppercase tracking-[.35em] text-white/30">With love · Team Code Kootu · Christmas 2026</p>
        </footer>
      </div>
    </main>
  );
}
