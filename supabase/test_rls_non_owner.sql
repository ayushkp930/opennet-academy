-- =============================================================================
-- OpenNet Academy — Automated Non-Owner Role RLS Verification Suite
-- File: supabase/test_rls_non_owner.sql
-- =============================================================================
-- Runs strictly inside a ROLLBACK transaction: zero test rows persist.
-- Simulates non-owner roles (`authenticated` & `anon`) with dummy JWT claims
-- for User A and User B and records PASS/FAIL for every assertion.
-- =============================================================================

begin;

create temp table rls_test_results (
  test_no integer not null,
  role_tested text not null,
  test_name text not null,
  expected text not null,
  actual text not null,
  status text not null
) on commit drop;

grant select, insert on rls_test_results to authenticated, anon;

-- Seed two dummy users in auth.users (rolled back at end)
insert into auth.users (id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('11111111-1111-4111-8111-111111111111', 'authenticated', 'authenticated', 'rls-a@test.invalid', '{}'::jsonb, '{}'::jsonb, now(), now()),
  ('22222222-2222-4222-8222-222222222222', 'authenticated', 'authenticated', 'rls-b@test.invalid', '{}'::jsonb, '{}'::jsonb, now(), now())
on conflict (id) do nothing;

-- Seed profiles + 30/30 complete steps for User A, 2/30 for User B
insert into public.profiles (id, display_name)
values
  ('11111111-1111-4111-8111-111111111111', 'Test Learner A'),
  ('22222222-2222-4222-8222-222222222222', 'Test Learner B')
on conflict (id) do nothing;

insert into public.step_progress (user_id, step_number, slides_visited, slides_done, best_quiz_score, quiz_attempts, challenge_passed, challenge_score)
select
  '11111111-1111-4111-8111-111111111111'::uuid,
  gs::smallint,
  array['s1','s2','s3','s4','s5'],
  true,
  92::smallint,
  1,
  true,
  90::smallint
from generate_series(1, 30) gs
on conflict (user_id, step_number) do nothing;

insert into public.step_progress (user_id, step_number, slides_visited, slides_done, best_quiz_score, quiz_attempts, challenge_passed, challenge_score)
values
  ('22222222-2222-4222-8222-222222222222', 1, array['s1','s2'], false, 80, 1, false, 0),
  ('22222222-2222-4222-8222-222222222222', 2, array['s1'], false, 0, 0, false, 0)
on conflict (user_id, step_number) do nothing;

-- -------------------- USER A (authenticated, non-owner) --------------------
set local role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);

do $$
declare
  v_cnt integer;
  v_rows integer;
  v_err text;
  v_cert_id text;
