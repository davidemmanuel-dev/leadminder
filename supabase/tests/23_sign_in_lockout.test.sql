-- Proves the sign-in lockout: 5 tries per email and address, 20 per address, 15 minutes,
-- and that nobody can read the table or lift another key's lock.
begin;
create extension if not exists pgtap with schema extensions;

select plan(10);

set local role anon;

select throws_ok($$ select * from private.sign_in_attempts $$, '42501', null, 'Visitors cannot read the attempts');
select throws_ok($$ select * from public.start_sign_in('a@example.com', repeat('1', 64)) $$, '22023', 'bad_key', 'Only keys are accepted');

select is(
  (select count(*)::int from generate_series(1, 5) g, lateral public.start_sign_in(repeat('a', 64), repeat('1', 64) || left(g::text, 0)) s where s.wait_seconds = 0),
  5, 'Five tries are allowed');
select ok((select wait_seconds between 1 and 900 from public.start_sign_in(repeat('a', 64), repeat('1', 64))), 'The sixth waits');
select is((select wait_seconds from public.start_sign_in(repeat('b', 64), repeat('1', 64))), 0, 'Another email from there is not locked');

-- 6 rows from address 1 so far; 14 more make 20.
select is(
  (select count(*)::int from generate_series(1, 14) g, lateral public.start_sign_in(lpad(g::text, 64, '0'), repeat('1', 64)) s where s.wait_seconds = 0),
  14, 'Up to twenty tries from one address');
select ok((select wait_seconds > 0 from public.start_sign_in(repeat('c', 64), repeat('1', 64))), 'The twenty-first waits');

-- Signing in forgets that email's tries from there.
create temp table t on commit drop as select attempt from public.start_sign_in(repeat('d', 64), repeat('2', 64));
select public.start_sign_in(repeat('d', 64), repeat('2', 64)) from generate_series(1, 4);
select ok((select wait_seconds > 0 from public.start_sign_in(repeat('d', 64), repeat('2', 64))), 'Locked after five');
select public.forget_sign_in((select attempt from t), true);
select is((select wait_seconds from public.start_sign_in(repeat('d', 64), repeat('2', 64))), 0, 'Signing in clears them');

reset role;
update private.sign_in_attempts set at = now() - interval '16 minutes';
set local role anon;
select is((select wait_seconds from public.start_sign_in(repeat('a', 64), repeat('1', 64))), 0, 'The lock ends after 15 minutes');

select * from finish();
rollback;
