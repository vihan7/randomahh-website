-- Run this in Supabase SQL Editor for the Island Tycoons / Blockhouse prototype.
-- Supabase Auth handles passwords. The browser never stores or reads password hashes.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  username_lower text not null unique,
  coins integer not null default 100,
  created_at timestamptz not null default now()
);

create unique index if not exists profiles_username_lower_unique
  on public.profiles (username_lower);

alter table public.profiles enable row level security;

drop policy if exists "Players can view profiles" on public.profiles;
create policy "Players can view profiles"
  on public.profiles for select to authenticated
  using (true);

drop policy if exists "Players can create their own profile" on public.profiles;
create policy "Players can create their own profile"
  on public.profiles for insert to authenticated
  with check (auth.uid() = id);

-- Do not let browsers directly change profile coins or other trusted profile fields.
drop policy if exists "Players can update their own profile" on public.profiles;

create table if not exists public.game_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  save_data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.game_saves enable row level security;

drop policy if exists "Players can read their own game save" on public.game_saves;
create policy "Players can read their own game save"
  on public.game_saves for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Players can create their own game save" on public.game_saves;
create policy "Players can create their own game save"
  on public.game_saves for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Players can update their own game save" on public.game_saves;
create policy "Players can update their own game save"
  on public.game_saves for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
