'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';

type Kind = 'snow' | 'petals' | 'hearts' | 'stars' | 'diyas' | 'fireworks' | 'leaves';
interface Festival { key: string; name: string; emoji: string; color: string; kind: Kind }

// One festival per month, repeats EVERY year automatically.
function getActiveFestival(d = new Date()): Festival | null {
  const m = d.getMonth() + 1;
  const day = d.getDate();
  switch (m) {
    case 12: return { key: 'christmas', name: 'Christmas', emoji: '🎄', color: '#e0231c', kind: 'snow' };
    case 1:  return day <= 20 ? { key: 'newyear', name: 'New Year', emoji: '🎆', color: '#f1c40f', kind: 'fireworks' } : null;
    case 2:  return { key: 'valentine', name: "Valentine's", emoji: '💖', color: '#e91e63', kind: 'hearts' };
    case 3:  return { key: 'holi', name: 'Holi', emoji: '🌈', color: '#9b59b6', kind: 'petals' };
    case 4:  return { key: 'vishu', name: 'Vishu', emoji: '🌼', color: '#f5b301', kind: 'petals' };
    case 8:  return { key: 'independence', name: 'Independence Day', emoji: '🇮🇳', color: '#ff9933', kind: 'stars' };
    case 9:  return { key: 'onam', name: 'Onam', emoji: '🌺', color: '#27ae60', kind: 'petals' };
    case 10: return { key: 'navratri', name: 'Navratri', emoji: '🪔', color: '#e67e22', kind: 'diyas' };
    case 11: return { key: 'diwali', name: 'Diwali', emoji: '🪔', color: '#f39c12', kind: 'diyas' };
    default: return null;
  }
}

interface P {
  x: number; y: number; vx: number; vy: number; size: number; opacity: number;
  rot: number; rotSpeed: number; color: string; life?: number; maxLife?: number; red?: boolean;
}

