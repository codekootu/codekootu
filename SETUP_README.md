# Code Kootu update — setup (5 minutes)

## 1. Drag & drop
Copy the contents of this ZIP over your repo (folders merge; only listed files change). Commit & push.

## 2. Run the database migration (REQUIRED — once)
Supabase Dashboard → SQL Editor → paste `supabase/projects_migration.sql` → Run.
This creates `public_projects`, RLS rules, the auto-sync trigger, realtime, and backfills already-accepted ideas.
Your existing `projects` table is NOT touched.

## 3. Add environment variables (Vercel → Settings → Environment Variables)
- `ANTHROPIC_API_KEY`  (server-side only, NEVER prefix with NEXT_PUBLIC)
- `ANTHROPIC_MODEL`    (optional, default `claude-sonnet-5-5`)
Redeploy afterwards.

## 4. Use it
- Approve an idea in Team → Admin → "Idea Approvals" → it appears on `/projects` instantly.
- Admin → "Public Projects" tab: change status (live), hide/show, add repo/demo links, tech stack,
  **credits (manual)**, app explanation + code, then "Generate report" / "Generate prototype".
- Status changes made anywhere (Admin tab or the workbench status dropdown) sync live.

## Changed / new files
NEW: supabase/projects_migration.sql, src/lib/projects.ts, src/app/projects/page.tsx,
     src/app/projects/[id]/page.tsx, src/app/api/projects/generate/route.ts,
     src/components/SeasonalEasterEggs.tsx, src/components/team/ProjectsManager.tsx, docs/PROJECT_REPORT_PROMPT.md
CHANGED: src/app/layout.tsx, src/components/FloatingTeamButton.tsx, src/app/actions.ts,
     src/app/sitemap.ts, src/app/team/admin/page.tsx, src/app/team/admin/determination/page.tsx

## Festive calendar (repeats every year automatically)
Jan 1–20 New Year fireworks · Feb Valentine hearts · Mar Holi petals · Apr Vishu flowers ·
Aug Independence Day stars · Sep Onam petals · Oct Navratri diyas · Nov Diwali diyas · Dec Christmas snow (+ red flakes).
Visitors can toggle effects off (remembered per festival per year). Respects "reduce motion".
