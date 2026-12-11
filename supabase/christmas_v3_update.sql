-- =============================================================================
-- Code Kootu — Christmas game v3 update
-- Run once in the Supabase SQL editor AFTER christmas_game.sql. Safe to re-run.
--
--   1. Approves every score that was "held for review" (your friend's 11k included).
--   2. Removes the hold: every verified run now goes on the leaderboard automatically.
--      (The server still replays every run and checks real time, so fake scores
--       are still rejected. The bot heuristic is kept on game_sessions.flagged
--       as an audit note only — it no longer hides scores.)
--   3. Adds christmas_leaderboard(limit, offset) so the site can show everyone,
--      not just the top 20.
-- All scores already saved are kept.
-- =============================================================================

-- 1. Approve everything currently held
update public.christmas_scores set flagged = false where flagged;

-- 2. Finalize: scores are always inserted as approved
create or replace function public.christmas_finalize_run(
  p_session_id   uuid,
  p_user_id      uuid,
  p_reject       text,
  p_claimed_end  integer,
  p_ticks        integer,
  p_score        integer,
  p_trees        integer,
  p_jump_ticks   integer[],
  p_flagged      boolean
)
returns table (o_saved boolean, o_reason text, o_score integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sess     public.game_sessions%rowtype;
  v_elapsed  double precision;
  v_email    text;
  v_name     text;
  v_phone    text;
  v_reason   text := p_reject;
begin
  select * into v_sess from public.game_sessions s
   where s.id = p_session_id and s.user_id = p_user_id
   for update;

  if not found then
    raise exception 'session_not_found' using errcode = 'P0001';
  end if;
  if v_sess.status <> 'active' then
    raise exception 'session_not_active' using errcode = 'P0001';
  end if;

  v_elapsed := extract(epoch from (now() - v_sess.started_at));

  if v_reason is null then
    if v_elapsed > 1800 then
      v_reason := 'session_expired';
    elsif v_elapsed + 1.0 < (p_ticks::double precision / 60.0) then
      v_reason := 'too_fast_for_real_time';
    elsif p_score < 0 or p_score > 50000 or p_ticks < 1 or p_ticks > 36000 then
      v_reason := 'out_of_range';
    end if;
  end if;

  if v_reason is not null then
    update public.game_sessions s
       set status = 'rejected', finished_at = now(), reject_reason = left(v_reason, 80),
           claimed_end_tick = p_claimed_end
     where s.id = p_session_id;
    return query select false, v_reason, 0;
    return;
  end if;

  select lower(u.email) into v_email from auth.users u where u.id = p_user_id;
  select p.display_name, p.phone into v_name, v_phone
    from public.game_profiles p where p.user_id = p_user_id;
  if v_email is null or v_name is null then
    raise exception 'profile_required' using errcode = 'P0001';
  end if;

  update public.game_sessions s
     set status = 'finished', finished_at = now(),
         claimed_end_tick = p_claimed_end, verified_ticks = p_ticks,
         verified_score = p_score, trees_cleared = p_trees,
         jump_count = coalesce(array_length(p_jump_ticks, 1), 0),
         jump_ticks = p_jump_ticks, flagged = p_flagged   -- audit note only
   where s.id = p_session_id;

  insert into public.christmas_scores
    (session_id, user_id, display_name, email, phone, score, trees_cleared, ticks, flagged)
  values
    (p_session_id, p_user_id, v_name, v_email, v_phone, p_score, p_trees, p_ticks, false);

  return query select true, null::text, p_score;
end;
$$;

-- 3. Full leaderboard (best run per player, paged). No email / phone exposed.
create or replace function public.christmas_leaderboard(p_limit integer default 20, p_offset integer default 0)
returns table (place integer, display_name text, score integer, achieved_at timestamptz, is_me boolean, total_players integer)
language sql
stable
security definer
set search_path = ''
as $$
  with best as (
    select distinct on (s.user_id) s.user_id, s.display_name, s.score, s.created_at
      from public.christmas_scores s
     order by s.user_id, s.score desc, s.created_at asc
  ), ranked as (
    select (row_number() over (order by b.score desc, b.created_at asc))::integer as place,
           b.display_name, b.score, b.created_at, (b.user_id = auth.uid()) as is_me,
           (count(*) over ())::integer as total_players
      from best b
  )
  select r.place, r.display_name, r.score, r.created_at, r.is_me, r.total_players
    from ranked r
   order by r.place
   limit least(greatest(coalesce(p_limit, 20), 1), 1000)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

-- Standing no longer filters on the old hold flag
create or replace function public.christmas_my_standing()
returns table (best_score integer, place integer, total_players integer)
language sql
stable
security definer
set search_path = ''
as $$
  with best as (
    select distinct on (s.user_id) s.user_id, s.score, s.created_at
      from public.christmas_scores s
     order by s.user_id, s.score desc, s.created_at asc
  )
  select b.score,
         ((select count(*) from best o
            where o.score > b.score or (o.score = b.score and o.created_at < b.created_at)) + 1)::integer,
         (select count(*) from best)::integer
    from best b
   where b.user_id = auth.uid();
$$;

create index if not exists christmas_scores_rank_all_idx
  on public.christmas_scores (user_id, score desc, created_at asc);

revoke all on function public.christmas_leaderboard(integer, integer) from public, anon;
grant execute on function public.christmas_leaderboard(integer, integer) to authenticated;
revoke all on function public.christmas_my_standing() from public, anon;
grant execute on function public.christmas_my_standing() to authenticated;
