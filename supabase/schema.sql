-- Papi Mami: run this once in Supabase → SQL Editor.
-- Everything is prefixed pm_ / pm- so it can live inside an existing project
-- (e.g. Virtual Gallery) without touching that app's tables, policies or buckets.
-- Only the e-mails listed in allowed_users can read or write anything.

create table if not exists public.pm_allowed_users (
  email text primary key
);

-- The app logs in with one shared family account (numpad password only).
-- Create that user in Authentication → Users → Add user (email below, Auto Confirm on).
insert into public.pm_allowed_users (email) values
  ('family@papi-mami.app')
on conflict do nothing;

create or replace function public.pm_is_family() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.pm_allowed_users
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

create table if not exists public.pm_expenses (
  id uuid primary key,
  date date not null,
  name text not null,
  amount bigint not null check (amount >= 0),
  category text not null,
  note text not null default '',
  receipt text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid()
);

create table if not exists public.pm_journal_entries (
  id uuid primary key,
  date date not null,
  mood text not null,
  tags text[] not null default '{}',
  text text not null default '',
  photos text[] not null default '{}',
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid()
);

create table if not exists public.pm_milestones (
  id uuid primary key,
  date date not null,
  title text not null,
  photo text,
  journal_id uuid references public.pm_journal_entries(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.pm_settings (
  id int primary key default 1 check (id = 1),
  due_date date,
  monthly_budget bigint not null default 5000000
);
alter table public.pm_settings add column if not exists baby_name text;
alter table public.pm_settings add column if not exists conception_date date;

alter table public.pm_allowed_users enable row level security;
alter table public.pm_expenses enable row level security;
alter table public.pm_journal_entries enable row level security;
alter table public.pm_milestones enable row level security;
alter table public.pm_settings enable row level security;

drop policy if exists pm_family_all on public.pm_expenses;
create policy pm_family_all on public.pm_expenses for all using (public.pm_is_family()) with check (public.pm_is_family());
drop policy if exists pm_family_all on public.pm_journal_entries;
create policy pm_family_all on public.pm_journal_entries for all using (public.pm_is_family()) with check (public.pm_is_family());
drop policy if exists pm_family_all on public.pm_milestones;
create policy pm_family_all on public.pm_milestones for all using (public.pm_is_family()) with check (public.pm_is_family());
drop policy if exists pm_family_all on public.pm_settings;
create policy pm_family_all on public.pm_settings for all using (public.pm_is_family()) with check (public.pm_is_family());
-- allowed_users has no policy on purpose: nobody can read or change it from the app.

-- Real baby measurements from check-ups (also in measurements.sql).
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

-- Private bucket for bills, journal photos and milestone photos.
insert into storage.buckets (id, name, public)
values ('pm-photos', 'pm-photos', false)
on conflict (id) do nothing;

drop policy if exists pm_family_photos on storage.objects;
create policy pm_family_photos on storage.objects for all
  using (bucket_id = 'pm-photos' and public.pm_is_family())
  with check (bucket_id = 'pm-photos' and public.pm_is_family());
