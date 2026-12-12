-- Student Project Wall: reviewed engineering project showcase.
create table if not exists public.chapter_projects (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 8 and 140),
  summary text not null check (char_length(btrim(summary)) between 30 and 500),
  description text not null check (char_length(btrim(description)) between 80 and 12000),
  category text not null check (category in ('design','fabrication','research','automation','energy','software','innovation','other')),
  discipline text,
  tools text[] not null default '{}',
  team_members text[] not null default '{}',
  cover_image_url text,
  media_urls text[] not null default '{}',
  status text not null default 'pending_review' check (status in ('pending_review','published','rejected')),
  reviewer_id uuid references auth.users(id) on delete set null,
  review_note text,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  published_at timestamptz,
  updated_at timestamptz not null default now()
);
create index if not exists chapter_projects_status_published_idx
  on public.chapter_projects(status, published_at desc);
create index if not exists chapter_projects_student_idx
  on public.chapter_projects(student_id, submitted_at desc);

alter table public.chapter_projects enable row level security;
drop policy if exists "Public can read published chapter projects" on public.chapter_projects;
create policy "Public can read published chapter projects"
  on public.chapter_projects for select to anon, authenticated
  using (status = 'published');
drop policy if exists "Students read own project submissions" on public.chapter_projects;
create policy "Students read own project submissions"
  on public.chapter_projects for select to authenticated
  using (student_id = (select auth.uid()));
drop policy if exists "Active students submit projects" on public.chapter_projects;
create policy "Active students submit projects"
  on public.chapter_projects for insert to authenticated
  with check (
    student_id = (select auth.uid())
    and status = 'pending_review'
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.status = 'active'
        and p.email_verified_at is not null
    )
  );
drop policy if exists "Students revise unreviewed project submissions" on public.chapter_projects;
create policy "Students revise unreviewed project submissions"
  on public.chapter_projects for update to authenticated
  using (
    student_id = (select auth.uid())
    and status in ('pending_review','rejected')
  )
  with check (
    student_id = (select auth.uid())
    and status = 'pending_review'
    and reviewer_id is null
    and reviewed_at is null
    and published_at is null
  );

drop policy if exists "Project moderators read all submissions" on public.chapter_projects;
create policy "Project moderators read all submissions"
  on public.chapter_projects for select to authenticated
  using (app_private.has_role(array[
    'president','administrator','vice_president','editor',
    'general_secretary','assistant_secretary_general','public_relations_officer'
  ]::public.chapter_role[]));
drop policy if exists "Project moderators review submissions" on public.chapter_projects;
create policy "Project moderators review submissions"
  on public.chapter_projects for update to authenticated
  using (app_private.has_role(array[
    'president','administrator','vice_president','editor',
    'general_secretary','assistant_secretary_general','public_relations_officer'
  ]::public.chapter_role[]))
  with check (
    app_private.has_role(array[
      'president','administrator','vice_president','editor',
      'general_secretary','assistant_secretary_general','public_relations_officer'
    ]::public.chapter_role[])
    and status in ('pending_review','published','rejected')
  );

grant select, insert, update on public.chapter_projects to authenticated;
grant select on public.chapter_projects to anon;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('project-media','project-media',true,8388608,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 8388608,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "Public can view project media" on storage.objects;
create policy "Public can view project media" on storage.objects
for select to anon, authenticated using (bucket_id = 'project-media');
drop policy if exists "Students upload project media to own folder" on storage.objects;
create policy "Students upload project media to own folder" on storage.objects
for insert to authenticated with check (
  bucket_id = 'project-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.status = 'active'
      and p.email_verified_at is not null
  )
);
drop policy if exists "Students remove own project media" on storage.objects;
create policy "Students remove own project media" on storage.objects
for delete to authenticated using (
  bucket_id = 'project-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
