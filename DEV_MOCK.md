# Testing the game locally without Supabase

1. Create `.env.local` in the project root:

   ```
   CHRISTMAS_DEV_MOCK=1
   NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321
   NEXT_PUBLIC_SUPABASE_ANON_KEY=dummy
   ```
   (The dummy Supabase values only stop the existing middleware from crashing; nothing is sent to a real project.)

2. `npm install` then `npm run dev`

3. Open http://localhost:3000 → click **Play Santa Tree Jump**, or go to `/christmas-game`.

You'll see a red "Dev mock mode" bar. You're signed in as `dev@example.com` (locked email field), fill in name + phone, press Start run, play, die, and watch: "saving" → score saved + rank → Top 20 → 15 s countdown back to `/`.

Things worth checking:
- Space / ↑ / W and tap/click all jump; mobile layout (browser dev tools, phone size).
- Jump a tree cluster, run into a tree, let a run last a minute (difficulty ramps).
- Leaderboard highlights "(you)" and shows your rank even if outside the top 20.
- "Stay" cancels the redirect; "Play again" starts a new run.
- Bad names (`<b>x</b>`) and bad phones (`123`) are rejected.

The mock uses the REAL engine replay, so a tampered run is rejected there too.
Mock mode only works when NODE_ENV=development; `npm run build` / `npm start` ignore it.
Data lives in memory and resets when the dev server restarts.
Not covered: real Google/email sign-in, the SQL/RLS, and rate limits (needs the Supabase project).
