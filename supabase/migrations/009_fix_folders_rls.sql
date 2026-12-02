-- 009: fix folders RLS recursion; enforce ownership + same-subject integrity with composite FKs.
alter table public.subjects add constraint subjects_id_user_key unique (id, user_id);
alter table public.folders  add constraint folders_id_subject_key unique (id, subject_id);

alter table public.folders
  drop constraint folders_subject_id_fkey,
  drop constraint folders_parent_folder_id_fkey,
  add constraint folders_subject_owner_fkey foreign key (subject_id, user_id)
      references public.subjects (id, user_id) on delete cascade on update cascade,
  add constraint folders_parent_same_subject_fkey foreign key (parent_folder_id, subject_id)
      references public.folders (id, subject_id) on delete cascade on update cascade;

alter table public.files
  drop constraint files_subject_id_fkey,
  drop constraint files_folder_id_fkey,
  add constraint files_subject_owner_fkey foreign key (subject_id, user_id)
      references public.subjects (id, user_id) on delete cascade on update cascade,
  add constraint files_folder_same_subject_fkey foreign key (folder_id, subject_id)
      references public.folders (id, subject_id) on delete cascade on update cascade;

drop policy folders_own on public.folders;
create policy folders_own on public.folders for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy files_own on public.files;
create policy files_own on public.files for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and storage_path like (select auth.uid())::text || '/%');

create or replace function public.move_folder(p_folder uuid, p_subject uuid, p_parent uuid) returns void
language plpgsql set search_path = public as $$
begin
  update public.folders set subject_id = p_subject, parent_folder_id = p_parent where id = p_folder;
  if not found then raise exception 'Folder not found'; end if;
end $$;
revoke all on function public.move_folder(uuid,uuid,uuid) from public, anon;
grant execute on function public.move_folder(uuid,uuid,uuid) to authenticated;

-- Cycle-trigger hardening lives in 010_hardening.sql.
-- NOTE: 009 is not re-runnable on its own (it renames constraints). Apply once, or use the Supabase CLI.
