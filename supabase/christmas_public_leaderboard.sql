-- Server-side public leaderboard reads use the service role only.
-- Ranking and eligibility remain inside christmas_leaderboard(integer, integer).
-- No table grants or write permissions are changed.
grant execute on function public.christmas_leaderboard(integer, integer) to service_role;
