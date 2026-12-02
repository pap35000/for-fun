-- GrindLog admin panel: admins, blocking, app-wide defaults and announcements.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run (after schema.sql and profiles.sql).
-- Safe to run again. It never deletes players' data; only the admin "delete account" button does, one account at a time.
--
-- Then make yourself an admin (change the email):
--   insert into public.admins (user_id) select id from auth.users where email = 'you@example.com' on conflict do nothing;

-- ---------- who is an admin ----------
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
-- No policies: nobody can read or change this table through the app, only through the SQL Editor.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- ---------- blocking ----------
alter table public.profiles add column if not exists blocked boolean not null default false;

create or replace function public.is_blocked()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select blocked from public.profiles where id = auth.uid()), false);
$$;
revoke all on function public.is_blocked() from public;
grant execute on function public.is_blocked() to authenticated;

-- Players can't change their own "blocked" flag.
create or replace function public.protect_blocked()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.blocked is distinct from old.blocked and not public.is_admin() and auth.uid() is not null then
    raise exception 'Only an admin can change this';
  end if;
  return new;
end;
$$;
drop trigger if exists profiles_protect_blocked on public.profiles;
create trigger profiles_protect_blocked
  before update on public.profiles
  for each row execute function public.protect_blocked();

-- A blocked player can't read or save their data.
drop policy if exists "Read own data" on public.user_data;
create policy "Read own data" on public.user_data
  for select using (auth.uid() = user_id and not public.is_blocked());
drop policy if exists "Insert own data" on public.user_data;
create policy "Insert own data" on public.user_data
  for insert with check (auth.uid() = user_id and not public.is_blocked());
drop policy if exists "Update own data" on public.user_data;
create policy "Update own data" on public.user_data
  for update using (auth.uid() = user_id and not public.is_blocked()) with check (auth.uid() = user_id and not public.is_blocked());

-- ---------- app-wide settings: defaults for new players, announcement ----------
create table if not exists public.app_config (
  id int primary key default 1 check (id = 1),
  default_settings jsonb not null default '{}'::jsonb,
  announcement text not null default '',
  announcement_updated_at timestamptz not null default now()
);
insert into public.app_config (id) values (1) on conflict (id) do nothing;
alter table public.app_config enable row level security;
grant select on public.app_config to anon, authenticated;
grant update on public.app_config to authenticated;

drop policy if exists "Anyone reads app config" on public.app_config;
create policy "Anyone reads app config" on public.app_config for select using (true);
drop policy if exists "Admins update app config" on public.app_config;
create policy "Admins update app config" on public.app_config
  for update using (public.is_admin()) with check (public.is_admin());

-- ---------- admin-only views of the data ----------
-- Total spent on a list of tournament entries (buy-in x bullets + add-ons).
create or replace function public.entries_buy_ins(entries jsonb)
returns numeric
language sql
immutable
set search_path = ''
as $$
  select coalesce(sum(
    (coalesce((e ->> 'buyInPrize')::numeric, 0) + coalesce((e ->> 'buyInRake')::numeric, 0))
      * (1 + coalesce((e ->> 'reEntries')::numeric, 0))
    + coalesce((e ->> 'addOnCost')::numeric, 0)
  ), 0)
  from jsonb_array_elements(coalesce(entries, '[]'::jsonb)) as e;
$$;

create or replace function public.admin_users()
returns table (
  id uuid,
  username text,
  email text,
  date_of_birth date,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  last_saved_at timestamptz,
  sessions int,
  tournaments int,
  buy_ins numeric,
  blocked boolean,
  is_admin boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only';
  end if;
  return query
    select
      u.id,
      p.username,
      u.email::text,
      p.date_of_birth,
      u.created_at,
      u.last_sign_in_at,
      d.updated_at,
      coalesce(jsonb_array_length(d.data -> 'sessions'), 0),
      coalesce(jsonb_array_length(d.data -> 'entries'), 0),
      public.entries_buy_ins(d.data -> 'entries'),
      coalesce(p.blocked, false),
      exists (select 1 from public.admins a where a.user_id = u.id)
    from auth.users u
    left join public.profiles p on p.id = u.id
    left join public.user_data d on d.user_id = u.id
    order by u.created_at desc;
end;
$$;
revoke all on function public.admin_users() from public;
grant execute on function public.admin_users() to authenticated;

-- Per day for the last `days` days: sign-ups and players who played a session that day.
create or replace function public.admin_activity(days int default 30)
returns table (day date, signups int, players int)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only';
  end if;
  return query
    with span as (
      select generate_series(current_date - (days - 1), current_date, interval '1 day')::date as day
    ),
    played as (
      select distinct d.user_id, ((s ->> 'startedAt')::timestamptz)::date as day
      from public.user_data d, jsonb_array_elements(coalesce(d.data -> 'sessions', '[]'::jsonb)) as s
      where s ->> 'startedAt' is not null
    )
    select
      span.day,
      (select count(*)::int from auth.users u where u.created_at::date = span.day),
      (select count(*)::int from played where played.day = span.day)
    from span
    order by span.day;
end;
$$;
revoke all on function public.admin_activity(int) from public;
grant execute on function public.admin_activity(int) to authenticated;

create or replace function public.admin_set_blocked(target uuid, value boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only';
  end if;
  if target = auth.uid() then
    raise exception 'You cannot block yourself';
  end if;
  update public.profiles set blocked = value where id = target;
end;
$$;
revoke all on function public.admin_set_blocked(uuid, boolean) from public;
grant execute on function public.admin_set_blocked(uuid, boolean) to authenticated;

-- Deletes an account and all its data (profile and sessions go with it).
create or replace function public.admin_delete_user(target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only';
  end if;
  if target = auth.uid() then
    raise exception 'You cannot delete your own account here';
  end if;
  delete from auth.users where id = target;
end;
$$;
revoke all on function public.admin_delete_user(uuid) from public;
grant execute on function public.admin_delete_user(uuid) to authenticated;
