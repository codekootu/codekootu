-- =============================================================================
-- Code Kootu — Christmas Edition: "Santa Jumping Christmas Trees"
-- Run once in the Supabase SQL editor. Safe to re-run.
--
-- Trust model
--   * Browsers (anon / authenticated roles) can only READ their own rows and
--     write their OWN profile (name/phone). They can never write sessions or scores.
--   * Sessions + scores are written only by SECURITY DEFINER functions that are
--     executable ONLY by service_role (i.e. our Next.js route handlers, after they
--     have verified the user's session cookie and replayed the run server-side).
--   * Email is never taken from a request: it is always read from auth.users.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. game_profiles  (one row per user: display name + phone + locked email)
-- -----------------------------------------------------------------------------
create table if not exists public.game_profiles (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  email        text not null,
  display_name text not null,
  phone        text not null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint game_profiles_email_lower check (email = lower(email)),
  constraint game_profiles_name_len    check (char_length(display_name) between 2 and 40 and display_name = btrim(display_name)),
  -- backstop against markup / control chars (the app also validates a stricter allow-list)
  constraint game_profiles_name_safe   check (display_name !~ '[<>&"`[:cntrl:]]'),
  constraint game_profiles_phone_fmt   check (phone ~ '^\+?[0-9]{10,15}$')
);

-- Identity guard: email is ALWAYS the verified auth.users email; user_id is immutable.
create or replace function public.christmas_profile_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
begin
  select lower(u.email) into v_email from auth.users u where u.id = new.user_id;
  if v_email is null then
    raise exception 'unknown user' using errcode = '42501';
  end if;
  if new.email is distinct from v_email then
    raise exception 'email must match the authenticated account' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' then
    if new.user_id is distinct from old.user_id then
      raise exception 'user_id is immutable' using errcode = '42501';
    end if;
    new.created_at := old.created_at;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists christmas_profile_guard on public.game_profiles;
create trigger christmas_profile_guard
  before insert or update on public.game_profiles
  for each row execute function public.christmas_profile_guard();

alter table public.game_profiles enable row level security;

drop policy if exists game_profiles_select_own on public.game_profiles;
create policy game_profiles_select_own on public.game_profiles
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists game_profiles_insert_own on public.game_profiles;
create policy game_profiles_insert_own on public.game_profiles
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and email = lower((select auth.jwt() ->> 'email'))
  );

drop policy if exists game_profiles_update_own on public.game_profiles;
create policy game_profiles_update_own on public.game_profiles
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and email = lower((select auth.jwt() ->> 'email'))
  );
-- (no DELETE policy: players cannot delete profiles)

revoke all on public.game_profiles from public, anon, authenticated;
grant select on public.game_profiles to authenticated;
grant insert (user_id, email, display_name, phone) on public.game_profiles to authenticated;
grant update (display_name, phone) on public.game_profiles to authenticated;

-- -----------------------------------------------------------------------------
-- 2. game_sessions  (one row per run; server-issued seed, single use)
-- -----------------------------------------------------------------------------
create table if not exists public.game_sessions (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  seed             bigint not null check (seed between 0 and 4294967295),
  engine_version   smallint not null,
  status           text not null default 'active'
                   check (status in ('active', 'finished', 'rejected', 'expired')),
  started_at       timestamptz not null default now(),
  finished_at      timestamptz,
  claimed_end_tick integer,
  verified_ticks   integer,
  verified_score   integer,
  trees_cleared    integer,
  jump_count       integer,
  jump_ticks       integer[],           -- audit trail of recorded inputs
  flagged          boolean not null default false,
  reject_reason    text
);

create index if not exists game_sessions_user_started_idx on public.game_sessions (user_id, started_at desc);
-- at most one live run per player
create unique index if not exists game_sessions_one_active_per_user
  on public.game_sessions (user_id) where status = 'active';

alter table public.game_sessions enable row level security;

drop policy if exists game_sessions_select_own on public.game_sessions;
create policy game_sessions_select_own on public.game_sessions
  for select to authenticated
  using (user_id = (select auth.uid()));
-- no INSERT / UPDATE / DELETE policies: clients can never create or edit sessions

revoke all on public.game_sessions from public, anon, authenticated;
grant select on public.game_sessions to authenticated;

-- -----------------------------------------------------------------------------
-- 3. christmas_scores  (one row per verified run; identity snapshot taken by the DB)
-- -----------------------------------------------------------------------------
create table if not exists public.christmas_scores (
  id            uuid primary key default gen_random_uuid(),
  session_id    uuid not null unique references public.game_sessions(id) on delete cascade, -- replay protection
  user_id       uuid not null references auth.users(id) on delete cascade,
  display_name  text not null,
  email         text not null,
  phone         text not null,
  score         integer not null check (score between 0 and 50000),
  trees_cleared integer not null check (trees_cleared >= 0),
  ticks         integer not null check (ticks between 1 and 36000),
  flagged       boolean not null default false,
  created_at    timestamptz not null default now(),
  constraint christmas_scores_email_lower check (email = lower(email))
);

create index if not exists christmas_scores_rank_idx
  on public.christmas_scores (score desc, created_at asc) where not flagged;
