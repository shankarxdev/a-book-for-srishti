-- For Srishti — memory notebook
-- Supabase → SQL Editor → Run

create extension if not exists "pgcrypto";

create table if not exists public.contributors (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  name text not null check (char_length(trim(name)) between 1 and 80),
  role text not null default 'contributor'
    check (role in ('contributor', 'srishti', 'admin')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  contributor_id uuid not null unique references public.contributors (id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 4000),
  photo_path text,
  relation_note text check (relation_note is null or char_length(trim(relation_note)) <= 120),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists contributors_sort_idx on public.contributors (sort_order, created_at);
create index if not exists contributors_token_idx on public.contributors (token);

alter table public.contributors enable row level security;
alter table public.entries enable row level security;

-- Public read (magic links are the access control for editing)
drop policy if exists "Anyone can read contributors" on public.contributors;
create policy "Anyone can read contributors" on public.contributors for select using (true);

drop policy if exists "Anyone can insert contributors" on public.contributors;
create policy "Anyone can insert contributors" on public.contributors for insert with check (true);

drop policy if exists "Anyone can update contributors" on public.contributors;
create policy "Anyone can update contributors" on public.contributors for update using (true);

drop policy if exists "Anyone can delete contributors" on public.contributors;
create policy "Anyone can delete contributors" on public.contributors for delete using (true);

drop policy if exists "Anyone can read entries" on public.entries;
create policy "Anyone can read entries" on public.entries for select using (true);

drop policy if exists "Anyone can insert entries" on public.entries;
create policy "Anyone can insert entries" on public.entries for insert with check (true);

drop policy if exists "Anyone can update entries" on public.entries;
create policy "Anyone can update entries" on public.entries for update using (true);

drop policy if exists "Anyone can delete entries" on public.entries;
create policy "Anyone can delete entries" on public.entries for delete using (true);

-- Photo storage bucket (run in Storage or via SQL if available)
insert into storage.buckets (id, name, public)
values ('memory-photos', 'memory-photos', true)
on conflict (id) do nothing;

drop policy if exists "Public read memory photos" on storage.objects;
create policy "Public read memory photos"
  on storage.objects for select
  using (bucket_id = 'memory-photos');

drop policy if exists "Public upload memory photos" on storage.objects;
create policy "Public upload memory photos"
  on storage.objects for insert
  with check (bucket_id = 'memory-photos');

drop policy if exists "Public update memory photos" on storage.objects;
create policy "Public update memory photos"
  on storage.objects for update
  using (bucket_id = 'memory-photos');
