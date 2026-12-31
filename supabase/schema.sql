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
  custom_bg_url text,
  created_at timestamptz not null default now()
);

-- Tambah kolom nav_icons & custom_bg_url jika tabel profiles sudah dibuat sebelumnya
alter table public.profiles add column if not exists nav_icons jsonb;
alter table public.profiles add column if not exists custom_bg_url text;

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

-- 5b. Tabel daily_tasks (Tasklist & Checkbox Harian / To-do)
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

-- 5c. Tabel habits (Habit Tracker)
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  scope text not null check (scope in ('me', 'partner', 'couple')) default 'me',
  title text not null,
  dream_tag text not null check (dream_tag in ('D', 'R', 'E', 'A', 'M')) default 'R',
  target_per_week integer not null default 5 check (target_per_week >= 1 and target_per_week <= 7),
  completed_dates jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 5d. Tabel period_logs (Health — Jadwal Menstruasi & Gejala)
create table if not exists public.period_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  start_date date not null,
  end_date date,
  cycle_length integer not null default 28,
  period_length integer not null default 5,
  flow_level text not null check (flow_level in ('ringan', 'sedang', 'deras')) default 'sedang',
  pain_level integer not null default 1 check (pain_level >= 0 and pain_level <= 5),
  symptoms jsonb not null default '[]'::jsonb,
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- 5e. Tabel fitness_logs (Fitness & Olahraga)
create table if not exists public.fitness_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  scope text not null check (scope in ('me', 'partner', 'couple')) default 'me',
  activity_date date not null default current_date,
  workout_type text not null default 'Lari',
  title text not null,
  duration_minutes integer not null default 30,
  calories integer not null default 180,
  intensity text not null check (intensity in ('ringan', 'sedang', 'tinggi')) default 'sedang',
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- 5f. Tabel finance_entries (Keuangan & Tabungan)
create table if not exists public.finance_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  scope text not null check (scope in ('me', 'partner', 'couple')) default 'couple',
  entry_date date not null default current_date,
  type text not null check (type in ('income', 'expense')) default 'expense',
  category text not null default 'Makan & Date',
  title text not null,
  amount numeric not null default 0,
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- 5g. Tabel notes (Catatan & Jurnal)
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  scope text not null check (scope in ('me', 'partner', 'couple')) default 'me',
  category text not null default 'Umum',
  title text not null,
  content text not null default '',
  is_pinned boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 6. Hak Akses (GRANT) untuk role authenticated & anon
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.reflections_2026 to authenticated;
grant select, insert, update, delete on table public.goals to authenticated;
grant select, insert, update, delete on table public.calendar_events to authenticated;
grant select, insert, update, delete on table public.daily_tasks to authenticated;
grant select, insert, update, delete on table public.habits to authenticated;
grant select, insert, update, delete on table public.period_logs to authenticated;
grant select, insert, update, delete on table public.fitness_logs to authenticated;
grant select, insert, update, delete on table public.finance_entries to authenticated;
grant select, insert, update, delete on table public.notes to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.is_whitelisted_couple() to authenticated;

-- 7. Aktifkan Row Level Security (RLS) di seluruh tabel
alter table public.profiles enable row level security;
alter table public.reflections_2026 enable row level security;
alter table public.goals enable row level security;
alter table public.calendar_events enable row level security;
alter table public.daily_tasks enable row level security;
alter table public.habits enable row level security;
alter table public.period_logs enable row level security;
alter table public.fitness_logs enable row level security;
alter table public.finance_entries enable row level security;
alter table public.notes enable row level security;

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

drop policy if exists "Couple whitelist full access on habits" on public.habits;
create policy "Couple whitelist full access on habits"
  on public.habits for all
  to authenticated
  using (public.is_whitelisted_couple())
  with check (public.is_whitelisted_couple());

drop policy if exists "Couple whitelist full access on period_logs" on public.period_logs;
create policy "Couple whitelist full access on period_logs"
  on public.period_logs for all
  to authenticated
  using (public.is_whitelisted_couple())
  with check (public.is_whitelisted_couple());

drop policy if exists "Couple whitelist full access on fitness_logs" on public.fitness_logs;
create policy "Couple whitelist full access on fitness_logs"
  on public.fitness_logs for all
  to authenticated
  using (public.is_whitelisted_couple())
  with check (public.is_whitelisted_couple());

drop policy if exists "Couple whitelist full access on finance_entries" on public.finance_entries;
create policy "Couple whitelist full access on finance_entries"
  on public.finance_entries for all
  to authenticated
  using (public.is_whitelisted_couple())
  with check (public.is_whitelisted_couple());

drop policy if exists "Couple whitelist full access on notes" on public.notes;
create policy "Couple whitelist full access on notes"
  on public.notes for all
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
