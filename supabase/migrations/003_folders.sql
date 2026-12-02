create table if not exists public.folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  parent_folder_id uuid references public.folders(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists folders_user_subject_idx on public.folders (user_id, subject_id);
create index if not exists folders_parent_idx on public.folders (parent_folder_id);
drop trigger if exists folders_updated on public.folders;
create trigger folders_updated before update on public.folders
  for each row execute function public.set_updated_at();

-- Reject cycles and absurd depth.
create or replace function public.prevent_folder_cycle() returns trigger
language plpgsql as $$
declare depth integer;
begin
  if new.parent_folder_id is null then return new; end if;
  if new.parent_folder_id = new.id then
    raise exception 'A folder cannot be its own parent';
  end if;
  if exists (
    with recursive anc as (
      select id, parent_folder_id from public.folders where id = new.parent_folder_id
      union all
      select f.id, f.parent_folder_id from public.folders f join anc a on f.id = a.parent_folder_id
    ) select 1 from anc where id = new.id
  ) then
    raise exception 'A folder cannot be moved inside one of its own subfolders';
  end if;
  with recursive anc as (
    select id, parent_folder_id from public.folders where id = new.parent_folder_id
    union all
    select f.id, f.parent_folder_id from public.folders f join anc a on f.id = a.parent_folder_id
  ) select count(*) into depth from anc;
  if depth >= 12 then raise exception 'Folders can be nested at most 12 levels deep'; end if;
  return new;
end $$;
drop trigger if exists folders_no_cycle on public.folders;
create trigger folders_no_cycle before insert or update of parent_folder_id on public.folders
  for each row execute function public.prevent_folder_cycle();
