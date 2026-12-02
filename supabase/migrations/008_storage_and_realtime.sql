-- Private bucket. 50 MB matches the Supabase free-tier per-object cap; raise it on paid plans.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('library-files', 'library-files', false, 52428800,
  array['application/pdf','image/png','image/jpeg','image/webp','image/gif','image/avif','image/bmp'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Objects live under {user_id}/..., and the first path segment must equal auth.uid().
drop policy if exists "library select own" on storage.objects;
create policy "library select own" on storage.objects for select to authenticated
  using (bucket_id = 'library-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "library insert own" on storage.objects;
create policy "library insert own" on storage.objects for insert to authenticated
  with check (bucket_id = 'library-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "library update own" on storage.objects;
create policy "library update own" on storage.objects for update to authenticated
  using (bucket_id = 'library-files' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'library-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "library delete own" on storage.objects;
create policy "library delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'library-files' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Realtime: full replica identity so DELETE events can be filtered by user_id.
alter table public.subjects replica identity full;
alter table public.folders replica identity full;
alter table public.files replica identity full;
alter table public.reading_progress replica identity full;
alter table public.favourites replica identity full;

do $$
declare t text;
begin
  foreach t in array array['subjects','folders','files','reading_progress','favourites'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
