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
  -- Older letters only. New answers live in the columns below.
  body text check (char_length(trim(body)) between 1 and 16000),
  photo_path text,
  with_photo_path text,
  relation_note text check (relation_note is null or char_length(trim(relation_note)) <= 120),
  relation_to_her text,
  when_she_is_herself text,
  a_day_with_her text,
  one_thing_to_carry text,
  when_canada_is_quiet text,
  message_for_her text,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Closing notes can run long. Raise the cap on databases created with the old check.
do $$
declare
  r record;
begin
  for r in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where nsp.nspname = 'public'
      and rel.relname = 'entries'
      and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ilike '%body%'
  loop
    execute format('alter table public.entries drop constraint %I', r.conname);
  end loop;
end $$;

alter table public.entries add constraint entries_body_check
  check (body is null or char_length(trim(body)) between 1 and 16000);

-- photo_path is their face (the wall). with_photo_path is them with Srishti (their page).
alter table public.entries add column if not exists with_photo_path text;

-- One column per answer. Existing rows keep body until split_entry_answers.sql copies them out.
alter table public.entries add column if not exists relation_to_her text;
alter table public.entries add column if not exists when_she_is_herself text;
alter table public.entries add column if not exists a_day_with_her text;
alter table public.entries add column if not exists one_thing_to_carry text;
alter table public.entries add column if not exists when_canada_is_quiet text;
alter table public.entries add column if not exists message_for_her text;

alter table public.entries alter column body drop not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'entries_relation_to_her_check'
  ) then
    alter table public.entries
      add constraint entries_relation_to_her_check
      check (relation_to_her is null or char_length(trim(relation_to_her)) <= 120);
  end if;
end $$;

comment on table public.contributors is 'People asked to write for Srishti, including Srishti and Shankar.';
comment on table public.entries is 'One row per person: their answers, their face photo, and their photo with Srishti.';
comment on column public.entries.photo_path is 'Their face. Shown on the wall.';
comment on column public.entries.with_photo_path is 'A photo of them with Srishti. Shown on their book page.';
comment on column public.entries.relation_note is 'What they are to her. Kept so older reads still work.';
comment on column public.entries.relation_to_her is 'What they are to her. Sister, friend, the one who calls at midnight.';
comment on column public.entries.when_she_is_herself is 'What she is like when she is just herself.';
comment on column public.entries.a_day_with_her is 'A day with her they still think about.';
comment on column public.entries.one_thing_to_carry is 'One thing she should carry to Canada.';
comment on column public.entries.when_canada_is_quiet is 'What she should remember when Canada gets quiet.';
comment on column public.entries.message_for_her is 'The long note. Something they need her to know.';
comment on column public.entries.body is 'Older letters packed into one text. New answers are stored in their own columns.';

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

drop policy if exists "Public delete memory photos" on storage.objects;
create policy "Public delete memory photos"
  on storage.objects for delete
  using (bucket_id = 'memory-photos');
