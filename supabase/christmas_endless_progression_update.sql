-- Code Kootu Christmas runner: extend run verification beyond the old 10-minute / 11k-score ceiling.
-- Apply once in Supabase SQL Editor after deploying engine version 11.
-- Existing scores are preserved. Existing active sessions from the old engine are expired
-- because their replay rules no longer match the deployed engine.

alter table public.christmas_scores
  drop constraint if exists christmas_scores_score_check;
alter table public.christmas_scores
  add constraint christmas_scores_score_check check (score between 0 and 500000);

alter table public.christmas_scores
  drop constraint if exists christmas_scores_ticks_check;
alter table public.christmas_scores
  add constraint christmas_scores_ticks_check check (ticks between 1 and 216000);

update public.game_sessions
   set status = 'expired', finished_at = now()
 where status = 'active' and engine_version <> 11;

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
    if v_elapsed > 3600 then
      v_reason := 'session_expired';
    elsif v_elapsed + 1.0 < (p_ticks::double precision / 60.0) then
      v_reason := 'too_fast_for_real_time';
    elsif p_score < 0 or p_score > 500000 or p_ticks < 1 or p_ticks > 216000 then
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

