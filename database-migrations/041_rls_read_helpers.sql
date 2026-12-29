-- 041: fast reads for chores and chore_completions under RLS
--
-- The SELECT policies on chore_completions joined chores and children, and
-- those tables carry their own RLS, so Postgres expanded policy inside policy:
-- a one-row read planned ~150 lines and spent ~0.4s planning. A dashboard
-- fires several of these at once and on 2026-12-29 they started hitting the
-- 8s statement_timeout for `authenticated` (PostgREST 500, code 57014).
--
-- Who can read what does not change: your own children's chores and
-- completions, plus those of any family you belong to (family_members).
-- The helpers are SECURITY DEFINER so their lookups skip the nested RLS; they
-- only ever return ids for auth.uid(), and an anonymous caller gets none.
-- Write policies (INSERT/UPDATE/DELETE) are untouched.

create or replace function public.rls_my_child_ids()
returns setof uuid
language sql stable security definer
set search_path = public
as $$
  select c.id from public.children c where c.user_id = (select auth.uid())
  union
  select c.id
  from public.children c
  join public.family_members fm on fm.family_id = c.user_id
  where fm.user_id = (select auth.uid())
$$;

create or replace function public.rls_my_chore_ids()
returns setof uuid
language sql stable security definer
set search_path = public
as $$
  select ch.id from public.chores ch where ch.child_id in (select public.rls_my_child_ids())
$$;

revoke all on function public.rls_my_child_ids() from public;
revoke all on function public.rls_my_chore_ids() from public;
grant execute on function public.rls_my_child_ids() to anon, authenticated;
grant execute on function public.rls_my_chore_ids() to anon, authenticated;

-- chores: two permissive SELECT policies become one
drop policy if exists "Users can view chores for own children" on public.chores;
drop policy if exists "Family members can view chores" on public.chores;
create policy "View chores of own or shared children" on public.chores
  for select using (child_id in (select public.rls_my_child_ids()));

-- chore_completions: same
drop policy if exists "Users can view completions for own children" on public.chore_completions;
drop policy if exists "Family members can view completions" on public.chore_completions;
create policy "View completions of own or shared children" on public.chore_completions
  for select using (chore_id in (select public.rls_my_chore_ids()));
