export default function ChristmasGameLoading() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#08090C] px-6 text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-30" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.04) 1px, transparent 1px)', backgroundSize: '34px 34px' }} />
      <div className="relative z-10 flex w-full max-w-md flex-col items-center text-center">
        <div className="relative mb-8 flex h-24 w-24 items-center justify-center">
          <span className="absolute inset-0 animate-spin rounded-full border-2 border-white/10 border-t-[#FF2A3C]" />
          <span className="absolute inset-3 animate-ping rounded-full border border-[#FF2A3C]/30" />
          <span className="text-4xl">❄</span>
        </div>
        <p className="font-mono text-[10px] font-bold tracking-[0.35em] text-[#FF5362]">CODE KOOTU · CHRISTMAS ARCADE</p>
        <h1 className="mt-4 text-3xl font-black tracking-tight">PREPARING YOUR RUN</h1>
        <p className="mt-3 text-xs font-mono tracking-widest text-white/45">LOADING THE WINTER WORLD…</p>
        <div className="mt-8 h-1 w-56 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-1/3 animate-[christmas-loading_1.25s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-[#B91C32] to-[#FF5362]" />
        </div>
      </div>
      <style>{`@keyframes christmas-loading { 0% { transform: translateX(-120%); } 100% { transform: translateX(420%); } }`}</style>
    </main>
  );
}
