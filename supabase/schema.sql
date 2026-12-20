-- =============================================================================
-- OpenNet Academy — Hardened Supabase Postgres Schema (24-Step Sequential Path)
-- =============================================================================
-- Follows Supabase RLS & Postgres Best Practices:
--   • RLS enabled on every table in `public`.
--   • Explicit role clauses (`TO authenticated` / `TO anon`), never `auth.role()`.
--   • Ownership predicates wrapped in `(select auth.uid())` for initPlan caching.
--   • UPDATE policies enforce both `USING` and `WITH CHECK` (+ SELECT policy).
--   • Non-PII verification ledger exposes zero email / user_id fields.
--   • Trigger function lives in non-exposed `private` schema with auth.uid() guard.
-- =============================================================================

create table if not exists public.step_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  step_number smallint not null check (step_number between 1 and 24),
  slides_visited text[] not null default '{}',
  slides_done boolean not null default false,
  best_quiz_score smallint not null default 0 check (best_quiz_score between 0 and 100),
  quiz_attempts integer not null default 0,
  challenge_passed boolean not null default false,
  challenge_score smallint not null default 0 check (challenge_score between 0 and 100),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, step_number)
);

create index if not exists idx_step_progress_user on public.step_progress (user_id);

alter table public.step_progress enable row level security;
revoke all on public.step_progress from anon;
grant select, insert, update, delete on public.step_progress to authenticated;

create policy "step_progress_select_own"
  on public.step_progress for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "step_progress_insert_own"
  on public.step_progress for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "step_progress_update_own"
  on public.step_progress for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "step_progress_delete_own"
  on public.step_progress for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Private certificate vault (one Master Certificate per learner)
create table if not exists public.master_certificates (
  id text primary key check (id ~ '^ONA-MASTER-[A-Z0-9]{4,8}$'),
  user_id uuid not null references auth.users (id) on delete cascade,
  holder_name text not null check (char_length(trim(holder_name)) between 2 and 80),
  overall_score smallint not null check (overall_score between 80 and 100),
  steps_completed smallint not null check (steps_completed = 24),
  sha256_hash text not null check (char_length(sha256_hash) = 64),
  issued_at timestamptz not null default now(),
  revoked boolean not null default false,
  unique (user_id)
);

create index if not exists idx_master_certificates_user on public.master_certificates (user_id);

alter table public.master_certificates enable row level security;
revoke all on public.master_certificates from anon;
grant select, insert on public.master_certificates to authenticated;

create policy "master_certificates_select_own"
  on public.master_certificates for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "master_certificates_insert_own"
  on public.master_certificates for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- Public-safe verification lookup (zero email / zero user_id exposure)
create table if not exists public.certificate_verifications (
  cert_id text primary key references public.master_certificates (id) on delete cascade,
  holder_name text not null,
  overall_score smallint not null,
  steps_completed smallint not null,
  sha256_hash text not null,
  issued_at timestamptz not null,
  revoked boolean not null default false
);

alter table public.certificate_verifications enable row level security;
revoke insert, update, delete on public.certificate_verifications from anon, authenticated;
grant select on public.certificate_verifications to anon, authenticated;

create policy "certificate_verifications_public_read"
  on public.certificate_verifications for select
  to anon, authenticated
  using (true);

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.sync_master_verification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or new.user_id <> (select auth.uid()) then
    raise exception 'Unauthorized certificate sync';
  end if;

  insert into public.certificate_verifications (
    cert_id, holder_name, overall_score, steps_completed, sha256_hash, issued_at, revoked
  ) values (
    new.id, new.holder_name, new.overall_score, new.steps_completed, new.sha256_hash, new.issued_at, new.revoked
  )
  on conflict (cert_id) do nothing;
  return new;
end;
$$;

revoke execute on function private.sync_master_verification() from public, anon, authenticated;

drop trigger if exists trg_sync_master_verification on public.master_certificates;
create trigger trg_sync_master_verification
  after insert on public.master_certificates
  for each row execute function private.sync_master_verification();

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

drop trigger if exists trg_step_progress_touch on public.step_progress;
create trigger trg_step_progress_touch
  before update on public.step_progress
  for each row execute function public.touch_updated_at();