create index if not exists christmas_scores_user_idx on public.christmas_scores (user_id);

alter table public.christmas_scores enable row level security;

drop policy if exists christmas_scores_select_own on public.christmas_scores;
create policy christmas_scores_select_own on public.christmas_scores
  for select to authenticated
  using (user_id = (select auth.uid()));
-- no INSERT / UPDATE / DELETE policies

revoke all on public.christmas_scores from public, anon, authenticated;
grant select on public.christmas_scores to authenticated;

-- -----------------------------------------------------------------------------
-- 4. RPC: start a run  (service_role only)
-- -----------------------------------------------------------------------------
create or replace function public.christmas_start_run(p_user_id uuid, p_engine_version smallint)
returns table (o_session_id uuid, o_seed bigint)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_last_min  integer;
  v_last_hour integer;
  v_seed      bigint;
  v_id        uuid;
begin
  -- serialise per user so rate limits and the one-active-run rule can't be raced
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 7));

  if not exists (select 1 from public.game_profiles p where p.user_id = p_user_id) then
    raise exception 'profile_required' using errcode = 'P0001';
  end if;

  select count(*) into v_last_min  from public.game_sessions s
   where s.user_id = p_user_id and s.started_at > now() - interval '1 minute';
  select count(*) into v_last_hour from public.game_sessions s
   where s.user_id = p_user_id and s.started_at > now() - interval '1 hour';
  if v_last_min >= 6 or v_last_hour >= 120 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  update public.game_sessions s
     set status = 'expired', finished_at = now()
   where s.user_id = p_user_id and s.status = 'active';

  v_seed := floor(random() * 4294967296)::bigint;

  insert into public.game_sessions (user_id, seed, engine_version)
  values (p_user_id, v_seed, p_engine_version)
  returning id into v_id;

  return query select v_id, v_seed;
end;
$$;

-- -----------------------------------------------------------------------------
-- 5. RPC: finalize a run  (service_role only)
--    The route handler has already replayed the run; this function re-checks what
--    only the DB clock can know (timing) and atomically consumes the session.
-- -----------------------------------------------------------------------------
create or replace function public.christmas_finalize_run(
  p_session_id   uuid,
  p_user_id      uuid,
  p_reject       text,       -- non-null => run failed verification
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
  -- single use: a second submit of the same session is refused (replay protection)
  if v_sess.status <> 'active' then
    raise exception 'session_not_active' using errcode = 'P0001';
  end if;

  v_elapsed := extract(epoch from (now() - v_sess.started_at));

  if v_reason is null then
    if v_elapsed > 1800 then
      v_reason := 'session_expired';
    -- a run of N ticks needs at least N/60 s of real time (1 s network/accumulator slack)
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

  -- identity comes from the database, never from the request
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
         jump_ticks = p_jump_ticks, flagged = p_flagged
   where s.id = p_session_id;

  insert into public.christmas_scores
    (session_id, user_id, display_name, email, phone, score, trees_cleared, ticks, flagged)
  values
    (p_session_id, p_user_id, v_name, v_email, v_phone, p_score, p_trees, p_ticks, p_flagged);

  return query select true, null::text, p_score;
end;
$$;

-- -----------------------------------------------------------------------------
-- 6. Leaderboard RPCs  (members only; expose NO email / phone)
-- -----------------------------------------------------------------------------
create or replace function public.christmas_top20()
returns table (place integer, display_name text, score integer, achieved_at timestamptz, is_me boolean)
language sql
stable
security definer
set search_path = ''
as $$
  with best as (
    select distinct on (s.user_id) s.user_id, s.display_name, s.score, s.created_at
      from public.christmas_scores s
     where not s.flagged
     order by s.user_id, s.score desc, s.created_at asc
  )
  select (row_number() over (order by b.score desc, b.created_at asc))::integer,
         b.display_name, b.score, b.created_at,
         (b.user_id = auth.uid())
    from best b
   order by b.score desc, b.created_at asc
   limit 20;
$$;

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
     where not s.flagged
     order by s.user_id, s.score desc, s.created_at asc
  )
  select b.score,
         ((select count(*) from best o
            where o.score > b.score or (o.score = b.score and o.created_at < b.created_at)) + 1)::integer,
         (select count(*) from best)::integer
    from best b
   where b.user_id = auth.uid();
$$;

-- -----------------------------------------------------------------------------
-- 7. Function privileges
-- -----------------------------------------------------------------------------
revoke all on function public.christmas_start_run(uuid, smallint) from public, anon, authenticated;
revoke all on function public.christmas_finalize_run(uuid, uuid, text, integer, integer, integer, integer, integer[], boolean) from public, anon, authenticated;
revoke all on function public.christmas_top20() from public, anon;
revoke all on function public.christmas_my_standing() from public, anon;
revoke all on function public.christmas_profile_guard() from public, anon, authenticated;

grant execute on function public.christmas_start_run(uuid, smallint) to service_role;
grant execute on function public.christmas_finalize_run(uuid, uuid, text, integer, integer, integer, integer, integer[], boolean) to service_role;
grant execute on function public.christmas_top20() to authenticated;
grant execute on function public.christmas_my_standing() to authenticated;
