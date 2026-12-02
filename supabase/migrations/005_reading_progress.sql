create table if not exists public.reading_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  file_id uuid not null references public.files(id) on delete cascade,
  current_page integer not null default 1 check (current_page >= 1),
  zoom_level double precision check (zoom_level is null or zoom_level > 0),
  updated_at timestamptz not null default now(),
  unique (user_id, file_id)
);
create index if not exists reading_progress_recent_idx on public.reading_progress (user_id, updated_at desc);
drop trigger if exists reading_progress_updated on public.reading_progress;
create trigger reading_progress_updated before update on public.reading_progress
  for each row execute function public.set_updated_at();
