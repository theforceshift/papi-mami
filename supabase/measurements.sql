-- Papi Mami: real baby measurements from check-ups (run once in Supabase → SQL Editor).
-- Safe to run again. Only touches pm_ objects.
create table if not exists public.pm_measurements (
  id uuid primary key,
  date date not null,
  length_cm numeric,
  weight_g numeric,
  note text not null default '',
  created_at timestamptz not null default now()
);
alter table public.pm_measurements enable row level security;
drop policy if exists pm_family_all on public.pm_measurements;
create policy pm_family_all on public.pm_measurements for all using (public.pm_is_family()) with check (public.pm_is_family());
