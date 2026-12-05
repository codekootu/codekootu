'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Rocket, ChevronRight, Github, ExternalLink, Sparkles, ArrowUpRight } from 'lucide-react';
import { PublicProject, STATUS_LABEL, WING_COLOR, safeUrl } from '@/lib/projects';

// Pinned first project: the official website itself.
const FEATURED = {
  title: 'Code Kootu Official Website',
  description:
    'The collective’s home on the web: landing page, contributor portal for idea submission and tracking, team workbench, live public project showcase, and seasonal festive experiences.',
  tech: ['Next.js 14', 'React 18', 'TypeScript', 'Tailwind CSS', 'Supabase', 'Framer Motion'],
  repo: 'https://github.com/codekootu/codekootu',
};

export default function ProjectsPage() {
  const supabase = useRef(createClient()).current;
  const [projects, setProjects] = useState<PublicProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [wing, setWing] = useState('All');
  const [status, setStatus] = useState('All');
  const [updated, setUpdated] = useState(new Date());

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('public_projects')
      .select('id,idea_id,title,description,wing,category,idea_status,github_url,demo_url,tech_stack,credits,generated_at,approved_at,updated_at,is_visible')
      .order('approved_at', { ascending: false });
    if (data) { setProjects(data as PublicProject[]); setUpdated(new Date()); }
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
    // Realtime: any insert/update triggers a refetch. RLS decides what anon may see.
    const ch = supabase
      .channel('public-projects-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'public_projects' }, () => load())
      .subscribe();
    // Fallback: Realtime can't announce a row that just became hidden (e.g. Rejected), so re-sync too.
    const poll = setInterval(load, 30000);
    const onFocus = () => load();
    window.addEventListener('focus', onFocus);
    return () => { supabase.removeChannel(ch); clearInterval(poll); window.removeEventListener('focus', onFocus); };
  }, [supabase, load]);

  const wings = ['All', ...Array.from(new Set(projects.map((p) => p.wing).filter(Boolean) as string[]))];
  const statuses = ['All', 'Approved', 'Building', 'QA', 'Deployed'];
  const shown = projects.filter((p) => (wing === 'All' || p.wing === wing) && (status === 'All' || p.idea_status === status));
  const count = (s: string) => projects.filter((p) => p.idea_status === s).length;

  return (
    <div className="min-h-screen bg-[#05070a] text-[#dfe7e0]">
      <div className="fixed inset-0 opacity-[0.025] pointer-events-none"
        style={{ backgroundImage: 'linear-gradient(#dfe7e0 1px, transparent 1px), linear-gradient(90deg, #dfe7e0 1px, transparent 1px)', backgroundSize: '60px 60px' }} />

      <header className="sticky top-0 z-20 border-b border-[#dfe7e0]/10 bg-[#05070a]/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="text-[#78837c] hover:text-[#dfe7e0] text-sm font-mono">← HOME</Link>
            <div className="w-px h-4 bg-[#dfe7e0]/20" />
            <div className="flex items-center gap-2"><Rocket className="w-4 h-4 text-[#e0231c]" /><span className="text-sm font-mono">PROJECTS</span></div>
          </div>
          <div className="flex items-center gap-2 text-[10px] font-mono text-[#78837c]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e] animate-pulse" />
            Live · {updated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-6 py-12">
        <div className="mb-10">
          <div className="text-[11px] font-mono text-[#e0231c] tracking-widest mb-3 uppercase">Code Kootu / Projects</div>
          <h1 className="text-4xl md:text-5xl font-light mb-4 leading-tight">What we’re<br /><span className="text-[#e0231c]">building.</span></h1>
          <p className="text-[#78837c] max-w-xl leading-relaxed">
            Every project here began as an idea, was reviewed by the collective, and approved. Status updates appear live.
          </p>
        </div>

        {/* Pinned: the website */}
        <div className="mb-10 rounded-xl border border-[#e0231c]/30 bg-[#e0231c]/5 p-6">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-[#e0231c]/40 text-[#e0231c]">PROJECT #1</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-[#22c55e]/40 text-[#22c55e]">Live</span>
          </div>
          <h2 className="text-xl font-light mb-2">{FEATURED.title}</h2>
          <p className="text-sm text-[#78837c] mb-4 max-w-2xl">{FEATURED.description}</p>
          <div className="flex flex-wrap gap-1 mb-4">
            {FEATURED.tech.map((t) => <span key={t} className="text-[10px] px-2 py-0.5 rounded bg-[#dfe7e0]/10 text-[#78837c] font-mono">{t}</span>)}
          </div>
          <a href={FEATURED.repo} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-mono text-[#dfe7e0] hover:text-[#e0231c]">
            <Github className="w-3 h-3" /> Repository
          </a>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[['Total', projects.length, '#dfe7e0'], ['Greenlit', count('Approved'), '#2dd4bf'], ['Building', count('Building') + count('QA'), '#f59e0b'], ['Live', count('Deployed'), '#22c55e']].map(([l, v, c]) => (
            <div key={l as string} className="border border-[#dfe7e0]/10 rounded-lg p-4 bg-[#0a0e12]/60">
              <div className="text-2xl font-light" style={{ color: c as string }}>{v}</div>
              <div className="text-[11px] font-mono text-[#78837c]">{l}</div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
          {wings.map((w) => (
            <button key={w} onClick={() => setWing(w)} className="text-xs font-mono px-3 py-1.5 rounded-full border"
              style={{ borderColor: wing === w ? '#e0231c' : 'rgba(223,231,224,.12)', color: wing === w ? '#e0231c' : '#78837c', background: wing === w ? '#e0231c11' : 'transparent' }}>{w}</button>
          ))}
          <span className="w-px bg-[#dfe7e0]/10 mx-1" />
          {statuses.map((s) => (
            <button key={s} onClick={() => setStatus(s)} className="text-xs font-mono px-3 py-1.5 rounded-full border"
              style={{ borderColor: status === s ? '#2dd4bf' : 'rgba(223,231,224,.12)', color: status === s ? '#2dd4bf' : '#78837c', background: status === s ? '#2dd4bf11' : 'transparent' }}>
              {STATUS_LABEL[s]?.label ?? s}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => <div key={i} className="h-48 rounded-xl border border-[#dfe7e0]/10 bg-[#0a0e12]/60 animate-pulse" />)}
          </div>
        ) : shown.length === 0 ? (
          <div className="text-center py-20 text-[#78837c] font-mono text-sm">
            <Sparkles className="w-8 h-8 mx-auto mb-3 opacity-40" />
            {projects.length === 0 ? 'No approved ideas yet — approved ideas appear here automatically.' : 'No projects match these filters.'}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {shown.map((p) => {
              const color = WING_COLOR[p.wing ?? ''] ?? '#dfe7e0';
              const st = STATUS_LABEL[p.idea_status] ?? { label: p.idea_status, color: '#94a3b8' };
              const gh = safeUrl(p.github_url), demo = safeUrl(p.demo_url);
              return (
                <div key={p.id} className="group relative rounded-xl border bg-[#0a0e12]/80 overflow-hidden transition-colors" style={{ borderColor: `${color}25` }}>
                  <div className="absolute top-0 inset-x-0 h-[2px] opacity-60 group-hover:opacity-100" style={{ background: `linear-gradient(90deg,transparent,${color},transparent)` }} />
                  <div className="p-6">
                    <div className="flex flex-wrap gap-2 mb-4">
                      {p.wing && <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border" style={{ color, borderColor: `${color}44` }}>{p.wing}</span>}
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border" style={{ color: st.color, borderColor: `${st.color}44`, background: `${st.color}11` }}>{st.label}</span>
                      {p.generated_at && <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-[#dfe7e0]/20 text-[#78837c]">Prototype</span>}
                    </div>
                    <h3 className="text-lg font-light mb-2">{p.title}</h3>
                    <p className="text-sm text-[#78837c] leading-relaxed mb-4 line-clamp-3">{p.description}</p>
                    {p.tech_stack?.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-4">
                        {p.tech_stack.slice(0, 4).map((t) => <span key={t} className="text-[10px] px-2 py-0.5 rounded bg-[#dfe7e0]/10 text-[#78837c] font-mono">{t}</span>)}
                      </div>
                    )}
                    <div className="flex items-center gap-4 pt-3 border-t border-[#dfe7e0]/10 text-xs font-mono">
                      <Link href={`/projects/${p.id}`} className="flex items-center gap-1" style={{ color }}>Details <ChevronRight className="w-3 h-3" /></Link>
                      {gh && <a href={gh} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#78837c] hover:text-[#dfe7e0]"><Github className="w-3 h-3" />Repo</a>}
                      {demo && <a href={demo} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#78837c] hover:text-[#dfe7e0]"><ExternalLink className="w-3 h-3" />Demo</a>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-16 border border-[#e0231c]/20 rounded-xl p-8 bg-[#e0231c]/5 text-center">
          <h3 className="text-lg font-light mb-2">Have an idea?</h3>
          <p className="text-sm text-[#78837c] mb-4">Submit it through the portal. If the collective approves it, it shows up right here.</p>
          <Link href="/portal/submit" className="inline-flex items-center gap-2 text-sm font-mono text-[#e0231c] border border-[#e0231c]/30 px-4 py-2 rounded-full hover:bg-[#e0231c]/10">
            Submit Idea <ArrowUpRight className="w-3 h-3" />
          </Link>
        </div>
      </main>
    </div>
  );
}
