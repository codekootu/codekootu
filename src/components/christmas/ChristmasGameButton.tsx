'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useRef } from 'react';
import { Snowflake, TreePine } from 'lucide-react';

const COLORS = ['#EF4444', '#DC2626', '#FFFFFF', '#FACC15', '#22C55E', '#38BDF8'];
const GO_AT_MS = 800; // navigate while the effect is at its peak…
const TOTAL_MS = 1900; // …and let it finish playing over the game page (the button lives in the root layout)

interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rot: number;
  vr: number;
  star: boolean;
}

/** Confetti + shockwave + "HO HO HO!" burst on a throw-away full-screen canvas. */
function celebrate(originX: number, originY: number) {
  const canvas = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    width: w + 'px',
    height: h + 'px',
    pointerEvents: 'none',
    zIndex: '2147483000',
  });
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const pieces: Piece[] = [];
  for (let i = 0; i < 150; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 4 + Math.random() * 13;
    pieces.push({
      x: originX,
      y: originY,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 4, // slight upward bias
      size: 4 + Math.random() * 6,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      rot: Math.random() * 6.28,
      vr: (Math.random() - 0.5) * 0.4,
      star: Math.random() < 0.2,
    });
  }

  const start = performance.now();
  const frame = (now: number) => {
    const t = now - start;
    if (t > TOTAL_MS) {
      canvas.remove();
      return;
    }
    ctx.clearRect(0, 0, w, h);

    // red wash that swells toward the redirect, then melts away
    const wash = t < GO_AT_MS ? (t / GO_AT_MS) * 0.35 : Math.max(0, 0.35 * (1 - (t - GO_AT_MS) / (TOTAL_MS - GO_AT_MS)));
    const g = ctx.createRadialGradient(originX, originY, 0, originX, originY, Math.max(w, h) * 0.9);
    g.addColorStop(0, `rgba(239,68,68,${wash})`);
    g.addColorStop(1, 'rgba(239,68,68,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // shockwave rings
    for (let k = 0; k < 2; k++) {
      const rt = (t - k * 140) / 700;
      if (rt > 0 && rt < 1) {
        ctx.beginPath();
        ctx.arc(originX, originY, rt * 340, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255,255,255,${(1 - rt) * 0.7})`;
        ctx.lineWidth = 3 - k;
        ctx.shadowColor = '#EF4444';
        ctx.shadowBlur = 18;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }

    // confetti
    for (const p of pieces) {
      p.vy += 0.32;
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      const life = 1 - t / TOTAL_MS;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, life * 1.6));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 10;
      if (p.star) {
        const s = p.size;
        ctx.fillRect(-s / 2, -1, s, 2);
        ctx.fillRect(-1, -s / 2, 2, s);
      } else {
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      }
      ctx.restore();
    }

    // "HO HO HO!" floats up out of the button
    if (t < 1500) {
      const a = t < 150 ? t / 150 : t > 1100 ? 1 - (t - 1100) / 400 : 1;
      ctx.save();
      ctx.globalAlpha = Math.max(0, a);
      ctx.textAlign = 'left';
      ctx.font = 'bold 30px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = '#EF4444';
      ctx.shadowBlur = 22;
      ctx.fillText('HO HO HO!', Math.max(12, originX - 80), originY - 50 - t * 0.06);
      ctx.restore();
    }

    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/**
 * Floating call-to-action — shown ONLY on the home page ("/").
 * Clicking plays a confetti burst, then navigates to /christmas-game.
 */
export default function ChristmasGameButton() {
  const pathname = usePathname();
  const router = useRouter();
  const busy = useRef(false);

  if (pathname !== '/') return null;

  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // let new-tab / modified clicks behave like a normal link
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    e.preventDefault();
    if (busy.current) return;
    busy.current = true;

    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    celebrate(r.left + r.width / 2, r.top + r.height / 2);
    // little hop + glow on the button itself
    el.animate(
      [
        { transform: 'translateY(0) scale(1)' },
        { transform: 'translateY(-14px) scale(1.12)', offset: 0.35 },
        { transform: 'translateY(0) scale(0.96)', offset: 0.7 },
        { transform: 'translateY(0) scale(1)' },
      ],
      { duration: 600, easing: 'ease-out' },
    );
    window.setTimeout(() => {
      router.push('/christmas-game');
      busy.current = false;
    }, GO_AT_MS);
  };

  return (
    <Link
      href="/christmas-game"
      onClick={onClick}
      aria-label="Play Santa Tree Jump — Code Kootu Christmas Edition"
      className="group fixed bottom-4 left-4 sm:bottom-8 sm:left-8 z-[99998] flex items-center gap-3 bg-black border border-white/25 pl-4 pr-5 py-3 text-white text-[11px] font-bold tracking-[0.15em] uppercase shadow-[0_0_0_1px_#000,0_10px_40px_rgba(239,68,68,0.35)] transition-all duration-300 hover:border-[#EF4444] hover:-translate-y-1 hover:shadow-[0_0_0_1px_#000,0_14px_50px_rgba(239,68,68,0.6)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EF4444]"
      style={{
        backgroundImage:
          'linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
        backgroundSize: '8px 8px',
      }}
    >
      {/* pixel accent, echoing the logo's red square */}
      <span aria-hidden className="absolute -top-1.5 -right-1.5 h-3 w-3 bg-[#EF4444] motion-safe:animate-pulse" />
      <span aria-hidden className="absolute -bottom-1 -left-1 h-2 w-2 bg-white/80" />

      <span className="relative flex h-8 w-8 items-center justify-center bg-[#DC2626] text-white">
        <TreePine className="h-4 w-4" />
        <Snowflake className="absolute -top-1 -right-1 h-3 w-3 text-white motion-safe:animate-[spin_6s_linear_infinite]" />
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-[9px] font-medium tracking-[0.25em] text-[#EF4444]">Christmas Edition</span>
        <span>
          <span className="sm:hidden">Santa Jump</span>
          <span className="hidden sm:inline">Play Santa Tree Jump</span>
        </span>
      </span>
    </Link>
  );
}
