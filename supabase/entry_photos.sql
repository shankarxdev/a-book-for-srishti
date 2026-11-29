-- Extra photos of her. One row per picture, in the order they were saved.
-- The face photo and the photo with her stay on entries.
-- Safe to run more than once. Does not remove people, letters, or photos.

create extension if not exists pgcrypto;

create table if not exists public.entry_photos (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null,
  contributor_id uuid not null,
  storage_path text not null,
  sort_order integer not null default 0
);

alter table public.entry_photos add column if not exists entry_id uuid;
alter table public.entry_photos add column if not exists contributor_id uuid;
alter table public.entry_photos add column if not exists storage_path text;
alter table public.entry_photos add column if not exists sort_order integer not null default 0;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'entry_photos_entry_id_fkey'
      and conrelid = 'public.entry_photos'::regclass
  ) then
    alter table public.entry_photos
      add constraint entry_photos_entry_id_fkey
      foreign key (entry_id) references public.entries (id) on delete cascade;
  end if;
end $$;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'entry_photos_contributor_id_fkey'
      and conrelid = 'public.entry_photos'::regclass
  ) then
    alter table public.entry_photos
      add constraint entry_photos_contributor_id_fkey
      foreign key (contributor_id) references public.contributors (id) on delete cascade;
  end if;
end $$;

create index if not exists entry_photos_entry_idx
  on public.entry_photos (entry_id, sort_order);

create index if not exists entry_photos_contributor_idx
  on public.entry_photos (contributor_id);

alter table public.entry_photos enable row level security;

grant select, insert, delete on table public.entry_photos to anon, authenticated;

drop policy if exists "Anyone can read entry photos" on public.entry_photos;
create policy "Anyone can read entry photos"
  on public.entry_photos for select
  using (true);

drop policy if exists "Anyone can insert entry photos" on public.entry_photos;
create policy "Anyone can insert entry photos"
  on public.entry_photos for insert
  with check (true);

drop policy if exists "Anyone can delete entry photos" on public.entry_photos;
create policy "Anyone can delete entry photos"
  on public.entry_photos for delete
  using (true);

notify pgrst, 'reload schema';
