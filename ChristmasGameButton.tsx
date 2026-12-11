'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Snowflake, TreePine } from 'lucide-react';

/**
 * Fixed call-to-action (bottom-left, every page except the game itself). A plain <Link>: signed-in players land
 * straight in the game, signed-out visitors land on the game's sign-in gate.
 */
export default function ChristmasGameButton() {
  const pathname = usePathname();
  // Already on the game page — no need to link to it
  if (pathname?.startsWith('/christmas-game')) return null;

  return (
    <Link
      href="/christmas-game"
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
