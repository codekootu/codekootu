-- Hide identity-flagged players from every Christmas leaderboard until an admin approves them.
-- Run AFTER christmas_identity_review.sql and christmas_v3_update.sql.
-- 'clear' = no identity flag; 'reviewed' = explicitly approved.
-- 'pending' and 'high_priority' are hidden pending review; 'rejected' is permanently excluded.
-- Scores are retained for audit/history; this migration does not delete score/session rows.

create or replace function public.christmas_leaderboard(
  p_limit integer default 20,
  p_offset integer default 0
)
returns table (
  place integer,
  display_name text,
  score integer,
  achieved_at timestamptz,
  is_me boolean,
  total_players integer
)
language sql
stable
security definer
set search_path = ''
as $$
  with best as (
    select distinct on (s.user_id)
      s.user_id, s.display_name, s.score, s.created_at
    from public.christmas_scores s
    join public.game_profiles p on p.user_id = s.user_id
    where p.review_status in ('clear', 'reviewed')
    order by s.user_id, s.score desc, s.created_at asc
  ), ranked as (
    select
      (row_number() over (order by b.score desc, b.created_at asc))::integer as place,
      b.display_name,
      b.score,
      b.created_at,
      (b.user_id = auth.uid()) as is_me,
      (count(*) over ())::integer as total_players
    from best b
  )
  select r.place, r.display_name, r.score, r.created_at, r.is_me, r.total_players
  from ranked r
  order by r.place
  limit least(greatest(coalesce(p_limit, 20), 1), 1000)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

create or replace function public.christmas_my_standing()
returns table (best_score integer, place integer, total_players integer)
language sql
stable
security definer
set search_path = ''
as $$
  with best as (
    select distinct on (s.user_id)
      s.user_id, s.score, s.created_at
    from public.christmas_scores s
    join public.game_profiles p on p.user_id = s.user_id
    where p.review_status in ('clear', 'reviewed')
    order by s.user_id, s.score desc, s.created_at asc
  )
  select
    b.score,
    ((select count(*) from best o
      where o.score > b.score
         or (o.score = b.score and o.created_at < b.created_at)) + 1)::integer,
    (select count(*) from best)::integer
  from best b
  where b.user_id = auth.uid();
$$;

-- Keep the legacy top-20 RPC consistent too, in case an older client still calls it.
create or replace function public.christmas_top20()
returns table (
  place integer,
  display_name text,
  score integer,
  achieved_at timestamptz,
  is_me boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with best as (
    select distinct on (s.user_id)
      s.user_id, s.display_name, s.score, s.created_at
    from public.christmas_scores s
    join public.game_profiles p on p.user_id = s.user_id
    where p.review_status in ('clear', 'reviewed')
    order by s.user_id, s.score desc, s.created_at asc
  )
  select
    (row_number() over (order by b.score desc, b.created_at asc))::integer,
    b.display_name,
    b.score,
    b.created_at,
    (b.user_id = auth.uid())
  from best b
  order by b.score desc, b.created_at asc
  limit 20;
$$;

revoke all on function public.christmas_leaderboard(integer, integer) from public, anon;
revoke all on function public.christmas_my_standing() from public, anon;
revoke all on function public.christmas_top20() from public, anon;
grant execute on function public.christmas_leaderboard(integer, integer) to authenticated;
grant execute on function public.christmas_my_standing() to authenticated;
grant execute on function public.christmas_top20() to authenticated;
