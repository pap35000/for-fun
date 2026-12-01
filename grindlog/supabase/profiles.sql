-- GrindLog profiles: username and date of birth for each account.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run (after schema.sql).
-- Safe to run again: it only (re)creates the profiles table's rules and functions, it never deletes data.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  date_of_birth date not null,
  created_at timestamptz not null default now()
);

-- Usernames are unique, ignoring upper/lower case ("Ace" and "ace" are the same name).
create unique index if not exists profiles_username_lower_idx on public.profiles (lower(username));

-- Rules checked by the database itself, so they can't be skipped.
create or replace function public.validate_profile()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.username !~ '^[A-Za-z0-9_]{3,20}$' then
    raise exception 'Username must be 3-20 letters, numbers or underscores';
  end if;
  if new.date_of_birth > current_date then
    raise exception 'Date of birth is in the future';
  end if;
  if new.date_of_birth > (current_date - interval '18 years')::date then
    raise exception 'You must be at least 18 years old';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_validate on public.profiles;
create trigger profiles_validate
  before insert or update on public.profiles
  for each row execute function public.validate_profile();

-- When someone registers, create their profile from the username and date of birth
-- they typed in the form (sent as sign-up metadata). Works with email confirmation on.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.raw_user_meta_data ? 'username' then
    insert into public.profiles (id, username, date_of_birth)
    values (
      new.id,
      new.raw_user_meta_data ->> 'username',
      (new.raw_user_meta_data ->> 'date_of_birth')::date
    );
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Lets the register form check whether a username is free, without revealing anything else.
create or replace function public.username_available(name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (select 1 from public.profiles where lower(username) = lower(name));
$$;

revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;

-- Each account can only see and change its own profile.
alter table public.profiles enable row level security;
grant select, insert, update on public.profiles to authenticated;

drop policy if exists "Read own profile" on public.profiles;
create policy "Read own profile" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "Insert own profile" on public.profiles;
create policy "Insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "Update own profile" on public.profiles;
create policy "Update own profile" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
