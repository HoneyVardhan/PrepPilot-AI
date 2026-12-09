-- PrepPilot AI: Initial Database Schema
-- Enables UUID generation and sets up normalized domain tables.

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

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null default 'student' check (role in ('student', 'admin')),
  college text,
  degree text,
  branch text,
  graduation_year integer check (graduation_year is null or (graduation_year >= 2000 and graduation_year <= 2040)),
  target_role text,
  experience_level text,
  preferred_companies text[] not null default '{}',
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_profiles_role on public.profiles(role);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create profile on signup; always enforces role = 'student'
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id,
    email,
    full_name,
    role,
    college,
    degree,
    branch,
    graduation_year,
    target_role,
    experience_level,
    preferred_companies
  )
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'student',
    nullif(new.raw_user_meta_data->>'college', ''),
    nullif(new.raw_user_meta_data->>'degree', ''),
    nullif(new.raw_user_meta_data->>'branch', ''),
    case
      when (new.raw_user_meta_data->>'graduation_year') ~ '^\d{4}$'
      then (new.raw_user_meta_data->>'graduation_year')::integer
      else null
    end,
    nullif(new.raw_user_meta_data->>'target_role', ''),
    nullif(new.raw_user_meta_data->>'experience_level', ''),
    '{}'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper for RLS admin checks without recursion
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Prevent self-elevation of role by non-admin users
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    if current_setting('role', true) <> 'service_role' and not public.is_admin() then
      raise exception 'Insufficient privileges to modify role';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_prevent_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

