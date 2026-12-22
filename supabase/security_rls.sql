-- =============================================================================
-- OpenNet Academy — Hardened Production Postgres / Supabase RLS Schema
-- File: supabase/security_rls.sql
-- =============================================================================
-- Run in Supabase Dashboard → SQL Editor → New Query → Run.
--
-- SESSION POLICY:
--   • Persistent sessions stay active with automatic token refresh so learner progress saves continuously.
--   • Users can sign out locally or across all devices (`scope: 'global'`) anytime from Account.
--   • Enable Email provider (Passwordless Magic Link + 6-digit OTP via `{{ .ConfirmationURL }}` + `{{ .Token }}`).
--
-- SECURITY DESIGN:
--   • `ENABLE ROW LEVEL SECURITY` + `FORCE ROW LEVEL SECURITY` on EVERY public user table.
--   • Simple, fast initPlan-cached policies: `user_id = (select auth.uid())` / `id = (select auth.uid())`.
--   • Explicit B-tree indexes on every policy column (`user_id`, `id`) and `cert_id` lookup columns.
--   • Explicit role clauses (`TO authenticated` / `TO anon`), never deprecated `auth.role()`.
--   • Least-privilege grants: zero `TRUNCATE`, `REFERENCES`, or `TRIGGER` for `anon`/`authenticated`.
--   • ZERO direct client INSERT/UPDATE/DELETE into `certificates` — minting goes ONLY through
--     the `SECURITY DEFINER` RPC `public.issue_master_certificate(...)`, which checks `auth.uid()`
--     and verifies all 30/30 steps completed server-side.
--   • Public Verify page calls `public.verify_certificate_by_id(p_cert_id)` — returns minimal
--     non-PII fields by EXACT cert_id only (zero emails, zero user_ids, zero table listing).
-- =============================================================================

-- 1. PROFILES (private per-user display name; never used for authorization)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_id on public.profiles using btree (id);

alter table public.profiles enable row level security;
alter table public.profiles force row level security;
revoke all on public.profiles from public, anon, authenticated;
grant select, insert, update on public.profiles to authenticated;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()));

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (id = (select auth.uid()));

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- 2. STEP PROGRESS (private per-user sequential progress, Steps 1–30)
create table if not exists public.step_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  step_number smallint not null check (step_number between 1 and 30),
  slides_visited text[] not null default '{}',
  slides_done boolean not null default false,
  best_quiz_score smallint not null default 0 check (best_quiz_score between 0 and 100),
  quiz_attempts integer not null default 0 check (quiz_attempts >= 0),
  challenge_passed boolean not null default false,
  challenge_score smallint not null default 0 check (challenge_score between 0 and 100),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, step_number)
);

create index if not exists idx_step_progress_user on public.step_progress using btree (user_id);

alter table public.step_progress enable row level security;
alter table public.step_progress force row level security;
revoke all on public.step_progress from public, anon, authenticated;
grant select, insert, update, delete on public.step_progress to authenticated;

drop policy if exists "step_progress_select_own" on public.step_progress;
create policy "step_progress_select_own"
  on public.step_progress for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "step_progress_insert_own" on public.step_progress;
create policy "step_progress_insert_own"
  on public.step_progress for insert
  to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "step_progress_update_own" on public.step_progress;
create policy "step_progress_update_own"
  on public.step_progress for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "step_progress_delete_own" on public.step_progress;
create policy "step_progress_delete_own"
  on public.step_progress for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- 3. CERTIFICATES (private vault; mint ONLY via SECURITY DEFINER RPC below)
create table if not exists public.certificates (
  cert_id text primary key check (cert_id ~ '^ONA-MASTER-[A-Z0-9]{4,8}$'),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  holder_name text not null check (char_length(trim(holder_name)) between 2 and 80),
  overall_score smallint not null check (overall_score between 80 and 100),
  steps_completed smallint not null check (steps_completed = 30),
  sha256_hash text not null check (sha256_hash ~ '^[a-fA-F0-9]{64}$'),
  issued_at timestamptz not null default now(),
  revoked boolean not null default false
);

-- Explicit B-tree indexes on RLS policy column (`user_id`) and exact lookup column (`cert_id`)
create index if not exists idx_certificates_user_id on public.certificates using btree (user_id);
create index if not exists idx_certificates_cert_id on public.certificates using btree (cert_id);

alter table public.certificates enable row level security;
alter table public.certificates force row level security;
revoke all on public.certificates from public, anon, authenticated;
grant select on public.certificates to authenticated;

drop policy if exists "certificates_select_own" on public.certificates;
create policy "certificates_select_own"
  on public.certificates for select
  to authenticated
  using (user_id = (select auth.uid()));

