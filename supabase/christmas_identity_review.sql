-- Christmas game identity review signals.
-- Apply once in Supabase SQL Editor after deploying the matching application code.
-- These fields are for admin review only. They do NOT affect runs or leaderboard scores.

alter table public.game_profiles
  add column if not exists google_name text,
  add column if not exists name_mismatch boolean not null default false,
  add column if not exists review_status text not null default 'clear'
    check (review_status in ('clear', 'pending', 'high_priority', 'reviewed', 'rejected')),
  add column if not exists review_reason text,
  add column if not exists reviewed_at timestamptz;

-- Backfill existing Google-linked players so the first daily review includes them.
update public.game_profiles p
set google_name = coalesce(
      nullif(u.raw_user_meta_data ->> 'full_name', ''),
      nullif(u.raw_user_meta_data ->> 'name', '')
    ),
    name_mismatch = (
      coalesce(
        nullif(regexp_replace(lower(trim(u.raw_user_meta_data ->> 'full_name')), '[^[:alnum:]]', '', 'g'), ''),
        nullif(regexp_replace(lower(trim(u.raw_user_meta_data ->> 'name')), '[^[:alnum:]]', '', 'g'), '')
      ) is not null
      and regexp_replace(lower(trim(p.display_name)), '[^[:alnum:]]', '', 'g')
        <> coalesce(
          nullif(regexp_replace(lower(trim(u.raw_user_meta_data ->> 'full_name')), '[^[:alnum:]]', '', 'g'), ''),
          nullif(regexp_replace(lower(trim(u.raw_user_meta_data ->> 'name')), '[^[:alnum:]]', '', 'g'), '')
        )
    ),
    review_status = case
      when coalesce(
        nullif(regexp_replace(lower(trim(u.raw_user_meta_data ->> 'full_name')), '[^[:alnum:]]', '', 'g'), ''),
        nullif(regexp_replace(lower(trim(u.raw_user_meta_data ->> 'name')), '[^[:alnum:]]', '', 'g'), '')
      ) is not null
      and regexp_replace(lower(trim(p.display_name)), '[^[:alnum:]]', '', 'g')
        <> coalesce(
          nullif(regexp_replace(lower(trim(u.raw_user_meta_data ->> 'full_name')), '[^[:alnum:]]', '', 'g'), ''),
          nullif(regexp_replace(lower(trim(u.raw_user_meta_data ->> 'name')), '[^[:alnum:]]', '', 'g'), '')
        )
      then 'pending' else 'clear' end,
    review_reason = case
      when coalesce(
        nullif(regexp_replace(lower(trim(u.raw_user_meta_data ->> 'full_name')), '[^[:alnum:]]', '', 'g'), ''),
        nullif(regexp_replace(lower(trim(u.raw_user_meta_data ->> 'name')), '[^[:alnum:]]', '', 'g'), '')
      ) is not null
      and regexp_replace(lower(trim(p.display_name)), '[^[:alnum:]]', '', 'g')
        <> coalesce(
          nullif(regexp_replace(lower(trim(u.raw_user_meta_data ->> 'full_name')), '[^[:alnum:]]', '', 'g'), ''),
          nullif(regexp_replace(lower(trim(u.raw_user_meta_data ->> 'name')), '[^[:alnum:]]', '', 'g'), '')
        )
      then 'Google name differs from entered name.' else null end
from auth.users u
where u.id = p.user_id
  and (u.raw_app_meta_data ->> 'provider' = 'google'
       or (u.raw_app_meta_data -> 'providers') ? 'google');

create index if not exists game_profiles_review_queue_idx
  on public.game_profiles (review_status, updated_at desc)
  where review_status in ('pending', 'high_priority');

-- Daily admin review queue (run in Supabase SQL Editor):
-- SELECT email, google_name, display_name, phone, name_mismatch,
--        review_status, review_reason, created_at, updated_at
-- FROM public.game_profiles
-- WHERE review_status IN ('pending', 'high_priority')
-- ORDER BY CASE review_status WHEN 'high_priority' THEN 0 ELSE 1 END, updated_at DESC;

-- Mark a suspicious account for priority review (replace the email):
-- UPDATE public.game_profiles
-- SET review_status = 'high_priority',
--     review_reason = 'Suspicious identity details — admin verification requested'
-- WHERE lower(email) = lower('player@example.com');

-- Reject an account after admin verification (blocks this account from the game):
-- UPDATE public.game_profiles
-- SET review_status = 'rejected', reviewed_at = now(),
--     review_reason = 'Identity rejected by admin'
-- WHERE lower(email) = lower('player@example.com');

-- Mark an account reviewed without affecting scores:
-- UPDATE public.game_profiles
-- SET review_status = 'reviewed', reviewed_at = now()
-- WHERE lower(email) = lower('player@example.com');
