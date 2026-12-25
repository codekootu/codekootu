# Christmas Arcade 2026 — Archived

The public Christmas game has concluded. The original game engine, React game implementation,
sprites, gameplay APIs, and historical Supabase records are intentionally retained.

- The public route `/christmas-game` now renders the final Hall of Fame.
- The original gameplay implementation remains in `src/components/christmas/`.
- Gameplay start/finish endpoints are retired with HTTP 410 responses; their source and
  replay-verification implementation are retained for historical reference.
- Do not delete or reset the Christmas Supabase tables. They contain the event's historical
  scores, profiles, sessions, and verification records.

This archive note documents the preserved implementation; it is not a public game entry point.
