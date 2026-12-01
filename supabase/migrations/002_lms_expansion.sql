-- Meridian LMS Phase 1 expansion schema. Run this in the Supabase SQL editor after 001_init.sql.
-- Introduces enrollments (decoupling purchases from course access), lesson format/completion metadata,
-- and server-backed lesson_progress for Dashboard Overview and cross-device resume-learning.

-- 1. Enrollments table (grants course access from direct purchases or future bundles)
create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  purchase_id uuid references public.purchases(id) on delete set null,
  access_scope jsonb not null default '{"live_classes": true, "recordings": true, "resources": true}'::jsonb,
  granted_at timestamptz not null default now(),
  unique (user_id, course_id)
);

create index if not exists enrollments_user_idx on public.enrollments (user_id);
create index if not exists enrollments_course_idx on public.enrollments (course_id);

-- Backfill enrollments from existing completed purchases
insert into public.enrollments (user_id, course_id, purchase_id, granted_at)
select p.user_id, p.course_id, p.id, p.purchased_at
from public.purchases p
where p.payment_status = 'completed'
on conflict (user_id, course_id) do nothing;

alter table public.enrollments enable row level security;

drop policy if exists "Users can view own enrollments" on public.enrollments;
create policy "Users can view own enrollments"
  on public.enrollments for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Admins full access to enrollments" on public.enrollments;
create policy "Admins full access to enrollments"
  on public.enrollments for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 2. Extend course_pdfs to support video/hybrid lessons and completion rules
alter table public.course_pdfs
  add column if not exists lesson_type text not null default 'pdf'
    check (lesson_type in ('pdf', 'video', 'hybrid')),
  add column if not exists video_url text,
  add column if not exists duration_seconds int,
  add column if not exists completion_mode text not null default 'manual'
    check (completion_mode in ('manual', 'assessment')),
  add column if not exists passing_score int not null default 70;

-- Update course_pdfs RLS policy so enrollments also grant reading access
drop policy if exists "Purchasers can view course PDFs" on public.course_pdfs;
create policy "Purchasers can view course PDFs"
  on public.course_pdfs for select to authenticated
  using (
    exists (
      select 1 from public.enrollments
      where enrollments.course_id = course_pdfs.course_id
        and enrollments.user_id = auth.uid()
    )
    or exists (
      select 1 from public.purchases
      where purchases.course_id = course_pdfs.course_id
        and purchases.user_id = auth.uid()
        and purchases.payment_status = 'completed'
    )
  );

-- 3. Server-backed lesson progress (replaces browser-only localStorage tracking)
create table if not exists public.lesson_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.course_pdfs(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  last_position_seconds int not null default 0,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create index if not exists lesson_progress_user_updated_idx
  on public.lesson_progress (user_id, updated_at desc);
create index if not exists lesson_progress_user_course_idx
  on public.lesson_progress (user_id, course_id);

drop trigger if exists lesson_progress_set_updated_at on public.lesson_progress;
create trigger lesson_progress_set_updated_at before update on public.lesson_progress
for each row execute function public.set_updated_at();

alter table public.lesson_progress enable row level security;

drop policy if exists "Users can view own lesson progress" on public.lesson_progress;
create policy "Users can view own lesson progress"
  on public.lesson_progress for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own lesson progress" on public.lesson_progress;
create policy "Users can insert own lesson progress"
  on public.lesson_progress for insert to authenticated
  with check (
    auth.uid() = user_id
    and (
      exists (
        select 1 from public.enrollments
        where enrollments.course_id = lesson_progress.course_id
          and enrollments.user_id = auth.uid()
      )
      or exists (
        select 1 from public.purchases
        where purchases.course_id = lesson_progress.course_id
          and purchases.user_id = auth.uid()
          and purchases.payment_status = 'completed'
      )
      or public.is_admin()
    )
  );

drop policy if exists "Users can update own lesson progress" on public.lesson_progress;
create policy "Users can update own lesson progress"
  on public.lesson_progress for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Admins full access to lesson progress" on public.lesson_progress;
create policy "Admins full access to lesson progress"
  on public.lesson_progress for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 4. Grants
grant select on public.enrollments to authenticated;
grant select, insert, update on public.lesson_progress to authenticated;
grant all on public.enrollments, public.lesson_progress to service_role;
