-- GrindLog database setup.
-- Run this once in your Supabase project: Dashboard -> SQL Editor -> New query -> paste -> Run.

-- One row per account, holding that account's GrindLog data as JSON
-- (sessions, tournaments, rakeback, settings, saved reports).
create table if not exists public.user_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Let logged-in users reach the table through the Data API
-- (needed when "Grant API access to new tables automatically" was left off).
grant select, insert, update on public.user_data to authenticated;

-- Row Level Security: every account can only read and write its own row.
alter table public.user_data enable row level security;

drop policy if exists "Read own data" on public.user_data;
create policy "Read own data" on public.user_data
  for select using (auth.uid() = user_id);

drop policy if exists "Insert own data" on public.user_data;
create policy "Insert own data" on public.user_data
  for insert with check (auth.uid() = user_id);

drop policy if exists "Update own data" on public.user_data;
create policy "Update own data" on public.user_data
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
