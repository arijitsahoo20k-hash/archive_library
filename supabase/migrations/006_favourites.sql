create table if not exists public.favourites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  file_id uuid references public.files(id) on delete cascade,
  folder_id uuid references public.folders(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint favourites_exactly_one_target check (num_nonnulls(file_id, folder_id, subject_id) = 1)
);
create unique index if not exists favourites_file_uniq on public.favourites (user_id, file_id) where file_id is not null;
create unique index if not exists favourites_folder_uniq on public.favourites (user_id, folder_id) where folder_id is not null;
create unique index if not exists favourites_subject_uniq on public.favourites (user_id, subject_id) where subject_id is not null;
