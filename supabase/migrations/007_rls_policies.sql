alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.folders enable row level security;
alter table public.files enable row level security;
alter table public.reading_progress enable row level security;
alter table public.favourites enable row level security;

drop policy if exists profiles_own on public.profiles;
create policy profiles_own on public.profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists subjects_own on public.subjects;
create policy subjects_own on public.subjects for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- The referenced subject / parent folder must also belong to the caller.
drop policy if exists folders_own on public.folders;
create policy folders_own on public.folders for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Ownership of the referenced subject / parent folder is enforced by composite foreign keys (009).
-- A policy on folders must NOT subquery folders (infinite recursion).

drop policy if exists files_own on public.files;
create policy files_own on public.files for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and storage_path like (select auth.uid())::text || '/%');

drop policy if exists progress_own on public.reading_progress;
create policy progress_own on public.reading_progress for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.files f where f.id = file_id and f.user_id = (select auth.uid()))
  );

drop policy if exists favourites_own on public.favourites;
create policy favourites_own on public.favourites for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (file_id is null or exists (select 1 from public.files f where f.id = file_id and f.user_id = (select auth.uid())))
    and (folder_id is null or exists (select 1 from public.folders f where f.id = folder_id and f.user_id = (select auth.uid())))
    and (subject_id is null or exists (select 1 from public.subjects s where s.id = subject_id and s.user_id = (select auth.uid())))
  );
