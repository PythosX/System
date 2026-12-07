-- ============================================================================
-- SYSTEM — Initial Database Schema & Row Level Security
-- Target: Supabase PostgreSQL
-- ============================================================================

create extension if not exists "pgcrypto";

-- Helper trigger function for updated_at timestamps
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Operator',
  timezone text not null default 'UTC',
  selected_mode text not null default 'upgrade' check (selected_mode in ('upgrade', 'exam')),
  onboarding_completed boolean not null default false,
  daily_routine text,
  notification_enabled boolean not null default false,
  voice_enabled boolean not null default true,
  tts_enabled boolean not null default false,
  sound_effects_enabled boolean not null default false,
  reduced_motion boolean not null default false,
  ai_style text not null default 'balanced' check (ai_style in ('concise', 'balanced', 'detailed')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create profile when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1), 'Operator')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. TASKS (QUESTS)
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  priority text not null default 'normal' check (priority in ('critical', 'high', 'normal', 'low')),
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed', 'archived')),
  category text not null default 'General',
  tags text[] not null default '{}',
  subtasks jsonb not null default '[]'::jsonb,
  due_at timestamptz,
  timezone text not null default 'UTC',
  recurring_rule text,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_tasks_user_status on public.tasks(user_id, status);
create index if not exists idx_tasks_user_due on public.tasks(user_id, due_at);

create trigger trg_tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- 3. GOALS (MAIN MISSIONS)
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  target_date date,
  status text not null default 'active' check (status in ('active', 'completed', 'archived')),
  progress integer not null default 0 check (progress >= 0 and progress <= 100),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_goals_user_status on public.goals(user_id, status);

create trigger trg_goals_updated_at
  before update on public.goals
  for each row execute function public.set_updated_at();

-- 4. GOAL MILESTONES
create table if not exists public.goal_milestones (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  completed boolean not null default false,
  completed_at timestamptz,
  due_date date,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_goal_milestones_goal on public.goal_milestones(goal_id, sort_order);

-- 5. REMINDERS (CHRONICLE)
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  title text not null,
  message text,
  scheduled_at timestamptz not null,
  timezone text not null default 'UTC',
  status text not null default 'pending' check (status in ('pending', 'processing', 'sent', 'failed', 'cancelled')),
  recurrence_rule text,
  retry_count integer not null default 0,
  last_error text,
  delivered_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_reminders_due on public.reminders(status, scheduled_at);
create index if not exists idx_reminders_user on public.reminders(user_id, scheduled_at);

-- 6. NOTES (MEMORY VAULT)
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  content text not null default '',
  category text not null default 'General',
  pinned boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_notes_user_pinned on public.notes(user_id, pinned desc, updated_at desc);

create trigger trg_notes_updated_at
  before update on public.notes
  for each row execute function public.set_updated_at();

-- 7. EXAM PROFILES
create table if not exists public.exam_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  first_exam_date date not null,
  available_daily_minutes integer not null default 180 check (available_daily_minutes >= 15 and available_daily_minutes <= 960),
  preferred_period text not null default 'evening' check (preferred_period in ('morning', 'afternoon', 'evening', 'flexible')),
  revision_preference text not null default 'spaced' check (revision_preference in ('spaced', 'intensive', 'balanced')),
  timezone text not null default 'UTC',
  assumptions text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create unique index if not exists idx_exam_profiles_user on public.exam_profiles(user_id);

create trigger trg_exam_profiles_updated_at
  before update on public.exam_profiles
  for each row execute function public.set_updated_at();

-- 8. SUBJECTS
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exam_profile_id uuid not null references public.exam_profiles(id) on delete cascade,
  name text not null,
  exam_date date,
  priority integer not null default 2 check (priority >= 1 and priority <= 5),
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  notes text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_subjects_profile on public.subjects(exam_profile_id);

-- 9. TOPICS
create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  title text not null,
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed')),
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  completed_at timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_topics_subject on public.topics(subject_id, sort_order);

-- 10. STUDY SESSIONS (MISSIONS)
create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete set null,
  title text not null,
  session_type text not null default 'study' check (session_type in ('study', 'revision', 'mock_test')),
  scheduled_start timestamptz not null,
  duration_minutes integer not null default 45 check (duration_minutes >= 10 and duration_minutes <= 360),
  status text not null default 'planned' check (status in ('planned', 'in_progress', 'completed', 'skipped', 'missed')),
  completion_notes text,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_study_sessions_user_start on public.study_sessions(user_id, scheduled_start);

create trigger trg_study_sessions_updated_at
  before update on public.study_sessions
  for each row execute function public.set_updated_at();

-- 11. ASSISTANT CONVERSATIONS
create table if not exists public.assistant_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null default 'upgrade' check (mode in ('upgrade', 'exam')),
  title text not null default 'System Session',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_assistant_conversations_updated_at
  before update on public.assistant_conversations
  for each row execute function public.set_updated_at();

-- 12. ASSISTANT MESSAGES
create table if not exists public.assistant_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.assistant_conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  action_payload jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_assistant_messages_conv on public.assistant_messages(conversation_id, created_at);

-- 13. PUSH SUBSCRIPTIONS
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  subscription_data jsonb not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, endpoint)
);

create trigger trg_push_subscriptions_updated_at
  before update on public.push_subscriptions
  for each row execute function public.set_updated_at();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.goals enable row level security;
alter table public.goal_milestones enable row level security;
alter table public.reminders enable row level security;
alter table public.notes enable row level security;
alter table public.exam_profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.topics enable row level security;
alter table public.study_sessions enable row level security;
alter table public.assistant_conversations enable row level security;
alter table public.assistant_messages enable row level security;
alter table public.push_subscriptions enable row level security;

-- Profiles: id = auth.uid()
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles_delete_own" on public.profiles for delete using (auth.uid() = id);

-- Helper macro pattern for user_id-owned tables
create policy "tasks_all_own" on public.tasks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "goals_all_own" on public.goals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "goal_milestones_all_own" on public.goal_milestones for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "reminders_all_own" on public.reminders for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "notes_all_own" on public.notes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "exam_profiles_all_own" on public.exam_profiles for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "subjects_all_own" on public.subjects for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "topics_all_own" on public.topics for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "study_sessions_all_own" on public.study_sessions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "assistant_conversations_all_own" on public.assistant_conversations for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "assistant_messages_all_own" on public.assistant_messages for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "push_subscriptions_all_own" on public.push_subscriptions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
