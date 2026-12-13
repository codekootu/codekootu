'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Snowflake, TreePine } from 'lucide-react';

export default function ChristmasGameButton() {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  useEffect(() => { const t = window.setTimeout(() => setReady(true), 1250); return () => window.clearTimeout(t); }, []);
  if (pathname !== '/' || !ready) return null;
  return <Link href="/christmas-game" aria-label="Code Kootu Christmas special — opening December 18" className="group fixed bottom-4 left-4 z-[9998] inline-flex items-center gap-2 rounded-full border border-amber-100/20 bg-[#0c140f]/80 px-3 py-2 text-[9px] font-medium uppercase tracking-[.16em] text-amber-50/70 shadow-lg shadow-black/20 backdrop-blur-md transition hover:border-amber-100/45 hover:text-amber-50 sm:bottom-6 sm:left-6"><span className="relative grid h-6 w-6 place-items-center rounded-full bg-emerald-950/80 text-amber-100/80"><TreePine className="h-3.5 w-3.5"/><Snowflake className="absolute -right-1 -top-1 h-2.5 w-2.5 text-amber-100/60"/></span><span>Christmas special <span className="text-amber-200/50">· Dec 18</span></span></Link>;
}
