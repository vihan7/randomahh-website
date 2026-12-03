-- Enable Anonymous Sign-Ins in Supabase Authentication settings.
-- This starter schema is for player profile persistence; current browser prototype
-- uses local saves and Realtime presence. Do not expose service_role keys.
create table if not exists public.island_profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 coins integer not null default 100 check (coins >= 0),
 level integer not null default 1 check (level >= 1),
 inventory jsonb not null default '{"wood":0,"stone":0,"iron":0,"gems":0}'::jsonb,
 updated_at timestamptz not null default now()
);
alter table public.island_profiles enable row level security;
create policy "Read island profiles" on public.island_profiles for select to authenticated using (true);
create policy "Insert own island profile" on public.island_profiles for insert to authenticated with check (auth.uid() = id);
create policy "Update own island profile" on public.island_profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
