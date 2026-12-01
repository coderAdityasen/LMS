-- Meridian LMS Phase 4 expansion schema. Run this in the Supabase SQL editor after 004_resource_library.sql.
-- Adds quizzes, assignments, question bank, graded submissions, and private submission storage.

-- 1. Assessments (quizzes & assignments scoped to a course and optionally a specific lesson)
create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  lesson_id uuid references public.course_pdfs(id) on delete set null,
  title text not null,
  type text not null default 'quiz' check (type in ('quiz', 'assignment')),
  instructions text,
  due_at timestamptz,
  max_score decimal(6,2) not null default 100 check (max_score > 0),
  passing_score decimal(6,2) not null default 70 check (passing_score >= 0 and passing_score <= max_score),
  time_limit_minutes int check (time_limit_minutes is null or (time_limit_minutes > 0 and time_limit_minutes <= 600)),
  is_published boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists assessments_course_pub_idx
  on public.assessments (course_id, is_published, created_at desc);
create index if not exists assessments_lesson_idx
  on public.assessments (lesson_id);
create index if not exists assessments_due_idx
  on public.assessments (due_at asc);

drop trigger if exists assessments_set_updated_at on public.assessments;
create trigger assessments_set_updated_at before update on public.assessments
for each row execute function public.set_updated_at();

alter table public.assessments enable row level security;

drop policy if exists "Enrolled learners can view published assessments" on public.assessments;
create policy "Enrolled learners can view published assessments"
  on public.assessments for select to authenticated
  using (
    public.is_admin()
    or (
      is_published = true
      and (
        exists (
          select 1 from public.enrollments
          where enrollments.course_id = assessments.course_id
            and enrollments.user_id = auth.uid()
        )
        or exists (
          select 1 from public.purchases
          where purchases.course_id = assessments.course_id
            and purchases.user_id = auth.uid()
            and purchases.payment_status = 'completed'
        )
      )
    )
  );

drop policy if exists "Admins full access to assessments" on public.assessments;
create policy "Admins full access to assessments"
  on public.assessments for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 2. Assessment Questions (correct_answer restricted from authenticated select via column grants)
create table if not exists public.assessment_questions (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  prompt text not null,
  question_type text not null default 'mcq' check (question_type in ('mcq', 'multi_select', 'short_answer')),
  options jsonb not null default '[]'::jsonb,
  correct_answer jsonb not null default '""'::jsonb,
  points decimal(6,2) not null default 10 check (points > 0),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists assessment_questions_order_idx
  on public.assessment_questions (assessment_id, sort_order asc, created_at asc);

alter table public.assessment_questions enable row level security;

drop policy if exists "Enrolled learners can view assessment questions" on public.assessment_questions;
create policy "Enrolled learners can view assessment questions"
  on public.assessment_questions for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.assessments a
      where a.id = assessment_questions.assessment_id
        and a.is_published = true
        and (
          exists (
            select 1 from public.enrollments e
            where e.course_id = a.course_id
              and e.user_id = auth.uid()
          )
          or exists (
            select 1 from public.purchases p
            where p.course_id = a.course_id
              and p.user_id = auth.uid()
              and p.payment_status = 'completed'
          )
        )
    )
  );

drop policy if exists "Admins full access to assessment questions" on public.assessment_questions;
create policy "Admins full access to assessment questions"
  on public.assessment_questions for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 3. Assessment Submissions (supports multiple quiz attempts & assignment uploads)
create table if not exists public.assessment_submissions (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  attempt_number int not null default 1 check (attempt_number >= 1),
  answers jsonb,
  grading_breakdown jsonb,
  file_path text,
  file_name text,
  file_size_bytes bigint,
  submission_text text,
  score decimal(6,2),
  max_score_snapshot decimal(6,2),
  status text not null default 'submitted' check (status in ('submitted', 'graded', 'passed', 'failed')),
  feedback text,
  graded_by uuid references public.profiles(id) on delete set null,
  submitted_at timestamptz not null default now(),
  graded_at timestamptz
);

create index if not exists assessment_submissions_user_idx
  on public.assessment_submissions (user_id, submitted_at desc);
create index if not exists assessment_submissions_assessment_user_idx
  on public.assessment_submissions (assessment_id, user_id, submitted_at desc);
create index if not exists assessment_submissions_status_idx
  on public.assessment_submissions (status, submitted_at desc);

alter table public.assessment_submissions enable row level security;

drop policy if exists "Learners can view own assessment submissions" on public.assessment_submissions;
create policy "Learners can view own assessment submissions"
  on public.assessment_submissions for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Enrolled learners can submit assessments" on public.assessment_submissions;
create policy "Enrolled learners can submit assessments"
  on public.assessment_submissions for insert to authenticated
  with check (
    auth.uid() = user_id
    and (
      public.is_admin()
      or exists (
        select 1
        from public.assessments a
        where a.id = assessment_submissions.assessment_id
          and a.is_published = true
          and (
            exists (
              select 1 from public.enrollments e
              where e.course_id = a.course_id
                and e.user_id = auth.uid()
            )
            or exists (
              select 1 from public.purchases p
              where p.course_id = a.course_id
                and p.user_id = auth.uid()
                and p.payment_status = 'completed'
            )
          )
      )
    )
  );

drop policy if exists "Admins full access to assessment submissions" on public.assessment_submissions;
create policy "Admins full access to assessment submissions"
  on public.assessment_submissions for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 4. Private storage bucket for learner assignment deliverables
insert into storage.buckets (id, name, public)
values ('course-submissions', 'course-submissions', false)
on conflict (id) do nothing;

drop policy if exists "Learners can upload own assignment deliverables" on storage.objects;
create policy "Learners can upload own assignment deliverables"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'course-submissions'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Learners and admins can view submission files" on storage.objects;
create policy "Learners and admins can view submission files"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'course-submissions'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

drop policy if exists "Admins full access to submission files" on storage.objects;
create policy "Admins full access to submission files"
  on storage.objects for all to authenticated
  using (bucket_id = 'course-submissions' and public.is_admin())
  with check (bucket_id = 'course-submissions' and public.is_admin());

-- 5. Grants (strip correct_answer from authenticated select privilege)
grant select on public.assessments to authenticated;
revoke all on public.assessment_questions from anon, authenticated;
grant select (id, assessment_id, prompt, question_type, options, points, sort_order, created_at)
  on public.assessment_questions to authenticated;
grant select, insert on public.assessment_submissions to authenticated;
grant all on public.assessments, public.assessment_questions, public.assessment_submissions to service_role;
