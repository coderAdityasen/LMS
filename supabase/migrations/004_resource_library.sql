-- Meridian LMS Phase 3 expansion schema. Run this in the Supabase SQL editor after 003_live_classes_notifications.sql.
-- Adds subject-wise Resource Library (notes, PDFs, e-books, practice sheets) and private Storage bucket.

-- 1. Resources table
create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete cascade,
  subject text not null,
  resource_type text not null default 'notes'
    check (resource_type in ('notes', 'pdf', 'ebook', 'practice_sheet')),
  title text not null,
  description text,
  file_path text not null,
  file_name text,
  file_size_bytes bigint,
  is_free boolean not null default false,
  price decimal(10,2) not null default 0.00 check (price >= 0),
  is_published boolean not null default true,
  download_count int not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists resources_subject_type_idx
  on public.resources (subject, resource_type);
create index if not exists resources_course_idx
  on public.resources (course_id);
create index if not exists resources_created_idx
  on public.resources (created_at desc);

drop trigger if exists resources_set_updated_at on public.resources;
create trigger resources_set_updated_at before update on public.resources
for each row execute function public.set_updated_at();

alter table public.resources enable row level security;

drop policy if exists "Learners can view accessible published resources" on public.resources;
create policy "Learners can view accessible published resources"
  on public.resources for select to authenticated
  using (
    public.is_admin()
    or (
      is_published = true
      and (
        is_free = true
        or course_id is null
        or exists (
          select 1 from public.enrollments
          where enrollments.course_id = resources.course_id
            and enrollments.user_id = auth.uid()
        )
        or exists (
          select 1 from public.purchases
          where purchases.course_id = resources.course_id
            and purchases.user_id = auth.uid()
            and purchases.payment_status = 'completed'
        )
      )
    )
  );

drop policy if exists "Admins full access to resources" on public.resources;
create policy "Admins full access to resources"
  on public.resources for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 2. Private storage bucket for resource materials
insert into storage.buckets (id, name, public)
values ('course-resources', 'course-resources', false)
on conflict (id) do nothing;

drop policy if exists "Admins can upload resources" on storage.objects;
create policy "Admins can upload resources"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'course-resources' and public.is_admin());

drop policy if exists "Admins can update resources" on storage.objects;
create policy "Admins can update resources"
  on storage.objects for update to authenticated
  using (bucket_id = 'course-resources' and public.is_admin());

drop policy if exists "Admins can delete resources" on storage.objects;
create policy "Admins can delete resources"
  on storage.objects for delete to authenticated
  using (bucket_id = 'course-resources' and public.is_admin());

-- 3. Grants
grant select on public.resources to authenticated;
grant all on public.resources to service_role;
