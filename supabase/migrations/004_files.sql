create table if not exists public.files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  folder_id uuid references public.folders(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 255),
  original_name text not null,
  storage_path text not null unique,
  mime_type text not null,
  file_size bigint not null check (file_size >= 0),
  file_type text not null check (file_type in ('pdf', 'image')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists files_user_location_idx on public.files (user_id, subject_id, folder_id);
create index if not exists files_user_name_idx on public.files (user_id, lower(name));
drop trigger if exists files_updated on public.files;
create trigger files_updated before update on public.files
  for each row execute function public.set_updated_at();

-- Move a folder to another subject / parent. SECURITY INVOKER: RLS applies, and the composite foreign keys
-- added in 009 cascade the new subject to nested folders and files. Fails if the folder is not yours.
create or replace function public.move_folder(p_folder uuid, p_subject uuid, p_parent uuid) returns void
language plpgsql set search_path = public as $$
begin
  update public.folders set subject_id = p_subject, parent_folder_id = p_parent where id = p_folder;
  if not found then raise exception 'Folder not found'; end if;
end $$;
revoke all on function public.move_folder(uuid, uuid, uuid) from public, anon;
grant execute on function public.move_folder(uuid, uuid, uuid) to authenticated;