-- 4. LOCK DOWN LEGACY TABLES (if present on upgraded databases)
do $$
begin
  if to_regclass('public.master_certificates') is not null then
    execute 'create index if not exists idx_master_certificates_user on public.master_certificates using btree (user_id)';
    execute 'alter table public.master_certificates enable row level security';
    execute 'alter table public.master_certificates force row level security';
    execute 'revoke all on public.master_certificates from public, anon, authenticated';
    execute 'grant select on public.master_certificates to authenticated';
    execute 'drop policy if exists "master_certificates_insert_own" on public.master_certificates';
    execute 'drop policy if exists "master_certificates_select_own" on public.master_certificates';
    execute 'create policy "master_certificates_select_own" on public.master_certificates for select to authenticated using (user_id = (select auth.uid()))';
  end if;

  if to_regclass('public.certificate_verifications') is not null then
    execute 'create index if not exists idx_certificate_verifications_cert_id on public.certificate_verifications using btree (cert_id)';
    execute 'alter table public.certificate_verifications enable row level security';
    execute 'alter table public.certificate_verifications force row level security';
    execute 'revoke all on public.certificate_verifications from public, anon, authenticated';
    execute 'drop policy if exists "certificate_verifications_public_read" on public.certificate_verifications';
  end if;
end $$;

-- 5. SERVER-VALIDATED CERTIFICATE ISSUANCE (SECURITY DEFINER)
create or replace function public.issue_master_certificate(
  p_holder_name text,
  p_cert_id text,
  p_sha256 text
)
returns table (
  cert_id text,
  holder_name text,
  overall_score smallint,
  steps_completed smallint,
  sha256_hash text,
  issued_at timestamptz,
  revoked boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_clean_name text := trim(regexp_replace(coalesce(p_holder_name, ''), '[[:cntrl:]<>`''"\\{}[\]|;$^~=*+]', '', 'g'));
  v_completed integer;
  v_avg_score smallint;
begin
  if v_uid is null then
    raise exception 'Authentication required to issue a verified Master Certificate.';
  end if;

  if char_length(v_clean_name) < 2 or char_length(v_clean_name) > 80 then
    raise exception 'Learner name must be between 2 and 80 characters.';
  end if;

  if p_cert_id !~ '^ONA-MASTER-[A-Z0-9]{4,8}$' then
    raise exception 'Invalid certificate ID format.';
  end if;

  if p_sha256 !~ '^[a-fA-F0-9]{64}$' then
    raise exception 'Invalid SHA-256 digest format.';
  end if;

  select
    count(*)::integer,
    round(avg(sp.best_quiz_score * 0.65 + sp.challenge_score * 0.35))::smallint
  into v_completed, v_avg_score
  from public.step_progress sp
  where sp.user_id = v_uid
    and sp.step_number between 1 and 30
    and sp.slides_done = true
    and sp.best_quiz_score >= 80
    and sp.challenge_passed = true;

  if coalesce(v_completed, 0) < 30 then
    raise exception 'Master Certificate requires all 30/30 steps completed (found %/30).', coalesce(v_completed, 0);
  end if;

  insert into public.certificates (
    cert_id, user_id, holder_name, overall_score, steps_completed, sha256_hash
  ) values (
    p_cert_id, v_uid, v_clean_name, greatest(80, least(100, coalesce(v_avg_score, 80))), 30, lower(p_sha256)
  )
  on conflict (user_id) do update
    set holder_name = excluded.holder_name,
        overall_score = excluded.overall_score,
        sha256_hash = excluded.sha256_hash
    where public.certificates.revoked = false;

  return query
  select c.cert_id, c.holder_name, c.overall_score, c.steps_completed, c.sha256_hash, c.issued_at, c.revoked
  from public.certificates c
  where c.user_id = v_uid;
end;
$$;

revoke all on function public.issue_master_certificate(text, text, text) from public, anon;
grant execute on function public.issue_master_certificate(text, text, text) to authenticated;

-- 6. PUBLIC NON-PII VERIFICATION RPC (EXACT cert_id lookup ONLY — blocks listing users/emails!)
create or replace function public.verify_certificate_by_id(p_cert_id text)
returns table (
  cert_id text,
  holder_name text,
  overall_score smallint,
  steps_completed smallint,
  sha256_hash text,
  issued_at timestamptz,
  revoked boolean
)
language sql
security definer
set search_path = ''
stable
as $$
  select c.cert_id, c.holder_name, c.overall_score, c.steps_completed, c.sha256_hash, c.issued_at, c.revoked
  from public.certificates c
  where c.cert_id = upper(trim(coalesce(p_cert_id, '')))
  limit 1;
$$;

revoke all on function public.verify_certificate_by_id(text) from public;
grant execute on function public.verify_certificate_by_id(text) to anon, authenticated;

-- 7. UPDATED_AT TRIGGER (security invoker, empty search_path)
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_touch on public.profiles;
create trigger trg_profiles_touch
  before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_step_progress_touch on public.step_progress;
create trigger trg_step_progress_touch
  before update on public.step_progress
  for each row execute function public.touch_updated_at();

-- 8. HARDEN HELPER EVENT TRIGGER FUNCTION
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    execute 'revoke execute on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end $$;