-- 2. Companies
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  industry text not null default 'Software & Technology',
  difficulty_tier text not null default 'moderate' check (difficulty_tier in ('standard', 'moderate', 'selective')),
  overview text not null default '',
  hiring_process jsonb not null default '[]'::jsonb,
  focus_areas text[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_companies_updated_at
  before update on public.companies
  for each row execute function public.set_updated_at();

-- 3. Resumes & Analyses
create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  file_name text not null,
  storage_path text not null,
  file_size integer not null check (file_size > 0),
  mime_type text not null default 'application/pdf',
  target_role text not null,
  extracted_text text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_resumes_user_created on public.resumes(user_id, created_at desc);

create trigger trg_resumes_updated_at
  before update on public.resumes
  for each row execute function public.set_updated_at();

create table if not exists public.resume_analyses (
  id uuid primary key default gen_random_uuid(),
  resume_id uuid not null references public.resumes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  target_role text not null,
  ats_score integer not null check (ats_score >= 0 and ats_score <= 100),
  category_scores jsonb not null,
  technical_skills text[] not null default '{}',
  soft_skills text[] not null default '{}',
  education jsonb not null default '[]'::jsonb,
  experience jsonb not null default '[]'::jsonb,
  projects jsonb not null default '[]'::jsonb,
  missing_information text[] not null default '{}',
  formatting_issues text[] not null default '{}',
  strengths text[] not null default '{}',
  weaknesses text[] not null default '{}',
  recommendations jsonb not null default '[]'::jsonb,
  role_skill_gaps text[] not null default '{}',
  disclaimer text not null default 'Indicative compatibility score generated by AI semantic analysis; not an official company ATS rating.',
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_resume_analyses_user_created on public.resume_analyses(user_id, created_at desc);

-- 4. Interview Question Bank & Sessions
create table if not exists public.interview_question_bank (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies(id) on delete set null,
  category text not null check (category in ('technical', 'hr', 'behavioral', 'company_specific')),
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  role_tag text not null default 'Software Engineer',
  question_text text not null,
  expected_focus text not null default '',
  is_active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_interview_bank_updated_at
  before update on public.interview_question_bank
  for each row execute function public.set_updated_at();

create table if not exists public.interview_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  target_company text not null,
  job_role text not null,
  category text not null check (category in ('technical', 'hr', 'behavioral', 'company_specific')),
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  question_count integer not null check (question_count >= 1 and question_count <= 10),
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  overall_score integer check (overall_score is null or (overall_score >= 0 and overall_score <= 100)),
  summary_feedback jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  completed_at timestamptz,
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_interview_sessions_user_created on public.interview_sessions(user_id, created_at desc);

create trigger trg_interview_sessions_updated_at
  before update on public.interview_sessions
  for each row execute function public.set_updated_at();

create table if not exists public.interview_questions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.interview_sessions(id) on delete cascade,
  question_index integer not null,
  question_text text not null,
  topic text not null default 'General',
  expected_focus text not null default '',
  is_bank_question boolean not null default false,
  bank_question_id uuid references public.interview_question_bank(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  unique (session_id, question_index)
);

create table if not exists public.interview_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.interview_sessions(id) on delete cascade,
  question_id uuid not null references public.interview_questions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  answer_text text not null,
  score integer not null check (score >= 0 and score <= 100),
  criteria_scores jsonb not null,
  strengths text[] not null default '{}',
  improvements text[] not null default '{}',
  better_answer text not null default '',
  next_topics text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (question_id, user_id)
);

create trigger trg_interview_answers_updated_at
  before update on public.interview_answers
  for each row execute function public.set_updated_at();

-- 5. Coding Questions & Submissions
create table if not exists public.coding_questions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  topic text not null check (topic in (
    'arrays', 'strings', 'searching', 'sorting',
    'recursion', 'linked_lists', 'trees', 'dynamic_programming'
  )),
  description text not null,
  constraints text[] not null default '{}',
  sample_input text not null,
  sample_output text not null,
  explanation text not null default '',
  starter_code_python text not null,
  test_cases jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_coding_questions_filters on public.coding_questions(is_active, difficulty, topic);

create trigger trg_coding_questions_updated_at
  before update on public.coding_questions
  for each row execute function public.set_updated_at();

create table if not exists public.coding_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id uuid not null references public.coding_questions(id) on delete cascade,
  language text not null default 'python' check (language in ('python')),
  source_code text not null,
  status text not null check (status in (
    'accepted', 'wrong_answer', 'runtime_error',
    'compilation_error', 'time_limit_exceeded', 'error'
  )),
  passed_count integer not null default 0,
  total_count integer not null default 0,
  execution_time_ms integer,
  memory_kb integer,
  stdout text,
  stderr text,
  test_results jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_coding_submissions_user_question on public.coding_submissions(user_id, question_id, created_at desc);

-- 6. Study Plans & Tasks
create table if not exists public.study_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  target_company text not null,
  target_role text not null,
  duration_weeks integer not null check (duration_weeks >= 1 and duration_weeks <= 24),
  current_level text not null,
  daily_hours numeric(3,1) not null check (daily_hours > 0 and daily_hours <= 16),
  weekly_goals jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_study_plans_user on public.study_plans(user_id, created_at desc);

create trigger trg_study_plans_updated_at
  before update on public.study_plans
  for each row execute function public.set_updated_at();

create table if not exists public.study_tasks (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.study_plans(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  category text not null check (category in (
    'aptitude', 'programming', 'data_structures', 'core_cs',
    'technical_interviews', 'hr_preparation', 'resume_improvement'
  )),
  week_number integer not null default 1 check (week_number >= 1),
  day_number integer not null default 1 check (day_number >= 1),
  due_date date,
  estimated_minutes integer not null default 45 check (estimated_minutes >= 5 and estimated_minutes <= 600),
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed')),
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_study_tasks_user_plan on public.study_tasks(user_id, plan_id, week_number, day_number);

create trigger trg_study_tasks_updated_at
  before update on public.study_tasks
  for each row execute function public.set_updated_at();

-- 7. AI Career Mentor Conversations
create table if not exists public.mentor_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'Career Guidance Session',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_mentor_conversations_user on public.mentor_conversations(user_id, updated_at desc);

create trigger trg_mentor_conversations_updated_at
  before update on public.mentor_conversations
  for each row execute function public.set_updated_at();

create table if not exists public.mentor_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.mentor_conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  structured_data jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_mentor_messages_conv on public.mentor_messages(conversation_id, created_at asc);

-- 8. User Progress Timeline
create table if not exists public.user_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  activity_type text not null check (activity_type in (
    'resume_analysis', 'interview_completed', 'coding_solved', 'study_task_completed'
  )),
  activity_ref_id uuid,
  metric_label text not null,
  score integer,
  metadata jsonb not null default '{}'::jsonb,
  recorded_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_user_progress_user_time on public.user_progress(user_id, recorded_at desc);

-- 9. Admin Audit Logs
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles(id) on delete cascade,
  action text not null,
  target_type text not null,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_admin_audit_logs_created on public.admin_audit_logs(created_at desc);
