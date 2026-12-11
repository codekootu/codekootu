# Santa Tree Jump — security & anti-cheat checklist

## How a run is verified
1. `POST /api/christmas/start` — the **server** creates a `game_sessions` row (random seed, DB-clock `started_at`, single use).
2. The browser plays a **deterministic 60 Hz simulation** (`src/lib/christmas/engine.ts`) from that seed and records only the ticks at which Santa jumped.
3. `POST /api/christmas/finish` sends `{sessionId, endTick, jumps[]}` — **there is no `score` field**.
4. The server replays the same engine from its own seed, computes the score itself, and calls `christmas_finalize_run` (service-role only), which re-checks timing with the DB clock and atomically consumes the session.

## Vector → mitigation

| Vector | Mitigation |
|---|---|
| Forged / edited score | Score never accepted from the client; recomputed by server replay. Edited collision logic ⇒ replay crashes at a different tick ⇒ `end_tick_mismatch` ⇒ rejected. |
| Impossible jumps / mid-air spam | Replay rejects any recorded jump that isn't physically possible (`impossible_jump`); jump list is strictly increasing, ≤ 3000 entries. |
| Impossible score-to-duration | A run of N ticks needs ≥ N/60 s of real time since `started_at` (DB clock, 1 s slack). 10-minute hard cap (36 000 ticks); score range CHECK. |
| Replay / duplicate submission | Session is single-use (`status` flips under `FOR UPDATE`); `christmas_scores.session_id` is UNIQUE; any second submit ⇒ 409. Failed verification also consumes the session. |
| Session hoarding / spam | One active session per user (partial unique index), new start expires the old one; ≤ 6 starts/min and ≤ 120/hour per user (advisory-locked in `christmas_start_run`); sessions expire after 30 min. |
| Pre-computed / bot runs | Seed is random per session and unknown until start. Soft heuristic: ≥ 30 jumps with near-zero timing variance ⇒ run saved but `flagged` and hidden from the leaderboard. **A bot that adds jitter can still get through — no client-side game can fully prevent that.** Tune `BOT_MAX_STDEV_TICKS` as needed. |
| Spoofed email / user_id | Email is read from `auth.users` inside the DB, never from a request. The form's email input is `disabled`/`readOnly`, and the profile API ignores any email in the body. Trigger `christmas_profile_guard` rejects a profile whose email ≠ `auth.users.email`; RLS also checks `email = auth.jwt()->>'email'`; `user_id` is immutable. |
| Direct table writes via the anon key | RLS on `game_profiles`, `game_sessions`, `christmas_scores`. Clients get **SELECT own rows** only (+ INSERT/UPDATE of own name/phone on profiles, column-limited). No client INSERT/UPDATE/DELETE on sessions or scores; table privileges revoked from `anon`/`authenticated`. |
| Calling the RPCs directly | `christmas_start_run` and `christmas_finalize_run` are `EXECUTE`-granted to `service_role` only. Leaderboard RPCs are `authenticated` only and return no email/phone. |
| Service-role key leakage | Key is `SUPABASE_SERVICE_ROLE_KEY` (no `NEXT_PUBLIC_`), used only in `src/lib/supabase/admin.ts` from route handlers; the helper throws if run in a browser. |
| Unauthenticated play | Page shows sign-in gate; each Christmas API route independently validates the Supabase session with `supabase.auth.getUser()` (verified JWT, not just the cookie). Middleware protects `/team/*` and `/portal/*` pages only. |
| CSRF / cross-origin abuse | Christmas POST routes and project generation require a same-origin `Origin` host, reject cross-site Fetch Metadata when present, and require JSON content type. JSON bodies are streamed with byte-based caps (64 KB for game routes; 4 KB for project generation). |
| XSS via display names | Names validated (Unicode letters/marks/digits, space . ' ’ -; 2–40 chars) on client and server, DB CHECK blocks `< > & " \`` and control chars. Names render only as React text (no `dangerouslySetInnerHTML`; canvas never draws user text). |
| Open redirect via `?next=` | `/auth/callback` now only accepts same-site relative paths (`/…`, not `//…`). |
| PII exposure | Leaderboard exposes rank, display name, score only. Email/phone are visible only to the owner (RLS) and the service role. |
| Info leaks | API errors are generic; the exact reject reason is stored on `game_sessions.reject_reason`. Responses are `Cache-Control: no-store`. |

## Known limits
- Replay verification proves a score is *achievable by the recorded inputs*, not that a human produced them.
- The leaderboard is visible to signed-in players only (names are user-supplied).