begin
  -- 1. User A reads own profile
  select count(*) into v_cnt from public.profiles where id = '11111111-1111-4111-8111-111111111111';
  insert into rls_test_results values (1, 'authenticated (User A)', 'SELECT own profile', '1 row', v_cnt || ' row(s)', case when v_cnt = 1 then 'PASS' else 'FAIL' end);

  -- 2. User A reads own step_progress
  select count(*) into v_cnt from public.step_progress;
  insert into rls_test_results values (2, 'authenticated (User A)', 'SELECT all visible step_progress (isolation)', '30 rows (own only)', v_cnt || ' row(s)', case when v_cnt = 30 then 'PASS' else 'FAIL' end);

  -- 3. User A updates own profile
  update public.profiles set display_name = 'Updated A' where id = '11111111-1111-4111-8111-111111111111';
  get diagnostics v_rows = row_count;
  insert into rls_test_results values (3, 'authenticated (User A)', 'UPDATE own profile', '1 row updated', v_rows || ' row(s) updated', case when v_rows = 1 then 'PASS' else 'FAIL' end);

  -- 4. User A tries to read User B profile
  select count(*) into v_cnt from public.profiles where id = '22222222-2222-4222-8222-222222222222';
  insert into rls_test_results values (4, 'authenticated (User A)', 'SELECT User B profile', '0 rows', v_cnt || ' row(s)', case when v_cnt = 0 then 'PASS' else 'FAIL' end);

  -- 5. User A tries to read User B step_progress
  select count(*) into v_cnt from public.step_progress where user_id = '22222222-2222-4222-8222-222222222222';
  insert into rls_test_results values (5, 'authenticated (User A)', 'SELECT User B step_progress', '0 rows', v_cnt || ' row(s)', case when v_cnt = 0 then 'PASS' else 'FAIL' end);

  -- 6. User A tries to UPDATE User B step_progress
  update public.step_progress set best_quiz_score = 100 where user_id = '22222222-2222-4222-8222-222222222222';
  get diagnostics v_rows = row_count;
  insert into rls_test_results values (6, 'authenticated (User A)', 'UPDATE User B step_progress', '0 rows updated', v_rows || ' row(s) updated', case when v_rows = 0 then 'PASS' else 'FAIL' end);

  -- 7. User A tries to DELETE User B step_progress
  delete from public.step_progress where user_id = '22222222-2222-4222-8222-222222222222';
  get diagnostics v_rows = row_count;
  insert into rls_test_results values (7, 'authenticated (User A)', 'DELETE User B step_progress', '0 rows deleted', v_rows || ' row(s) deleted', case when v_rows = 0 then 'PASS' else 'FAIL' end);

  -- 8. User A tries to INSERT forged row for User B
  v_err := 'no_error';
  begin
    insert into public.step_progress (user_id, step_number, slides_done, best_quiz_score, challenge_passed)
    values ('22222222-2222-4222-8222-222222222222', 9, true, 100, true);
  exception when insufficient_privilege then
    v_err := '42501 RLS violation';
  end;
  insert into rls_test_results values (8, 'authenticated (User A)', 'INSERT forged step_progress for User B', '42501 RLS violation', v_err, case when v_err = '42501 RLS violation' then 'PASS' else 'FAIL' end);

  -- 9. User A tries direct INSERT into certificates (must be blocked; RPC only)
  v_err := 'no_error';
  begin
    insert into public.certificates (cert_id, user_id, holder_name, overall_score, steps_completed, sha256_hash)
    values ('ONA-MASTER-HACK01', '11111111-1111-4111-8111-111111111111', 'Test Learner A', 100, 30, repeat('a', 64));
  exception when insufficient_privilege then
    v_err := '42501 permission denied';
  end;
  insert into rls_test_results values (9, 'authenticated (User A)', 'Direct INSERT into certificates blocked', '42501 permission denied', v_err, case when v_err = '42501 permission denied' then 'PASS' else 'FAIL' end);

  -- 10. User A mints certificate via SECURITY DEFINER RPC (30/30 complete, FORCE RLS ON)
  select cert_id into v_cert_id
  from public.issue_master_certificate('Test Learner A', 'ONA-MASTER-TEST01', repeat('b', 64));
  insert into rls_test_results values (10, 'authenticated (User A)', 'issue_master_certificate RPC (30/30 w/ FORCE RLS)', 'ONA-MASTER-TEST01', coalesce(v_cert_id, 'NULL'), case when v_cert_id = 'ONA-MASTER-TEST01' then 'PASS' else 'FAIL' end);

  -- 11. User A cannot TRUNCATE step_progress
  v_err := 'no_error';
  begin
    truncate table public.step_progress;
  exception when insufficient_privilege then
    v_err := '42501 permission denied';
  end;
  insert into rls_test_results values (11, 'authenticated (User A)', 'TRUNCATE step_progress denied', '42501 permission denied', v_err, case when v_err = '42501 permission denied' then 'PASS' else 'FAIL' end);
end $$;

-- -------------------- USER B (authenticated, non-owner) --------------------
select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);

do $$
declare
  v_cnt integer;
  v_err text;
