'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { ArrowLeft, Github, ExternalLink, FileText, Monitor, AlertTriangle } from 'lucide-react';
import { PublicProject, STATUS_LABEL, WING_COLOR, safeUrl, wrapPrototype } from '@/lib/projects';

// Tiny markdown renderer — builds React elements only (never innerHTML), so it's XSS-safe.
function Markdown({ text }: { text: string }) {
  return (
    <div>
      {text.split('\n').map((line, i) => {
        const clean = line.replace(/\*\*(.*?)\*\*/g, '$1');
        if (line.startsWith('### ')) return <h4 key={i} className="text-sm text-[#dfe7e0] mt-4 mb-1">{clean.slice(4)}</h4>;
        if (line.startsWith('## ')) return <h3 key={i} className="text-xs font-mono text-[#2dd4bf] uppercase tracking-wider mt-6 mb-2">{clean.slice(3)}</h3>;
        if (line.startsWith('# ')) return <h2 key={i} className="text-lg font-light mt-6 mb-2">{clean.slice(2)}</h2>;
        if (/^[-*] /.test(line)) return <li key={i} className="text-sm text-[#a0a9a3] ml-5 list-disc mb-1">{clean.slice(2)}</li>;
        if (!line.trim()) return <div key={i} className="h-2" />;
        return <p key={i} className="text-sm text-[#a0a9a3] leading-relaxed mb-1">{clean}</p>;
      })}
    </div>
  );
}

export default function ProjectDetail({ params }: { params: { id: string } }) {
  const { id } = params;
  const supabase = useRef(createClient()).current;
  const [p, setP] = useState<PublicProject | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!/^[0-9a-f-]{36}$/i.test(id)) { setLoading(false); return; }
    const { data } = await supabase.from('public_projects').select('*').eq('id', id).maybeSingle();
    setP((data as PublicProject) ?? null);
    setLoading(false);
  }, [id, supabase]);

  useEffect(() => {
    load();
    const ch = supabase.channel(`project-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'public_projects', filter: `id=eq.${id}` }, () => load())
      .subscribe();
    const poll = setInterval(load, 30000);
    return () => { supabase.removeChannel(ch); clearInterval(poll); };
  }, [id, supabase, load]);

  if (loading) return <div className="min-h-screen bg-[#05070a] flex items-center justify-center text-[#78837c] font-mono text-sm animate-pulse">Loading…</div>;
  if (!p) return (
    <div className="min-h-screen bg-[#05070a] text-[#dfe7e0] flex flex-col items-center justify-center text-center px-6">
      <AlertTriangle className="w-10 h-10 text-[#e0231c] mb-4" />
      <h2 className="text-lg font-light mb-2">Project not found</h2>
      <p className="text-sm text-[#78837c] mb-6">It may be hidden or not approved.</p>
      <Link href="/projects" className="text-sm font-mono text-[#2dd4bf]">← All projects</Link>
    </div>
  );

  const color = WING_COLOR[p.wing ?? ''] ?? '#dfe7e0';
  const st = STATUS_LABEL[p.idea_status] ?? { label: p.idea_status, color: '#94a3b8' };
  const gh = safeUrl(p.github_url), demo = safeUrl(p.demo_url);

  return (
    <div className="min-h-screen bg-[#05070a] text-[#dfe7e0]">
      <header className="sticky top-0 z-20 border-b border-[#dfe7e0]/10 bg-[#05070a]/80 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center gap-4">
          <Link href="/projects" className="flex items-center gap-1 text-[#78837c] hover:text-[#dfe7e0] text-sm font-mono"><ArrowLeft className="w-4 h-4" />PROJECTS</Link>
          <span className="text-sm font-mono text-[#78837c] truncate">{p.title}</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12 space-y-10">
        <section>
          <div className="flex flex-wrap gap-2 mb-4">
            {p.wing && <span className="text-[11px] font-mono px-2 py-0.5 rounded-full border" style={{ color, borderColor: `${color}44` }}>{p.wing}</span>}
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full border" style={{ color: st.color, borderColor: `${st.color}44`, background: `${st.color}11` }}>{st.label}</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-light mb-4">{p.title}</h1>
          <p className="text-[#78837c] leading-relaxed max-w-2xl whitespace-pre-line">{p.description}</p>
          <div className="flex flex-wrap gap-4 mt-5 text-xs font-mono">
            {gh && <a href={gh} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-[#dfe7e0] hover:text-[#2dd4bf]"><Github className="w-3.5 h-3.5" />Repository</a>}
            {demo && <a href={demo} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-[#dfe7e0] hover:text-[#2dd4bf]"><ExternalLink className="w-3.5 h-3.5" />Live demo</a>}
          </div>
          {p.tech_stack?.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-5">
              {p.tech_stack.map((t) => <span key={t} className="text-xs px-3 py-1 rounded-full border border-[#dfe7e0]/10 font-mono">{t}</span>)}
            </div>
          )}
        </section>

        {p.credits?.length > 0 && (
          <section>
            <h2 className="text-xs font-mono text-[#78837c] uppercase tracking-widest mb-3">Credits</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {p.credits.map((c, i) => (
                <div key={i} className="flex items-center gap-3 p-3 border border-[#dfe7e0]/10 rounded-lg bg-[#0a0e12]/60">
                  <div className="w-8 h-8 rounded-full border flex items-center justify-center text-xs font-mono" style={{ borderColor: `${color}44`, color }}>{(c.name || '?').charAt(0)}</div>
                  <div><div className="text-sm">{c.name}</div><div className="text-[11px] text-[#78837c] font-mono">{c.role}</div></div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className="flex items-center gap-2 text-xs font-mono text-[#78837c] uppercase tracking-widest mb-3"><Monitor className="w-3.5 h-3.5" />Prototype</h2>
          {p.prototype_html ? (
            <div className="rounded-xl border border-[#dfe7e0]/10 overflow-hidden bg-white">
              {/* Sandboxed: scripts allowed, but NO same-origin, NO network (CSP), NO top navigation */}
              <iframe title={`${p.title} prototype`} sandbox="allow-scripts" referrerPolicy="no-referrer"
                srcDoc={wrapPrototype(p.prototype_html)} className="w-full h-[560px] border-0" />
            </div>
          ) : <div className="border border-dashed border-[#dfe7e0]/10 rounded-xl p-8 text-center text-sm text-[#78837c] font-mono">Prototype coming soon.</div>}
        </section>

        <section className="border border-[#dfe7e0]/10 rounded-xl p-6 bg-[#0a0e12]/60">
          <h2 className="flex items-center gap-2 text-sm font-mono mb-2"><FileText className="w-4 h-4 text-[#2dd4bf]" />Project Report</h2>
          {p.report_markdown ? <Markdown text={p.report_markdown} /> : <p className="text-sm text-[#78837c] font-mono py-4">Report coming soon.</p>}
          {p.generated_at && <p className="text-[10px] font-mono text-[#78837c] mt-6">AI-assisted draft · generated {new Date(p.generated_at).toLocaleDateString('en-IN')} · reviewed by the team</p>}
        </section>
      </main>
    </div>
  );
}
