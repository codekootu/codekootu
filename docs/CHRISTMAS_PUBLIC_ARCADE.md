# Christmas Arcade public access

## Public pages

- `/christmas-game` is the public landing page and displays only the first three rows returned by the production leaderboard RPC.
- `/christmas-game/leaderboard` is public and paginates the same RPC results.
- `/api/christmas/leaderboard` is read-only. It invokes `public.christmas_leaderboard(integer, integer)` through the server-only Supabase service-role client and returns public rank, display name, score, and timestamp fields; for an authenticated member it may also include that member's own best score and standing. Responses are private and non-cacheable.
- The public route does not query or expose profile email, phone, review reasons, session IDs, or private game-session data.

## Ranking integrity

Ranking and eligibility are intentionally not reimplemented in application code. The pages and API call the existing production `christmas_leaderboard` RPC. This preserves the deployed function's historical rules, including the eligible-profile join/status check, one best score per player, score-descending order, and earliest-created timestamp as the tie-breaker. The public API only paginates and shapes the RPC output.

Do not replace this with a client-side query against `christmas_scores`, and do not add a separate flagged/session-status filter in the web layer.

## Database permission required

The RPC has historically been executable by authenticated users, not the anonymous role. Public requests therefore use the service-role client only on the server. Apply `supabase/christmas_public_leaderboard.sql` to grant the existing RPC to `service_role`. This is a function-execution grant only: it does not change table RLS, score rows, profiles, or gameplay write permissions.

Until that SQL grant is applied in the target Supabase project, the public pages will render their unavailable state and the API will return `503 leaderboard_unavailable`. No production SQL was executed as part of the GitHub push.

## Guest gameplay remains disabled

Guest leaderboard viewing is public. Guest score submission is deliberately not enabled.

The current verified gameplay flow depends on a Supabase-authenticated user ID and an email-backed player profile. Production schema protections require profile email and phone values, profile identity is tied to the authenticated account, and the server-side start/finalize flow associates sessions and scores with that verified user. Anonymous sessions do not provide the verified email-backed identity needed by those checks.

Do not create synthetic emails, accept browser-supplied identities, weaken RLS, grant client write access to sessions/scores, or bypass the existing server replay verification to enable guests.

A future guest mode needs a separately designed identity lifecycle and database model (including abuse controls, profile uniqueness, contact/identity review, retention, and explicit separation of guest scores from prize-eligible member scores), plus security review and replay-compatible start/finalize functions. Until then, only the existing verified member flow can submit scores.

## Gameplay

The original game engine, replay verification, start/finalize endpoints, and member profile flow are retained. The game is hosted at `/christmas-game/play` and embedded in the public landing page after the visitor selects Play. Signed-out visitors receive the existing sign-in gate; the authentication callback returns to the play route.