export default function SeasonalEasterEggs() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [festival, setFestival] = useState<Festival | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [reduced, setReduced] = useState(false);

  // Per festival AND year so the toggle resets each season
  const storageKey = festival ? `ck-festive-${festival.key}-${new Date().getFullYear()}` : '';

  useEffect(() => {
    const f = getActiveFestival();
    setFestival(f);
    setReduced(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
    if (f) {
      try {
        if (localStorage.getItem(`ck-festive-${f.key}-${new Date().getFullYear()}`) === 'off') setEnabled(false);
      } catch { /* storage blocked — ignore */ }
    }
  }, []);

  const toggle = useCallback(() => {
    setEnabled((prev) => {
      const next = !prev;
      try { if (storageKey) localStorage.setItem(storageKey, next ? 'on' : 'off'); } catch { /* ignore */ }
      return next;
    });
  }, [storageKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !festival) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (!enabled || reduced) { ctx.clearRect(0, 0, canvas.width, canvas.height); return; }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = window.innerWidth, h = window.innerHeight;
    const size = () => {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    window.addEventListener('resize', size);

    const kind = festival.kind;
    const mobile = w < 640;
    const MAX = (kind === 'fireworks' ? 140 : 110) * (mobile ? 0.5 : 1);
    const r = Math.random;
    const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];

    const spawn = (): P => {
      const base = { rot: r() * 6.28, rotSpeed: (r() - 0.5) * 0.06 };
      switch (kind) {
        case 'snow': {
          const red = r() < 0.12; // red flakes here and there
          return { ...base, x: r() * w, y: -10, vx: (r() - 0.5) * 0.8, vy: 0.6 + r() * 1.4,
            size: red ? 2.5 + r() * 2.5 : 1.5 + r() * 3.5, opacity: 0.4 + r() * 0.5,
            color: red ? '#ff3b30' : '#ffffff', red };
        }
        case 'hearts':
          return { ...base, x: r() * w, y: h + 15, vx: (r() - 0.5), vy: -(0.6 + r() * 1.6),
            size: 6 + r() * 10, opacity: 0.3 + r() * 0.5, color: pick(['#e91e63', '#ff80ab', '#f06292']) };
        case 'petals':
          return { ...base, x: r() * w, y: -15, vx: (r() - 0.5) * 1.6, vy: 0.8 + r() * 1.6,
            size: 4 + r() * 6, opacity: 0.4 + r() * 0.5,
            color: pick(['#e91e63', '#ff9800', '#4caf50', '#2196f3', '#ffeb3b', '#9c27b0']) };
        case 'fireworks': {
          const cx = r() * w, cy = r() * h * 0.55, hue = Math.floor(r() * 360);
          const a = r() * 6.28, s = 1 + r() * 3;
          return { ...base, x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, size: 1 + r() * 2,
            opacity: 1, color: `hsl(${hue},100%,60%)`, life: 50 + r() * 40, maxLife: 90 };
        }
        default: // stars / diyas
          return { ...base, x: r() * w, y: -10, vx: (r() - 0.5), vy: 0.6 + r() * 1.2,
            size: 3 + r() * 5, opacity: 0.4 + r() * 0.5,
            color: pick(kind === 'diyas' ? ['#f39c12', '#e67e22', '#ffcc33'] : ['#ff9933', '#ffffff', '#138808']) };
      }
    };

    const star = (x: number, y: number, rad: number, rot: number) => {
      ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rr = i % 2 ? rad * 0.4 : rad, a = (i * Math.PI) / 5 - Math.PI / 2;
        ctx[i ? 'lineTo' : 'moveTo'](rr * Math.cos(a), rr * Math.sin(a));
      }
      ctx.closePath(); ctx.fill();
    };

    let particles: P[] = [], frame = 0, raf = 0;
    const loop = () => {
      ctx.clearRect(0, 0, w, h);
      frame++;
      if (particles.length < MAX && frame % 2 === 0) {
        const n = kind === 'fireworks' ? 6 : 1 + (r() > 0.6 ? 1 : 0);
        for (let i = 0; i < n; i++) particles.push(spawn());
      }
      particles = particles.filter((p) => {
        p.x += p.vx; p.y += p.vy; p.rot += p.rotSpeed;
        if (kind === 'snow') p.vx += Math.sin(frame * 0.02 + p.y * 0.01) * 0.015;
        if (kind === 'fireworks') p.vy += 0.03;
        if (p.life !== undefined) { p.life--; p.opacity = Math.max(0, p.life / (p.maxLife || 90)); if (p.life <= 0) return false; }
        if (kind === 'hearts' ? p.y < -30 : p.y > h + 30) return false;
        if (p.x < -40 || p.x > w + 40) return false;

        ctx.save(); ctx.globalAlpha = p.opacity; ctx.fillStyle = p.color;
        if (kind === 'snow' || kind === 'fireworks') {
          ctx.shadowBlur = p.red ? 8 : 5; ctx.shadowColor = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.28); ctx.fill();
        } else if (kind === 'petals') {
          ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size / 2, 0, 0, 6.28); ctx.fill();
        } else if (kind === 'hearts') {
          ctx.translate(p.x, p.y); ctx.scale(p.size / 15, p.size / 15); ctx.beginPath();
          ctx.moveTo(0, -4); ctx.bezierCurveTo(0, -8, -8, -8, -8, -2); ctx.bezierCurveTo(-8, 4, 0, 10, 0, 14);
          ctx.bezierCurveTo(0, 10, 8, 4, 8, -2); ctx.bezierCurveTo(8, -8, 0, -8, 0, -4); ctx.fill();
        } else { ctx.shadowBlur = 8; ctx.shadowColor = p.color; star(p.x, p.y, p.size, p.rot); }
        ctx.restore();
        return true;
      });
      raf = requestAnimationFrame(loop);
    };

    // Pause when tab hidden to save battery
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(loop); };
    document.addEventListener('visibilitychange', vis);
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', size);
      document.removeEventListener('visibilitychange', vis);
      ctx.clearRect(0, 0, w, h);
    };
  }, [festival, enabled, reduced]);

  if (!festival) return null;

  return (
    <>
      <canvas ref={canvasRef} aria-hidden="true" className="fixed inset-0 pointer-events-none" style={{ zIndex: 9990 }} />
      <button
        onClick={toggle}
        aria-pressed={enabled}
        aria-label={`${enabled ? 'Turn off' : 'Turn on'} ${festival.name} effects`}
        title={`${festival.name} effects: ${enabled ? 'on' : 'off'}`}
        className="fixed bottom-6 left-6 flex items-center gap-2 px-3 py-2 rounded-full text-[11px] font-mono backdrop-blur-md transition-all"
        style={{
          zIndex: 99990,
          background: 'rgba(10,14,18,0.85)',
          border: `1px solid ${festival.color}55`,
          color: enabled ? festival.color : '#78837c',
          boxShadow: enabled ? `0 0 14px ${festival.color}33` : 'none',
        }}
      >
        <span>{festival.emoji}</span>
        <span>{enabled ? 'ON' : 'OFF'}</span>
      </button>
    </>
  );
}
