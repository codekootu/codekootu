'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Rocket, Save, Sparkles, Eye, EyeOff, Plus, Trash2, ExternalLink, Loader2 } from 'lucide-react';
import { PublicProject, ACCEPTED_STATUSES, safeUrl } from '@/lib/projects';

const STATUS_OPTIONS = ['In Review', ...ACCEPTED_STATUSES, 'Rejected'];

function Row({ p, onChanged }: { p: PublicProject; onChanged: () => void }) {
  const supabase = useRef(createClient()).current;
  const [open, setOpen] = useState(false);
  const [github, setGithub] = useState(p.github_url ?? '');
  const [demo, setDemo] = useState(p.demo_url ?? '');
  const [tech, setTech] = useState((p.tech_stack ?? []).join(', '));
  const [credits, setCredits] = useState<{ name: string; role: string }[]>(p.credits ?? []);
  const [appDesc, setAppDesc] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Load admin-only inputs when the row opens
  useEffect(() => {
    if (!open) return;
    supabase.from('public_project_private').select('*').eq('project_id', p.id).maybeSingle()
      .then(({ data }) => { setAppDesc(data?.app_description ?? ''); setCode(data?.source_code ?? ''); });
  }, [open, p.id, supabase]);

  const flash = (ok: boolean, text: string) => { setMsg({ ok, text }); setTimeout(() => setMsg(null), 5000); };

  // Changing status updates the IDEA; a DB trigger syncs it to the public page in real time.
  const setStatus = async (status: string) => {
    setBusy('status');
    const { error } = await supabase.from('ideas').update({ status }).eq('id', p.idea_id);
    setBusy(null);
    error ? flash(false, error.message) : (flash(true, `Status → ${status}`), onChanged());
  };

  const toggleVisible = async () => {
    setBusy('vis');
    const { error } = await supabase.from('public_projects').update({ is_visible: !p.is_visible, updated_at: new Date().toISOString() }).eq('id', p.id);
    setBusy(null);
    error ? flash(false, error.message) : onChanged();
  };

  const save = async () => {
    if (github && !safeUrl(github)) return flash(false, 'Repo link must start with http(s)://');
    if (demo && !safeUrl(demo)) return flash(false, 'Demo link must start with http(s)://');
    setBusy('save');
    const cleanCredits = credits.map((c) => ({ name: c.name.trim().slice(0, 80), role: c.role.trim().slice(0, 80) })).filter((c) => c.name);
    const { error: e1 } = await supabase.from('public_projects').update({
      github_url: github.trim() || null, demo_url: demo.trim() || null,
      tech_stack: tech.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 20),
      credits: cleanCredits, updated_at: new Date().toISOString(),
    }).eq('id', p.id);
    const { error: e2 } = await supabase.from('public_project_private').upsert({
      project_id: p.id, app_description: appDesc || null, source_code: code || null, updated_at: new Date().toISOString(),
    });
    setBusy(null);
    e1 || e2 ? flash(false, (e1 || e2)!.message) : (flash(true, 'Saved'), onChanged());
  };

  const generate = async (kind: 'report' | 'prototype') => {
    await save();
    setBusy(kind); setMsg(null);
    try {
      const res = await fetch('/api/projects/generate', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ projectId: p.id, kind }),
      });
      const j = await res.json().catch(() => ({}));
      res.ok ? (flash(true, `${kind === 'report' ? 'Report' : 'Prototype'} generated — review it on the public page`), onChanged()) : flash(false, j.error || 'Failed');
    } catch { flash(false, 'Network error'); }
    setBusy(null);
  };

  const inp = 'w-full bg-[#05070a] border border-[#dfe7e0]/15 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-[#2dd4bf]';

  return (
    <div className={`bg-[#0a0e12] border rounded-2xl ${p.is_visible ? 'border-[#dfe7e0]/10' : 'border-[#e0231c]/30 opacity-80'}`}>
      <div className="p-4 flex flex-wrap items-center gap-3">
        <button onClick={() => setOpen(!open)} className="flex-1 min-w-[200px] text-left">
          <div className="text-white font-medium">{p.title}</div>
          <div className="text-[11px] font-mono text-[#78837c]">{p.wing || 'No wing'} {!p.is_visible && '· HIDDEN'} {p.generated_at && '· has report/prototype'}</div>
        </button>
        <select value={p.idea_status} disabled={busy === 'status'} onChange={(e) => setStatus(e.target.value)}
          className="bg-[#05070a] border border-[#2dd4bf]/30 text-[#2dd4bf] text-xs rounded-lg px-3 py-2 outline-none">
          {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button onClick={toggleVisible} disabled={busy === 'vis'} title={p.is_visible ? 'Hide from public' : 'Show publicly'}
          className="p-2 rounded-lg border border-[#dfe7e0]/15 text-[#78837c] hover:text-white">
          {p.is_visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
        </button>
        <Link href={`/projects/${p.id}`} target="_blank" className="p-2 rounded-lg border border-[#dfe7e0]/15 text-[#78837c] hover:text-white"><ExternalLink className="w-4 h-4" /></Link>
      </div>

      {open && (
        <div className="border-t border-[#dfe7e0]/10 p-4 space-y-4">
          <div className="grid md:grid-cols-2 gap-3">
            <input className={inp} placeholder="GitHub repo URL" value={github} onChange={(e) => setGithub(e.target.value)} />
            <input className={inp} placeholder="Live demo URL" value={demo} onChange={(e) => setDemo(e.target.value)} />
          </div>
          <input className={inp} placeholder="Tech stack (comma separated)" value={tech} onChange={(e) => setTech(e.target.value)} />

          <div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-[#78837c] mb-2">Credits (manual)</div>
            {credits.map((c, i) => (
              <div key={i} className="flex gap-2 mb-2">
                <input className={inp} placeholder="Name" maxLength={80} value={c.name} onChange={(e) => setCredits(credits.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                <input className={inp} placeholder="Role (e.g. Lead Developer)" maxLength={80} value={c.role} onChange={(e) => setCredits(credits.map((x, j) => (j === i ? { ...x, role: e.target.value } : x)))} />
                <button onClick={() => setCredits(credits.filter((_, j) => j !== i))} className="p-2 text-red-400"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
            <button onClick={() => setCredits([...credits, { name: '', role: '' }])} className="text-xs font-mono text-[#2dd4bf] flex items-center gap-1"><Plus className="w-3 h-3" />Add person</button>
          </div>

          <div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-[#78837c] mb-2">App explanation (private — used to generate the report & prototype)</div>
            <textarea className={inp} rows={5} maxLength={20000} placeholder="What does it do, who is it for, main features, how it works…" value={appDesc} onChange={(e) => setAppDesc(e.target.value)} />
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-[#78837c] mb-2">Key source code (private — paste main files; never paste secrets/API keys)</div>
            <textarea className={`${inp} font-mono text-xs`} rows={6} maxLength={120000} value={code} onChange={(e) => setCode(e.target.value)} />
          </div>

          <div className="flex flex-wrap gap-3 items-center">
            <button onClick={save} disabled={!!busy} className="px-4 py-2 rounded-lg bg-[#2dd4bf]/10 border border-[#2dd4bf]/30 text-[#2dd4bf] text-xs font-bold uppercase flex items-center gap-2 disabled:opacity-50">
              {busy === 'save' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}Save
            </button>
            <button onClick={() => generate('report')} disabled={!!busy} className="px-4 py-2 rounded-lg border border-[#dfe7e0]/20 text-white text-xs font-bold uppercase flex items-center gap-2 disabled:opacity-50">
              {busy === 'report' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}Generate report
            </button>
            <button onClick={() => generate('prototype')} disabled={!!busy} className="px-4 py-2 rounded-lg border border-[#dfe7e0]/20 text-white text-xs font-bold uppercase flex items-center gap-2 disabled:opacity-50">
              {busy === 'prototype' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}Generate prototype
            </button>
            {msg && <span className={`text-xs font-mono ${msg.ok ? 'text-[#2dd4bf]' : 'text-red-400'}`}>{msg.text}</span>}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProjectsManager() {
  const supabase = useRef(createClient()).current;
  const [rows, setRows] = useState<PublicProject[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const { data } = await supabase.from('public_projects')
      .select('id,idea_id,title,description,wing,category,idea_status,is_visible,github_url,demo_url,tech_stack,credits,generated_at,approved_at,updated_at')
      .order('approved_at', { ascending: false });
    setRows((data as PublicProject[]) ?? []); setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
    const ch = supabase.channel('admin-projects').on('postgres_changes', { event: '*', schema: 'public', table: 'public_projects' }, () => load()).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [supabase, load]);

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="flex items-center gap-2 text-[#78837c] text-xs font-mono">
        <Rocket className="w-4 h-4 text-[#e0231c]" />
        Approved ideas appear here automatically and go live on /projects. Change status here (or in the workbench) and the public page updates in real time.
      </div>
      {loading ? <div className="text-center py-16 text-[#2dd4bf] font-mono animate-pulse">Loading projects…</div>
        : rows.length === 0 ? <div className="text-center py-16 border border-dashed border-[#dfe7e0]/10 rounded-2xl text-[#78837c]">No accepted ideas yet. Approve one in “Idea Approvals”.</div>
        : rows.map((p) => <Row key={p.id} p={p} onChanged={load} />)}
    </div>
  );
}
