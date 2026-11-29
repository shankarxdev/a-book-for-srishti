-- For Srishti — schema + dummy data
-- Supabase → SQL Editor → Run once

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
  body text not null check (char_length(trim(body)) between 1 and 16000),
  photo_path text,
  with_photo_path text,
  relation_note text check (relation_note is null or char_length(trim(relation_note)) <= 120),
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
  check (char_length(trim(body)) between 1 and 16000);

-- photo_path is their face (the wall). with_photo_path is them with Srishti (their page).
alter table public.entries add column if not exists with_photo_path text;

create index if not exists contributors_sort_idx on public.contributors (sort_order, created_at);
create index if not exists contributors_token_idx on public.contributors (token);

alter table public.contributors enable row level security;
alter table public.entries enable row level security;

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

-- Wipe + seed demo roster (safe for this gift project)
truncate table public.entries cascade;
truncate table public.contributors cascade;

insert into public.contributors (id, token, name, role, sort_order, created_at) values
  ('11111111-1111-1111-1111-111111111101', 'shankar-demo', 'Shankar', 'admin', 0, '2026-11-01T10:00:00Z'),
  ('11111111-1111-1111-1111-111111111102', 'dishaani-demo', 'Dishani', 'contributor', 1, '2026-11-02T10:00:00Z'),
  ('11111111-1111-1111-1111-111111111103', 'srijoni-demo', 'Srijani', 'contributor', 2, '2026-11-03T10:00:00Z'),
  ('11111111-1111-1111-1111-111111111105', 'sancharina-demo', 'Sancharina', 'contributor', 4, '2026-11-05T10:00:00Z'),
  ('11111111-1111-1111-1111-111111111199', 'srishti-demo', 'Srishti', 'srishti', 999, '2026-11-01T09:00:00Z');

insert into public.entries (id, contributor_id, body, photo_path, relation_note, updated_at, created_at) values
(
  '22222222-2222-2222-2222-222222222202',
  '11111111-1111-1111-1111-111111111102',
  E'What I’ve learned from you\nKindness is not soft — it is brave. You make people feel chosen.\n\nA memory I keep\nLate-night talks where you somehow turned my worries into something lighter.\n\nWhat I want you to carry\nWe will be right here, cheering for every ordinary Tuesday you make beautiful.',
  'https://picsum.photos/seed/dishaani-for-srishti/640/640',
  'Friend',
  now(), now()
),
(
  '22222222-2222-2222-2222-222222222203',
  '11111111-1111-1111-1111-111111111103',
  E'What I’ve learned from you\nHow to celebrate small wins, and how to show up even when life is messy.\n\nA memory I keep\nYour laugh in the room — the loud one that starts everyone else laughing too.\n\nWhat I want you to carry\nA piece of home is always waiting for you. Write to us. Visit in stories.',
  'https://picsum.photos/seed/srijoni-for-srishti/640/640',
  'Sister-friend',
  now(), now()
),
(
  '22222222-2222-2222-2222-222222222205',
  '11111111-1111-1111-1111-111111111105',
  E'What I’ve learned from you\nLove is noticing someone a little every day.\n\nA memory I keep\nYour laugh filling the whole house.\n\nWhat I want you to carry\nWhen a new morning begins in Canada, remember — there will always be a place for you here.',
  'https://picsum.photos/seed/sancharina-for-srishti/640/640',
  'Family',
  now(), now()
);
