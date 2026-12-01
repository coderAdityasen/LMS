-- Meridian LMS Phase 2 expansion schema. Run this in the Supabase SQL editor after 002_lms_expansion.sql.
-- Adds live Zoom classes, class reminders, announcements, and user notifications.

-- 1. Live Zoom classes
create table if not exists public.live_classes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete cascade,
  title text not null,
  description text,
  teacher_name text not null,
  teacher_title text,
  starts_at timestamptz not null,
  duration_minutes int not null default 60 check (duration_minutes > 0 and duration_minutes <= 600),
  zoom_meeting_number text,
  zoom_join_url text,
  zoom_passcode text,
  recording_url text,
  status text not null default 'scheduled' check (status in ('scheduled', 'live', 'completed', 'cancelled')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists live_classes_starts_idx on public.live_classes (starts_at asc);
create index if not exists live_classes_course_idx on public.live_classes (course_id, starts_at asc);

drop trigger if exists live_classes_set_updated_at on public.live_classes;
create trigger live_classes_set_updated_at before update on public.live_classes
for each row execute function public.set_updated_at();

alter table public.live_classes enable row level security;

drop policy if exists "Enrolled users can view live classes" on public.live_classes;
create policy "Enrolled users can view live classes"
  on public.live_classes for select to authenticated
  using (
    course_id is null
    or public.is_admin()
    or exists (
      select 1 from public.enrollments
      where enrollments.course_id = live_classes.course_id
        and enrollments.user_id = auth.uid()
    )
    or exists (
      select 1 from public.purchases
      where purchases.course_id = live_classes.course_id
        and purchases.user_id = auth.uid()
        and purchases.payment_status = 'completed'
    )
  );

drop policy if exists "Admins full access to live classes" on public.live_classes;
create policy "Admins full access to live classes"
  on public.live_classes for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 2. Student live class reminders
create table if not exists public.class_reminders (
  user_id uuid not null references public.profiles(id) on delete cascade,
  live_class_id uuid not null references public.live_classes(id) on delete cascade,
  remind_minutes_before int not null default 15,
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (user_id, live_class_id)
);

create index if not exists class_reminders_class_idx on public.class_reminders (live_class_id);

alter table public.class_reminders enable row level security;

drop policy if exists "Users manage own class reminders" on public.class_reminders;
create policy "Users manage own class reminders"
  on public.class_reminders for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Admins full access to class reminders" on public.class_reminders;
create policy "Admins full access to class reminders"
  on public.class_reminders for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 3. Announcements (global or course-scoped; optional due_at for deadlines)
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete cascade,
  title text not null,
  body text not null,
  category text not null default 'announcement' check (category in ('announcement', 'new_content', 'deadline')),
  due_at timestamptz,
  href text,
  published_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null
);

create index if not exists announcements_published_idx on public.announcements (published_at desc);
create index if not exists announcements_course_idx on public.announcements (course_id, published_at desc);

alter table public.announcements enable row level security;

drop policy if exists "Enrolled users can view announcements" on public.announcements;
create policy "Enrolled users can view announcements"
  on public.announcements for select to authenticated
  using (
    course_id is null
    or public.is_admin()
    or exists (
      select 1 from public.enrollments
      where enrollments.course_id = announcements.course_id
        and enrollments.user_id = auth.uid()
    )
    or exists (
      select 1 from public.purchases
      where purchases.course_id = announcements.course_id
        and purchases.user_id = auth.uid()
        and purchases.payment_status = 'completed'
    )
  );

drop policy if exists "Admins full access to announcements" on public.announcements;
create policy "Admins full access to announcements"
  on public.announcements for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 4. Per-user notifications inbox
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null default 'announcement' check (type in ('live_class', 'deadline', 'new_content', 'announcement', 'reminder')),
  title text not null,
  message text not null,
  href text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_unread_idx
  on public.notifications (user_id, is_read, created_at desc);

alter table public.notifications enable row level security;

drop policy if exists "Users view own notifications" on public.notifications;
create policy "Users view own notifications"
  on public.notifications for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users update own notifications" on public.notifications;
create policy "Users update own notifications"
  on public.notifications for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Admins full access to notifications" on public.notifications;
create policy "Admins full access to notifications"
  on public.notifications for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 5. Grants
grant select on public.live_classes, public.announcements to authenticated;
grant select, insert, update, delete on public.class_reminders to authenticated;
grant select, update on public.notifications to authenticated;
grant all on public.live_classes, public.class_reminders, public.announcements, public.notifications to service_role;
