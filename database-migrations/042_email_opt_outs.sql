-- 042: people who asked not to get emails from Ben.
--
-- The founder emails say "reply and I'll stop". Those replies are recorded
-- here (scripts/email-opt-out.ts) and every promotional sender skips them:
-- see lib/admin/email-opt-outs.ts. Keyed by address, stored lowercase.
-- Server-only: RLS is on with no policies.

create table if not exists public.email_opt_outs (
  email text primary key check (email = lower(btrim(email)) and email like '%_@_%'),
  note text,
  created_at timestamptz not null default now()
);

alter table public.email_opt_outs enable row level security;
revoke all on public.email_opt_outs from anon, authenticated;
grant select, insert, update, delete on public.email_opt_outs to service_role;
