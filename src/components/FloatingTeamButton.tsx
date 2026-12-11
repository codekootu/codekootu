'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Users, Rocket } from 'lucide-react';

export default function FloatingTeamButton() {
  const pathname = usePathname();

  // Hide on /members, the /team workbench routes and the Christmas game
  if (pathname === '/members' || pathname?.startsWith('/team') || pathname?.startsWith('/christmas-game')) return null;

  const base =
    'flex items-center gap-3 bg-[#0a0e12]/90 border border-[#dfe7e0]/20 px-5 py-3 rounded-full text-[#dfe7e0] text-[11px] font-medium tracking-[0.15em] uppercase backdrop-blur-md shadow-2xl shadow-black/50 transition-all duration-500 hover:border-[#e0231c] hover:bg-[#e0231c]/10 hover:text-[#e0231c] hover:-translate-y-1';

  return (
    <div className="fixed bottom-8 right-8 z-[99999] flex flex-col items-end gap-3">
      {!pathname?.startsWith('/projects') && (
        <Link href="/projects" className={base}>
          <Rocket className="w-4 h-4" />
          Projects
        </Link>
      )}
      <Link href="/members" className={base}>
        <Users className="w-4 h-4" />
        Meet the Team
      </Link>
    </div>
  );
}
