'use client';

import { useEffect, useState } from 'react';

type Row = { place: number; name: string; score: number };

export default function PublicChristmasLeaderboard({ initialRows, initialTotal }: { initialRows: Row[]; initialTotal: number }) {
  const [intro, setIntro] = useState(true);
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setIntro(false), reduced ? 350 : 2450);
    return () => window.clearTimeout(timer);
  }, []);
  const [rows, setRows] = useState(initialRows);
  const [total, setTotal] = useState(initialTotal);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [hasMore, setHasMore] = useState(initialRows.length < initialTotal);
  const podium = rows.slice(0, 3);
  const podiumOrder = [podium[1], podium[0], podium[2]].filter(Boolean) as Row[];
  const podiumStyle = [
    'min-h-[190px] sm:min-h-[230px] border-white/15',
    'min-h-[235px] sm:min-h-[285px] border-[#D6AD58]/60 shadow-[0_0_70px_rgba(214,173,88,.13)]',
    'min-h-[175px] sm:min-h-[215px] border-[#B87950]/50',
  ];
  const medals = ['Ⅱ', 'Ⅰ', 'Ⅲ'];

  async function loadMore() {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch(`/api/christmas/leaderboard?limit=25&offset=${rows.length}`, { cache: 'no-store' });
      if (!res.ok) throw new Error('Could not load leaderboard');
      const data = await res.json();
      const incoming = (data.rows ?? []) as Row[];
      setRows(current => {
        const known = new Set(current.map(row => row.place));
        return [...current, ...incoming.filter(row => !known.has(row.place))];
      });
      setTotal(Number(data.total ?? total));
      setHasMore(Boolean(data.hasMore));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative">
      {intro && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#050507] animate-[lb-curtain_2.45s_ease_forwards]" aria-hidden="true">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_55%,rgba(201,30,58,.24),transparent_48%)]" />
          <div className="lb-sweep absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          <div className="relative text-center">
            <p className="font-mono text-[9px] tracking-[.55em] text-[#ff7180] animate-[lb-rise_.65s_ease_.2s_both]">THE WINTER RUN · FINAL STANDINGS</p>
            <h2 className="mt-4 text-3xl font-black tracking-[.18em] text-white sm:text-5xl animate-[lb-rise_.8s_cubic-bezier(.16,1,.3,1)_.45s_both]">THE PODIUM</h2>
            <div className="mx-auto mt-6 h-px w-40 bg-gradient-to-r from-transparent via-[#ff5362] to-transparent animate-[lb-line_.9s_ease_.7s_both]" />
          </div>
        </div>
      )}

      <div aria-hidden className="pointer-events-none absolute -top-20 left-1/2 h-80 w-[min(900px,120vw)] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(201,30,58,.18),transparent_68%)]" />
      {podium.length > 0 && (
        <section aria-label="Top three players" className="relative mx-auto grid max-w-4xl grid-cols-3 items-end gap-2 sm:gap-5">
          {podiumOrder.map((row, index) => (
            <article key={row.place} className={`relative flex flex-col items-center justify-end overflow-hidden rounded-t-2xl rounded-b-md border bg-gradient-to-b from-[#1b171a] to-[#0e0e11] px-2 pb-5 pt-7 text-center transition duration-700 animate-[fade-in-up_.7s_ease-out_both] ${podiumStyle[index]}`} style={{ animationDelay: `${index * 120}ms` }}>
              <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(ellipse_at_top,rgba(255,83,98,.15),transparent_75%)]" />
              <div className={`relative flex h-12 w-12 items-center justify-center rounded-full border text-xl font-black shadow-[0_0_30px_rgba(255,255,255,.06)] sm:h-16 sm:w-16 sm:text-2xl ${row.place === 1 ? 'border-[#D6AD58]/70 bg-[#D6AD58]/10 text-[#F5D98D]' : row.place === 2 ? 'border-white/25 bg-white/5 text-white/75' : 'border-[#B87950]/60 bg-[#B87950]/10 text-[#D49A72]'}`}>
                {medals[index]}
              </div>
              <p className="relative mt-4 font-mono text-[8px] tracking-[.22em] text-white/40 sm:text-[10px]">RANK {String(row.place).padStart(2, '0')}</p>
              <h2 className="relative mt-2 w-full truncate text-xs font-black sm:text-lg">{row.name}</h2>
              <p className={`relative mt-3 font-mono text-lg font-black tabular-nums sm:text-3xl ${row.place === 1 ? 'text-[#F5D98D]' : 'text-white'}`}>{row.score.toLocaleString()}</p>
              <p className="relative mt-1 text-[7px] font-mono tracking-[.2em] text-white/30 sm:text-[9px]">BEST VERIFIED RUN</p>
            </article>
          ))}
        </section>
      )}
      {rows.length === 0 && <p className="relative border border-white/10 bg-[#151518] p-8 text-center text-sm text-white/55">No eligible scores are currently available.</p>}

      <section className="relative mt-10 overflow-hidden rounded-2xl border border-white/10 bg-[#101014]/95 shadow-[0_25px_90px_rgba(0,0,0,.35)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-5 sm:px-7">
          <div>
            <p className="font-mono text-[9px] tracking-[.28em] text-[#FF5362]">THE FIELD</p>
            <h2 className="mt-1 text-sm font-black tracking-[.16em] sm:text-base">FULL RANKINGS</h2>
          </div>
          <span className="font-mono text-[10px] tabular-nums text-white/45">{total.toLocaleString()} ELIGIBLE PLAYERS</span>
        </div>
        <div className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] gap-3 border-b border-white/[.06] bg-white/[.025] px-4 py-3 font-mono text-[8px] tracking-[.2em] text-white/35 sm:px-7">
          <span>RANK</span><span>PLAYER</span><span className="text-right">SCORE</span>
        </div>
        <ol className="divide-y divide-white/[.055]">
          {rows.slice(3).map(row => (
            <li key={row.place} className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 transition-colors hover:bg-white/[.035] sm:px-7">
              <span className="font-mono text-xs tabular-nums text-white/35">#{String(row.place).padStart(2, '0')}</span>
              <span className="truncate text-xs font-semibold text-white/85 sm:text-sm">{row.name}</span>
              <span className="font-mono text-xs font-bold tabular-nums text-[#FF5362]">{row.score.toLocaleString()}</span>
            </li>
          ))}
        </ol>
        {rows.length <= 3 && rows.length > 0 && <p className="px-5 py-5 text-center text-xs text-white/35">The podium is complete. More players will appear here as they qualify.</p>}
        {hasMore && (
          <div className="border-t border-white/10 p-5 text-center">
            <button type="button" onClick={loadMore} disabled={loading} className="border border-[#FF5362]/60 bg-[#C91E3A]/10 px-7 py-3 font-mono text-[10px] font-bold tracking-[.2em] text-white transition hover:bg-[#C91E3A] disabled:opacity-50">
              {loading ? <span className="inline-flex items-center gap-2"><span className="h-3 w-3 animate-spin rounded-full border border-white/30 border-t-white" /> LOADING RANKINGS…</span> : 'LOAD MORE PLAYERS'}
            </button>
            {error && <p role="alert" className="mt-3 text-center text-xs text-[#FF9AA4]">Could not load more rankings. Please try again.</p>}
          </div>
        )}
      </section>
      <style jsx>{`
        @keyframes fade-in-up { from { opacity: 0; transform: translateY(34px) scale(.96); filter:blur(8px); } to { opacity: 1; transform: translateY(0) scale(1); filter:blur(0); } }
        @keyframes lb-curtain { 0%,72% { opacity:1; visibility:visible; } 100% { opacity:0; visibility:hidden; } }
        @keyframes lb-rise { from { opacity:0; transform:translateY(24px); filter:blur(8px); } to { opacity:1; transform:translateY(0); filter:blur(0); } }
        @keyframes lb-line { from { transform:scaleX(0); opacity:0; } to { transform:scaleX(1); opacity:1; } }
        .lb-sweep { animation:lb-sweep 1.1s ease-in-out .5s both; transform:translateX(-180%) skewX(-18deg); }
        @keyframes lb-sweep { to { transform:translateX(420%) skewX(-18deg); } }
        @media(prefers-reduced-motion:reduce) { .lb-sweep { display:none; } }
      `}</style>
    </div>
  );
}
