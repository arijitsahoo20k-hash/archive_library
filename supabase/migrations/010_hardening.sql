-- 010: cycle/depth trigger hardening, signup fix, storage clean-up queue, indexes, tighter grants.

-- 1. Cycle + depth trigger: serialise per user (two concurrent moves can no longer create a cycle),
--    UNION (not UNION ALL) so a pre-existing cycle cannot loop forever, and count the moved subtree height.
create or replace function public.prevent_folder_cycle() returns trigger
language plpgsql set search_path = public as $$
declare anc_depth integer; sub_height integer;
begin
  if new.parent_folder_id is null then return new; end if;
  if new.parent_folder_id = new.id then raise exception 'A folder cannot be its own parent'; end if;
  perform pg_advisory_xact_lock(hashtext(new.user_id::text));
  if exists (
    with recursive anc(id, parent_folder_id) as (
      select id, parent_folder_id from public.folders where id = new.parent_folder_id
      union
      select f.id, f.parent_folder_id from public.folders f join anc a on f.id = a.parent_folder_id
    ) select 1 from anc where id = new.id
  ) then
    raise exception 'A folder cannot be moved inside one of its own subfolders';
  end if;
  with recursive anc(id, parent_folder_id) as (
    select id, parent_folder_id from public.folders where id = new.parent_folder_id
    union
    select f.id, f.parent_folder_id from public.folders f join anc a on f.id = a.parent_folder_id
  ) select count(*) into anc_depth from anc;
  with recursive sub(id, lvl) as (
    select id, 1 from public.folders where parent_folder_id = new.id
    union all
    select f.id, s.lvl + 1 from public.folders f join sub s on f.parent_folder_id = s.id where s.lvl < 20
  ) select coalesce(max(lvl), 0) into sub_height from sub;
  if anc_depth + 1 + sub_height > 12 then raise exception 'Folders can be nested at most 12 levels deep'; end if;
  return new;
end $$;

-- 2. Signup must never fail because of a long name or email.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(nullif(btrim(new.raw_user_meta_data->>'display_name'), ''), split_part(new.email, '@', 1)), 80))
  on conflict (id) do nothing;
  perform public.seed_default_subjects(new.id);
  update public.profiles set defaults_seeded = true where id = new.id;
  return new;
end $$;

-- 3. Storage clean-up queue. Every deleted file row (including cascades from folder/subject/account
--    deletion) queues its object path; the client drains the queue. Nothing is orphaned silently.
create table if not exists public.storage_gc (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  storage_path text not null unique,
  created_at timestamptz not null default now()
);
alter table public.storage_gc enable row level security;
drop policy if exists storage_gc_select on public.storage_gc;
create policy storage_gc_select on public.storage_gc for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists storage_gc_delete on public.storage_gc;
create policy storage_gc_delete on public.storage_gc for delete to authenticated using (user_id = (select auth.uid()));
grant select, delete on public.storage_gc to authenticated;

create or replace function public.queue_storage_gc() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.storage_gc (user_id, storage_path) values (old.user_id, old.storage_path)
  on conflict (storage_path) do nothing;
  return old;
end $$;
drop trigger if exists files_queue_gc on public.files;
create trigger files_queue_gc after delete on public.files for each row execute function public.queue_storage_gc();

-- 4. Indexes that cascades and lookups need (existing ones start with user_id).
create index if not exists files_folder_idx on public.files (folder_id);
create index if not exists files_subject_idx on public.files (subject_id);
create index if not exists folders_subject_idx on public.folders (subject_id);
create index if not exists progress_file_idx on public.reading_progress (file_id);
create index if not exists favourites_file_idx on public.favourites (file_id) where file_id is not null;
create index if not exists favourites_folder_idx on public.favourites (folder_id) where folder_id is not null;
create index if not exists favourites_subject_idx on public.favourites (subject_id) where subject_id is not null;

-- 5. Grants: trigger-only functions are not callable through the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.prevent_folder_cycle() from public, anon, authenticated;
revoke execute on function public.queue_storage_gc() from public, anon, authenticated;
revoke execute on function public.move_folder(uuid, uuid, uuid) from public, anon;

-- 6. Storage policies: reject path tricks such as "<me>/../<other>/x".
drop policy if exists "library select own" on storage.objects;
create policy "library select own" on storage.objects for select to authenticated
  using (bucket_id = 'library-files' and position('..' in name) = 0 and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "library insert own" on storage.objects;
create policy "library insert own" on storage.objects for insert to authenticated
  with check (bucket_id = 'library-files' and position('..' in name) = 0 and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "library update own" on storage.objects;
create policy "library update own" on storage.objects for update to authenticated
  using (bucket_id = 'library-files' and position('..' in name) = 0 and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'library-files' and position('..' in name) = 0 and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "library delete own" on storage.objects;
create policy "library delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'library-files' and position('..' in name) = 0 and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 7. Realtime for the queue is not needed; nothing else to publish.
