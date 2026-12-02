create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  color text not null default '#4a6fa5' check (color ~ '^#[0-9a-fA-F]{6}$'),
  description text check (description is null or char_length(description) <= 300),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists subjects_user_name_uniq on public.subjects (user_id, lower(name));
create index if not exists subjects_user_order_idx on public.subjects (user_id, sort_order);
drop trigger if exists subjects_updated on public.subjects;
create trigger subjects_updated before update on public.subjects
  for each row execute function public.set_updated_at();

-- Internal helper: idempotent thanks to the unique (user_id, lower(name)) index.
create or replace function public.seed_default_subjects(p_user uuid) returns void
language sql security definer set search_path = public as $$
  insert into public.subjects (user_id, name, color, sort_order) values
    (p_user, 'Physics',     '#4a6fa5', 0),
    (p_user, 'Chemistry',   '#c2692e', 1),
    (p_user, 'Mathematics', '#7d9378', 2)
  on conflict (user_id, (lower(name))) do nothing;
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  perform public.seed_default_subjects(new.id);
  update public.profiles set defaults_seeded = true where id = new.id;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Safety net called by the client after login (covers accounts created before this
-- migration). Runs at most once per user, so deleting a default subject sticks.
create or replace function public.ensure_default_subjects() returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); seeded boolean;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  insert into public.profiles (id) values (uid) on conflict (id) do nothing;
  select defaults_seeded into seeded from public.profiles where id = uid for update;
  if not seeded then
    perform public.seed_default_subjects(uid);
    update public.profiles set defaults_seeded = true where id = uid;
  end if;
end $$;

revoke all on function public.seed_default_subjects(uuid) from public, anon, authenticated;
revoke all on function public.ensure_default_subjects() from public, anon;
grant execute on function public.ensure_default_subjects() to authenticated;
