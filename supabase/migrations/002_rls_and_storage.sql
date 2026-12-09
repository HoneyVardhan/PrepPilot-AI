-- PrepPilot AI: Row Level Security & Storage Policies

alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.resumes enable row level security;
alter table public.resume_analyses enable row level security;
alter table public.interview_question_bank enable row level security;
alter table public.interview_sessions enable row level security;
alter table public.interview_questions enable row level security;
alter table public.interview_answers enable row level security;
alter table public.coding_questions enable row level security;
alter table public.coding_submissions enable row level security;
alter table public.study_plans enable row level security;
alter table public.study_tasks enable row level security;
alter table public.mentor_conversations enable row level security;
alter table public.mentor_messages enable row level security;
alter table public.user_progress enable row level security;
alter table public.admin_audit_logs enable row level security;

-- Profiles
create policy "Users can view own profile or admins view all"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- Companies (read active for authenticated users; admins manage all)
create policy "Authenticated users read active companies"
  on public.companies for select
  to authenticated
  using (is_active = true or public.is_admin());

create policy "Admins insert companies"
  on public.companies for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins update companies"
  on public.companies for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins delete companies"
  on public.companies for delete
  to authenticated
  using (public.is_admin());

-- Resumes
create policy "Users manage own resumes"
  on public.resumes for all
  to authenticated
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id);

-- Resume Analyses
create policy "Users manage own resume analyses"
  on public.resume_analyses for all
  to authenticated
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id);

-- Interview Question Bank
create policy "Authenticated read active interview questions"
  on public.interview_question_bank for select
  to authenticated
  using (is_active = true or public.is_admin());

create policy "Admins manage interview question bank"
  on public.interview_question_bank for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Interview Sessions
create policy "Users manage own interview sessions"
  on public.interview_sessions for all
  to authenticated
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id);

-- Interview Questions (scoped via parent session ownership)
create policy "Users read own session questions"
  on public.interview_questions for select
  to authenticated
  using (
    exists (
      select 1 from public.interview_sessions s
      where s.id = session_id and (s.user_id = auth.uid() or public.is_admin())
    )
  );

create policy "Users insert own session questions"
  on public.interview_questions for insert
  to authenticated
  with check (
    exists (
      select 1 from public.interview_sessions s
      where s.id = session_id and s.user_id = auth.uid()
    )
  );

-- Interview Answers
create policy "Users manage own interview answers"
  on public.interview_answers for all
  to authenticated
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id);

-- Coding Questions
create policy "Authenticated read active coding questions"
  on public.coding_questions for select
  to authenticated
  using (is_active = true or public.is_admin());

create policy "Admins manage coding questions"
  on public.coding_questions for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Coding Submissions
create policy "Users manage own coding submissions"
  on public.coding_submissions for all
  to authenticated
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id);

-- Study Plans
create policy "Users manage own study plans"
  on public.study_plans for all
  to authenticated
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id);

-- Study Tasks
create policy "Users manage own study tasks"
  on public.study_tasks for all
  to authenticated
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id);

-- Mentor Conversations & Messages
create policy "Users manage own mentor conversations"
  on public.mentor_conversations for all
  to authenticated
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id);

create policy "Users manage own mentor messages"
  on public.mentor_messages for all
  to authenticated
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id);

-- User Progress
create policy "Users manage own progress events"
  on public.user_progress for all
  to authenticated
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id);

-- Admin Audit Logs
create policy "Admins read audit logs"
  on public.admin_audit_logs for select
  to authenticated
  using (public.is_admin());

create policy "Admins write audit logs"
  on public.admin_audit_logs for insert
  to authenticated
  with check (public.is_admin() and auth.uid() = admin_id);

-- Private Storage Bucket for Resumes
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'resumes',
  'resumes',
  false,
  5242880,
  array['application/pdf']
)
on conflict (id) do nothing;

create policy "Users upload own resume files"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users read own resume files"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users delete own resume files"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
