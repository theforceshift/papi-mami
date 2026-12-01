-- Papi Mami: run this once in Supabase → SQL Editor.
-- Only the e-mails listed in allowed_users can read or write anything.

create table if not exists public.allowed_users (
  email text primary key
);

-- 👉 Replace with your two e-mails, then run.
insert into public.allowed_users (email) values
  ('papi@example.com'),
  ('mami@example.com')
on conflict do nothing;

create or replace function public.is_family() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.allowed_users
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

create table if not exists public.expenses (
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

create table if not exists public.journal_entries (
  id uuid primary key,
  date date not null,
  mood text not null,
  tags text[] not null default '{}',
  text text not null default '',
  photos text[] not null default '{}',
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid()
);

create table if not exists public.milestones (
  id uuid primary key,
  date date not null,
  title text not null,
  photo text,
  journal_id uuid references public.journal_entries(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  due_date date,
  monthly_budget bigint not null default 5000000
);

alter table public.allowed_users enable row level security;
alter table public.expenses enable row level security;
alter table public.journal_entries enable row level security;
alter table public.milestones enable row level security;
alter table public.settings enable row level security;

drop policy if exists family_all on public.expenses;
create policy family_all on public.expenses for all using (public.is_family()) with check (public.is_family());
drop policy if exists family_all on public.journal_entries;
create policy family_all on public.journal_entries for all using (public.is_family()) with check (public.is_family());
drop policy if exists family_all on public.milestones;
create policy family_all on public.milestones for all using (public.is_family()) with check (public.is_family());
drop policy if exists family_all on public.settings;
create policy family_all on public.settings for all using (public.is_family()) with check (public.is_family());
-- allowed_users has no policy on purpose: nobody can read or change it from the app.

-- Private bucket for bills, journal photos and milestone photos.
insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do nothing;

drop policy if exists family_photos on storage.objects;
create policy family_photos on storage.objects for all
  using (bucket_id = 'photos' and public.is_family())
  with check (bucket_id = 'photos' and public.is_family());
