-- =====================================================================
-- LifeOS — DREAM 2027 Couple Goal & Life Tracker
-- Supabase PostgreSQL Schema + Row Level Security (RLS) + Storage Rules
-- Jalankan skrip ini di Supabase Dashboard -> SQL Editor
-- =====================================================================

-- 1. Helper Function: Whitelist Email Pasangan
-- Ganti dua email di bawah dengan email Google kamu dan pasanganmu!
create or replace function public.is_whitelisted_couple()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) in (
    'ibraveaslam73@gmail.com',
    'belaamelianuralfiani@gmail.com'
  );
$$;

-- 2. Tabel profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text unique not null,
  display_name text not null,
  avatar_url text,
  role text not null check (role in ('partner_a', 'partner_b')) default 'partner_a',
  theme_mode text not null check (theme_mode in ('light', 'dark', 'system')) default 'system',
  accent_color text not null default '#6366f1',
  nav_icons jsonb,
  created_at timestamptz not null default now()
);

-- Tambah kolom nav_icons jika tabel profiles sudah dibuat sebelumnya
alter table public.profiles add column if not exists nav_icons jsonb;

-- 3. Tabel reflections_2026
create table if not exists public.reflections_2026 (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  scope text not null check (scope in ('personal', 'couple')),
  category text not null check (category in ('wins', 'lessons', 'relationship')),
  content text not null,
  updated_at timestamptz not null default now()
);

-- 4. Tabel goals
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles (id) on delete set null,
  scope text not null check (scope in ('me', 'partner', 'couple')) default 'couple',
  parent_goal_id uuid references public.goals (id) on delete set null,
  title text not null,
  description text not null default '',
  priority text not null check (priority in ('primer', 'sekunder', 'tersier')) default 'primer',
  timeframe text not null check (timeframe in ('yearly', 'semiannual', 'quarterly', 'monthly', 'weekly')) default 'yearly',
  dream_tag text not null check (dream_tag in ('D', 'R', 'E', 'A', 'M')) default 'D',
  status text not null check (status in ('todo', 'in_progress', 'done')) default 'todo',
  progress integer not null default 0 check (progress >= 0 and progress <= 100),
  due_date date,
  image_url text,
  created_at timestamptz not null default now()
);

-- 5. Tabel calendar_events
create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  event_date timestamptz not null,
  notes text not null default '',
  image_url text,
  is_recurring boolean not null default false,
  recurrence_rule text check (recurrence_rule in ('weekly', 'monthly', 'quarterly')),
  created_at timestamptz not null default now()
);

-- 5b. Tabel daily_tasks (Tasklist & Checkbox Harian)
create table if not exists public.daily_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  scope text not null check (scope in ('me', 'partner', 'couple')) default 'me',
  task_date date not null default current_date,
  title text not null,
  time_slot text,
  dream_tag text not null check (dream_tag in ('D', 'R', 'E', 'A', 'M')) default 'D',
  is_completed boolean not null default false,
  created_at timestamptz not null default now()
);

-- 6. Hak Akses (GRANT) untuk role authenticated & anon
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.reflections_2026 to authenticated;
grant select, insert, update, delete on table public.goals to authenticated;
grant select, insert, update, delete on table public.calendar_events to authenticated;
grant select, insert, update, delete on table public.daily_tasks to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.is_whitelisted_couple() to authenticated;

-- 7. Aktifkan Row Level Security (RLS) di seluruh tabel
alter table public.profiles enable row level security;
alter table public.reflections_2026 enable row level security;
alter table public.goals enable row level security;
alter table public.calendar_events enable row level security;
alter table public.daily_tasks enable row level security;

-- 8. Kebijakan RLS Whitelist Pasangan
drop policy if exists "Couple whitelist full access on profiles" on public.profiles;
create policy "Couple whitelist full access on profiles"
  on public.profiles for all
  to authenticated
  using (public.is_whitelisted_couple())
  with check (public.is_whitelisted_couple());

drop policy if exists "Couple whitelist full access on reflections_2026" on public.reflections_2026;
create policy "Couple whitelist full access on reflections_2026"
  on public.reflections_2026 for all
  to authenticated
  using (public.is_whitelisted_couple())
  with check (public.is_whitelisted_couple());

drop policy if exists "Couple whitelist full access on goals" on public.goals;
create policy "Couple whitelist full access on goals"
  on public.goals for all
  to authenticated
  using (public.is_whitelisted_couple())
  with check (public.is_whitelisted_couple());

drop policy if exists "Couple whitelist full access on calendar_events" on public.calendar_events;
create policy "Couple whitelist full access on calendar_events"
  on public.calendar_events for all
  to authenticated
  using (public.is_whitelisted_couple())
  with check (public.is_whitelisted_couple());

drop policy if exists "Couple whitelist full access on daily_tasks" on public.daily_tasks;
create policy "Couple whitelist full access on daily_tasks"
  on public.daily_tasks for all
  to authenticated
  using (public.is_whitelisted_couple())
  with check (public.is_whitelisted_couple());

-- 8. Supabase Storage Bucket: goal-images (Hanya WebP, max 2 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'goal-images',
  'goal-images',
  true,
  2097152,
  array['image/webp']
)
on conflict (id) do update
set
  public = true,
  file_size_limit = 2097152,
  allowed_mime_types = array['image/webp'];

drop policy if exists "Couple can read goal images" on storage.objects;
create policy "Couple can read goal images"
  on storage.objects for select
  using (bucket_id = 'goal-images');

drop policy if exists "Couple can upload webp goal images" on storage.objects;
create policy "Couple can upload webp goal images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'goal-images'
    and public.is_whitelisted_couple()
  );

drop policy if exists "Couple can delete goal images" on storage.objects;
create policy "Couple can delete goal images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'goal-images'
    and public.is_whitelisted_couple()
  );
