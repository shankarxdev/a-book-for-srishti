-- Split each packed letter into its own column, then leave body empty.
-- Safe to run more than once. Does not delete people, entries, or photos.
-- Supabase → SQL Editor → paste this whole file → Run.
-- Add every column the app writes before any update, insert, or comment that names it.

alter table public.entries add column if not exists with_photo_path text;
alter table public.entries add column if not exists relation_to_her text;
alter table public.entries add column if not exists when_she_is_herself text;
alter table public.entries add column if not exists a_day_with_her text;
alter table public.entries add column if not exists one_thing_to_carry text;
alter table public.entries add column if not exists when_canada_is_quiet text;
alter table public.entries add column if not exists message_for_her text;

alter table public.entries alter column body drop not null;

-- Reads a packed entries.body the same way the app does.
-- A heading counts only when it is the first line, or the line above it is blank.
-- Straight and curly apostrophes are treated as the same character.
drop function if exists pg_temp.split_letter_answer(text, text[]);

create function pg_temp.split_letter_answer(source text, wanted text[])
returns text
language plpgsql
as $$
declare
  normalized text;
  lines text[];
  n int;
  i int;
  start_at int := 0;
  stop_at int;
  headings text[] := array[
    'When you''re yourself',
    'What I''ve learned from you',
    'A day I still think about',
    'A memory I keep',
    'One thing to carry',
    'What I want you to carry',
    'When Canada gets quiet',
    'Something I need you to know'
  ];
  wanted_norm text[];
begin
  if source is null or btrim(source) = '' then
    return null;
  end if;

  wanted_norm := array(
    select replace(replace(item, chr(8217), ''''), chr(8216), '''')
    from unnest(wanted) as item
  );

  normalized := replace(replace(replace(source, chr(8217), ''''), chr(8216), ''''), E'\r\n', E'\n');
  lines := regexp_split_to_array(normalized, E'\n');
  n := coalesce(array_length(lines, 1), 0);

  for i in 1..n loop
    if (i = 1 or btrim(lines[i - 1]) = '') and btrim(lines[i]) = any (wanted_norm) then
      start_at := i;
      exit;
    end if;
  end loop;

  if start_at = 0 then
    return null;
  end if;

  stop_at := n + 1;
  if start_at < n then
    for i in (start_at + 1)..n loop
      if btrim(lines[i - 1]) = '' and btrim(lines[i]) = any (headings) then
        stop_at := i;
        exit;
      end if;
    end loop;
  end if;

  if start_at + 1 > stop_at - 1 then
    return null;
  end if;

  -- Same edges as JavaScript trim(): spaces and line breaks, not only spaces.
  return nullif(
    regexp_replace(
      array_to_string(lines[start_at + 1:stop_at - 1], E'\n'),
      '^[[:space:]]+|[[:space:]]+$',
      '',
      'g'
    ),
    ''
  );
end;
$$;

-- Copy only into columns that are still empty, so a later edit is left alone.
update public.entries
set
  when_she_is_herself = coalesce(
    when_she_is_herself,
    pg_temp.split_letter_answer(body, array['When you''re yourself', 'What I''ve learned from you'])
  ),
  a_day_with_her = coalesce(
    a_day_with_her,
    pg_temp.split_letter_answer(body, array['A day I still think about', 'A memory I keep'])
  ),
  one_thing_to_carry = coalesce(
    one_thing_to_carry,
    pg_temp.split_letter_answer(body, array['One thing to carry', 'What I want you to carry'])
  ),
  when_canada_is_quiet = coalesce(
    when_canada_is_quiet,
    pg_temp.split_letter_answer(body, array['When Canada gets quiet'])
  ),
  message_for_her = coalesce(
    message_for_her,
    pg_temp.split_letter_answer(body, array['Something I need you to know'])
  )
where body is not null
  and (
    when_she_is_herself is null
    or a_day_with_her is null
    or one_thing_to_carry is null
    or when_canada_is_quiet is null
    or message_for_her is null
  );

update public.entries
set relation_to_her = btrim(relation_note)
where relation_to_her is null
  and relation_note is not null
  and char_length(btrim(relation_note)) between 1 and 120;

-- No recognized heading: keep the whole letter as the day they still think about.
-- Same rule the book uses when it has to read an old body.
drop function if exists pg_temp.letter_has_heading(text);

create function pg_temp.letter_has_heading(source text)
returns boolean
language plpgsql
as $$
declare
  normalized text;
  lines text[];
  n int;
  i int;
  headings text[] := array[
    'When you''re yourself',
    'What I''ve learned from you',
    'A day I still think about',
    'A memory I keep',
    'One thing to carry',
    'What I want you to carry',
    'When Canada gets quiet',
    'Something I need you to know'
  ];
begin
  if source is null or btrim(source) = '' then
    return false;
  end if;
  normalized := replace(replace(replace(source, chr(8217), ''''), chr(8216), ''''), E'\r\n', E'\n');
  lines := regexp_split_to_array(normalized, E'\n');
  n := coalesce(array_length(lines, 1), 0);
  for i in 1..n loop
    if (i = 1 or btrim(lines[i - 1]) = '') and btrim(lines[i]) = any (headings) then
      return true;
    end if;
  end loop;
  return false;
end;
$$;

update public.entries
set a_day_with_her = nullif(
  regexp_replace(replace(body, E'\r\n', E'\n'), '^[[:space:]]+|[[:space:]]+$', '', 'g'),
  ''
)
where body is not null
  and when_she_is_herself is null
  and a_day_with_her is null
  and one_thing_to_carry is null
  and when_canada_is_quiet is null
  and message_for_her is null
  and not pg_temp.letter_has_heading(body);

-- The answers now live in their own columns. Clear the packed copy.
-- This does not delete people, photos, or rows.
update public.entries
set body = null
where body is not null
  and (
    when_she_is_herself is not null
    or a_day_with_her is not null
    or one_thing_to_carry is not null
    or when_canada_is_quiet is not null
    or message_for_her is not null
  );

update public.entries
set body = null
where body is not null
  and btrim(body) = '';

-- A new save leaves body empty. Replace a check that still requires text there.
alter table public.entries drop constraint if exists entries_body_check;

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

alter table public.entries
  add constraint entries_body_check
  check (body is null or char_length(trim(body)) between 1 and 16000);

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
comment on column public.entries.body is 'Unused. Older letters were packed here until they were copied into the answer columns. New saves leave this empty.';

drop function if exists pg_temp.split_letter_answer(text, text[]);
drop function if exists pg_temp.letter_has_heading(text);

notify pgrst, 'reload schema';
