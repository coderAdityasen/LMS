-- Meridian LMS Phase 5 expansion schema. Run this in the Supabase SQL editor after 005_assessments.sql.
-- Adds bundled packages, bundle-course mapping, unified purchases (course/bundle/resource),
-- verifiable certificates, and student achievement badges.

-- 1. Bundled Packages
create table if not exists public.bundles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text,
  thumbnail_url text,
  price decimal(10,2) not null default 0.00 check (price >= 0),
  compare_at_price decimal(10,2) check (compare_at_price is null or compare_at_price >= 0),
  includes_live_classes boolean not null default false,
  includes_recordings boolean not null default true,
  includes_resources boolean not null default true,
  is_published boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists bundles_published_idx on public.bundles (is_published, created_at desc);

drop trigger if exists bundles_set_updated_at on public.bundles;
create trigger bundles_set_updated_at before update on public.bundles
for each row execute function public.set_updated_at();

alter table public.bundles enable row level security;

drop policy if exists "Public can view published bundles" on public.bundles;
create policy "Public can view published bundles"
  on public.bundles for select
  using (is_published = true or public.is_admin());

drop policy if exists "Admins full access to bundles" on public.bundles;
create policy "Admins full access to bundles"
  on public.bundles for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 2. Bundle-to-Course mapping
create table if not exists public.bundle_courses (
  bundle_id uuid not null references public.bundles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  primary key (bundle_id, course_id)
);

create index if not exists bundle_courses_course_idx on public.bundle_courses (course_id);

alter table public.bundle_courses enable row level security;

drop policy if exists "Public can view published bundle courses" on public.bundle_courses;
create policy "Public can view published bundle courses"
  on public.bundle_courses for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.bundles b
      where b.id = bundle_courses.bundle_id
        and b.is_published = true
    )
  );

drop policy if exists "Admins full access to bundle courses" on public.bundle_courses;
create policy "Admins full access to bundle courses"
  on public.bundle_courses for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 3. Expand purchases to support courses, bundles, and standalone resources
alter table public.purchases
  alter column course_id drop not null;

alter table public.purchases
  add column if not exists item_type text not null default 'course'
    check (item_type in ('course', 'bundle', 'resource')),
  add column if not exists bundle_id uuid references public.bundles(id) on delete cascade,
  add column if not exists resource_id uuid references public.resources(id) on delete cascade;

alter table public.purchases
  drop constraint if exists purchases_user_id_course_id_key;

alter table public.purchases
  drop constraint if exists purchases_item_target_chk;

alter table public.purchases
  add constraint purchases_item_target_chk check (
    (item_type = 'course' and course_id is not null and bundle_id is null and resource_id is null)
    or (item_type = 'bundle' and bundle_id is not null and course_id is null and resource_id is null)
    or (item_type = 'resource' and resource_id is not null and course_id is null and bundle_id is null)
  );

create unique index if not exists purchases_user_course_uniq
  on public.purchases (user_id, course_id) where course_id is not null;
create unique index if not exists purchases_user_bundle_uniq
  on public.purchases (user_id, bundle_id) where bundle_id is not null;
create unique index if not exists purchases_user_resource_uniq
  on public.purchases (user_id, resource_id) where resource_id is not null;

-- Allow standalone resource purchasers to view the resource row in RLS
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
          where (
            (purchases.course_id = resources.course_id and purchases.payment_status = 'completed')
            or (purchases.resource_id = resources.id and purchases.payment_status = 'completed')
          )
            and purchases.user_id = auth.uid()
        )
      )
    )
  );

-- 4. Certificates
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  certificate_code text not null unique,
  issued_at timestamptz not null default now(),
  completion_meta jsonb not null default '{}'::jsonb,
  unique (user_id, course_id)
);

create index if not exists certificates_user_idx on public.certificates (user_id, issued_at desc);
create index if not exists certificates_code_idx on public.certificates (certificate_code);

alter table public.certificates enable row level security;

drop policy if exists "Learners view own certificates" on public.certificates;
create policy "Learners view own certificates"
  on public.certificates for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admins full access to certificates" on public.certificates;
create policy "Admins full access to certificates"
  on public.certificates for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 5. User Achievements & Milestones
create table if not exists public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  badge_key text not null,
  title text not null,
  description text,
  earned_at timestamptz not null default now(),
  unique (user_id, badge_key)
);

create index if not exists user_achievements_user_idx on public.user_achievements (user_id, earned_at desc);

alter table public.user_achievements enable row level security;

drop policy if exists "Learners view own achievements" on public.user_achievements;
create policy "Learners view own achievements"
  on public.user_achievements for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admins full access to achievements" on public.user_achievements;
create policy "Admins full access to achievements"
  on public.user_achievements for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 6. Grants
grant select on public.bundles, public.bundle_courses to anon, authenticated;
grant select on public.certificates, public.user_achievements to authenticated;
grant all on public.bundles, public.bundle_courses, public.certificates, public.user_achievements to service_role;
