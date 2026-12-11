# Install — Code Kootu Christmas Edition

1. Unzip over the project root (paths mirror `src/…`, `public/…`).
2. Supabase SQL editor → run `supabase/christmas_game.sql`.
3. Add to `.env.local` and Vercel (server-only, **no** `NEXT_PUBLIC_` prefix):
   `SUPABASE_SERVICE_ROLE_KEY=...`
4. Supabase → Auth → URL Configuration: allow `https://www.codekootu.codes/auth/callback**` (the game uses `?next=/christmas-game`).
5. For 6-digit email codes, add `{{ .Token }}` to the Magic Link / Confirm email template (links keep working either way).
6. `npm run dev` → open `/christmas-game`.

Files changed: `src/middleware.ts`, `src/app/auth/callback/route.ts`, `src/app/page.tsx`, `src/app/portal/layout.tsx`.
New: `src/app/christmas-game/`, `src/app/api/christmas/*`, `src/components/christmas/*`, `src/lib/christmas/*`, `src/lib/supabase/admin.ts`, `public/brand/codekootu-logo.png`, `supabase/christmas_game.sql`.