begin
  -- 12. User B cannot see User A certificate
  select count(*) into v_cnt from public.certificates;
  insert into rls_test_results values (12, 'authenticated (User B)', 'SELECT User A certificates', '0 rows', v_cnt || ' row(s)', case when v_cnt = 0 then 'PASS' else 'FAIL' end);

  -- 13. User B (<30 steps) blocked from minting Master Certificate
  v_err := 'no_error';
  begin
    perform * from public.issue_master_certificate('Test Learner B', 'ONA-MASTER-TEST02', repeat('c', 64));
  exception when raise_exception then
    v_err := sqlerrm;
  end;
  insert into rls_test_results values (13, 'authenticated (User B)', 'issue_master_certificate blocked (<30 steps)', 'requires all 30/30', left(v_err, 60), case when v_err like '%30/30%' then 'PASS' else 'FAIL' end);
end $$;

-- -------------------- ANON (unauthenticated, non-owner) --------------------
set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{"role":"anon"}', true);

do $$
declare
  v_cnt integer;
  v_err text;
  v_holder text;
begin
  -- 14. anon cannot SELECT profiles
  v_err := 'no_error';
  begin
    perform count(*) from public.profiles;
  exception when insufficient_privilege then
    v_err := '42501 permission denied';
  end;
  insert into rls_test_results values (14, 'anon', 'SELECT profiles denied', '42501 permission denied', v_err, case when v_err = '42501 permission denied' then 'PASS' else 'FAIL' end);

  -- 15. anon cannot SELECT step_progress
  v_err := 'no_error';
  begin
    perform count(*) from public.step_progress;
  exception when insufficient_privilege then
    v_err := '42501 permission denied';
  end;
  insert into rls_test_results values (15, 'anon', 'SELECT step_progress denied', '42501 permission denied', v_err, case when v_err = '42501 permission denied' then 'PASS' else 'FAIL' end);

  -- 16. anon cannot SELECT certificates
  v_err := 'no_error';
  begin
    perform count(*) from public.certificates;
  exception when insufficient_privilege then
    v_err := '42501 permission denied';
  end;
  insert into rls_test_results values (16, 'anon', 'SELECT certificates denied', '42501 permission denied', v_err, case when v_err = '42501 permission denied' then 'PASS' else 'FAIL' end);

  -- 17. anon cannot SELECT certificate_verifications
  v_err := 'no_error';
  begin
    perform count(*) from public.certificate_verifications;
  exception when insufficient_privilege then
    v_err := '42501 permission denied';
  end;
  insert into rls_test_results values (17, 'anon', 'SELECT certificate_verifications denied', '42501 permission denied', v_err, case when v_err = '42501 permission denied' then 'PASS' else 'FAIL' end);

  -- 18. anon cannot mint certificate via RPC
  v_err := 'no_error';
  begin
    perform * from public.issue_master_certificate('Anon', 'ONA-MASTER-ANON01', repeat('d', 64));
  exception when insufficient_privilege then
    v_err := '42501 permission denied';
  end;
  insert into rls_test_results values (18, 'anon', 'issue_master_certificate RPC denied', '42501 permission denied', v_err, case when v_err = '42501 permission denied' then 'PASS' else 'FAIL' end);

  -- 19. anon verifies exact valid cert_id (minimal non-PII fields only)
  select holder_name into v_holder from public.verify_certificate_by_id('ONA-MASTER-TEST01');
  insert into rls_test_results values (19, 'anon', 'verify_certificate_by_id exact valid ID', 'Test Learner A', coalesce(v_holder, 'NULL'), case when v_holder = 'Test Learner A' then 'PASS' else 'FAIL' end);

  -- 20. anon gets 0 rows for unknown cert_id (no enumeration)
  select count(*) into v_cnt from public.verify_certificate_by_id('ONA-MASTER-NOPE99');
  insert into rls_test_results values (20, 'anon', 'verify_certificate_by_id unknown ID', '0 rows', v_cnt || ' row(s)', case when v_cnt = 0 then 'PASS' else 'FAIL' end);
end $$;

reset role;
select test_no, role_tested, test_name, expected, actual, status
from rls_test_results
order by test_no;

rollback;
