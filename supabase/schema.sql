-- =========================================================
-- LEXIFLOW SUPABASE SCHEMA
-- Выполни этот скрипт в Supabase Dashboard -> SQL Editor -> New query
-- =========================================================

-- 1. Пользовательские модули (колоды слов)
create table if not exists public.custom_decks (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  title text not null,
  description text not null default '',
  level text not null default 'CUSTOM',
  category text not null default 'Мои подборки',
  icon text not null default '🚀',
  gradient text not null default 'from-violet-600 to-indigo-600',
  cards jsonb not null default '[]'::jsonb,
  created_at bigint not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- 2. Прогресс по каждому слову и избранное (звёздочки)
create table if not exists public.word_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  card_id text not null,
  mastery integer not null default 0,
  correct_count integer not null default 0,
  wrong_count integer not null default 0,
  last_reviewed bigint,
  starred boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, card_id)
);

-- 3. Статистика и настройки пользователя
create table if not exists public.user_stats (
  user_id uuid primary key references auth.users(id) on delete cascade,
  xp integer not null default 0,
  streak integer not null default 1,
  last_study_date text not null,
  total_reviewed integer not null default 0,
  best_match_times jsonb not null default '{}'::jsonb,
  best_sprint_scores jsonb not null default '{}'::jsonb,
  sound_enabled boolean not null default true,
  theme text not null default 'amber-noir',
  updated_at timestamptz not null default now()
);

-- Включаем Row Level Security (RLS), чтобы каждый видел только свои данные
alter table public.custom_decks enable row level security;
alter table public.word_progress enable row level security;
alter table public.user_stats enable row level security;

-- Политики для custom_decks
drop policy if exists "Users can manage own decks" on public.custom_decks;
create policy "Users can manage own decks"
  on public.custom_decks
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Политики для word_progress
drop policy if exists "Users can manage own progress" on public.word_progress;
create policy "Users can manage own progress"
  on public.word_progress
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Политики для user_stats
drop policy if exists "Users can manage own stats" on public.user_stats;
create policy "Users can manage own stats"
  on public.user_stats
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
