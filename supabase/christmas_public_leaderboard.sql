-- The public leaderboard API uses the service role server-side only.
-- This grants no access to anon/authenticated clients and changes no ranking logic.
-- The RPC signature must already exist in the production database.
grant execute on function public.christmas_leaderboard(integer, integer) to service_role;
