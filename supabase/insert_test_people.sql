-- Obviously fake people for admin testing.
-- Safe to run more than once. Does not truncate, delete, or replace anyone already on the roster.
-- photo_path is their face. with_photo_path is the photo with Srishti.

alter table public.entries add column if not exists with_photo_path text;
alter table public.entries add column if not exists relation_to_her text;
alter table public.entries add column if not exists when_she_is_herself text;
alter table public.entries add column if not exists a_day_with_her text;
alter table public.entries add column if not exists one_thing_to_carry text;
alter table public.entries add column if not exists when_canada_is_quiet text;
alter table public.entries add column if not exists message_for_her text;

alter table public.entries alter column body drop not null;

drop policy if exists "Public delete memory photos" on storage.objects;
create policy "Public delete memory photos"
  on storage.objects for delete
  using (bucket_id = 'memory-photos');

-- Removes a one-line file left while checking that photo delete needs the policy above.
delete from storage.objects
where bucket_id = 'memory-photos'
  and name = '__policy_probe/tiny.txt';

insert into public.contributors (id, token, name, role, sort_order) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'test-waiting-lila', 'Lila', 'contributor', 980),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', 'test-waiting-omar', 'Omar', 'contributor', 981),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', 'test-written-nia', 'Nia', 'contributor', 982),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa04', 'test-written-jules', 'Jules', 'contributor', 983)
on conflict (token) do nothing;

update public.contributors as c
set name = v.name
from (values
  ('test-waiting-lila', 'Lila'),
  ('test-waiting-omar', 'Omar'),
  ('test-written-nia', 'Nia'),
  ('test-written-jules', 'Jules')
) as v(token, name)
where c.token = v.token
  and c.name is distinct from v.name;

insert into public.entries (
  contributor_id,
  body,
  photo_path,
  with_photo_path,
  relation_note,
  relation_to_her,
  when_she_is_herself,
  a_day_with_her,
  one_thing_to_carry,
  when_canada_is_quiet,
  message_for_her
)
select
  c.id,
  null,
  'https://picsum.photos/seed/test-nia-face/640/640',
  'https://picsum.photos/seed/test-nia-with/960/640',
  'Friend',
  'Friend',
  'This is dummy text. Nia is not a real person.',
  'A made-up afternoon, only here so the admin list can show written.',
  'A fake note for the book page test.',
  'Nothing real. Delete this row from the admin page when the test is done.',
  'This page is sample data for the database. It is not a letter from anyone.'
from public.contributors c
where c.token = 'test-written-nia'
on conflict (contributor_id) do update
set
  photo_path = coalesce(public.entries.photo_path, excluded.photo_path),
  with_photo_path = coalesce(public.entries.with_photo_path, excluded.with_photo_path),
  relation_to_her = coalesce(public.entries.relation_to_her, excluded.relation_to_her),
  when_she_is_herself = coalesce(public.entries.when_she_is_herself, excluded.when_she_is_herself),
  a_day_with_her = coalesce(public.entries.a_day_with_her, excluded.a_day_with_her),
  one_thing_to_carry = coalesce(public.entries.one_thing_to_carry, excluded.one_thing_to_carry),
  when_canada_is_quiet = coalesce(public.entries.when_canada_is_quiet, excluded.when_canada_is_quiet),
  message_for_her = coalesce(public.entries.message_for_her, excluded.message_for_her),
  body = null;

insert into public.entries (
  contributor_id,
  body,
  photo_path,
  with_photo_path,
  relation_note,
  relation_to_her,
  when_she_is_herself,
  a_day_with_her,
  one_thing_to_carry,
  when_canada_is_quiet,
  message_for_her
)
select
  c.id,
  null,
  'https://picsum.photos/seed/test-jules-face/640/640',
  'https://picsum.photos/seed/test-jules-with/960/640',
  'Friend',
  'Friend',
  'This is dummy text. Jules is not a real person.',
  'Another made-up day, so a second written row is easy to find.',
  'A second fake note, kept only for the delete test.',
  'Still nothing real. This row can go as soon as the buttons are checked.',
  'Sample data. The face photo and the photo with Srishti are both placeholders.'
from public.contributors c
where c.token = 'test-written-jules'
on conflict (contributor_id) do update
set
  photo_path = coalesce(public.entries.photo_path, excluded.photo_path),
  with_photo_path = coalesce(public.entries.with_photo_path, excluded.with_photo_path),
  relation_to_her = coalesce(public.entries.relation_to_her, excluded.relation_to_her),
  when_she_is_herself = coalesce(public.entries.when_she_is_herself, excluded.when_she_is_herself),
  a_day_with_her = coalesce(public.entries.a_day_with_her, excluded.a_day_with_her),
  one_thing_to_carry = coalesce(public.entries.one_thing_to_carry, excluded.one_thing_to_carry),
  when_canada_is_quiet = coalesce(public.entries.when_canada_is_quiet, excluded.when_canada_is_quiet),
  message_for_her = coalesce(public.entries.message_for_her, excluded.message_for_her),
  body = null;

-- Existing dummy letters keep their old wording on conflict. Rename only these four.
update public.entries e
set
  body = case
    when e.when_she_is_herself is not null
      or e.a_day_with_her is not null
      or e.one_thing_to_carry is not null
      or e.when_canada_is_quiet is not null
      or e.message_for_her is not null
    then null
    else e.body
  end,
  when_she_is_herself = replace(
    replace(coalesce(e.when_she_is_herself, ''), 'TEST Written Nia', 'Nia'),
    'TEST Written Jules',
    'Jules'
  ),
  relation_note = case when e.relation_note = 'TEST only' then 'Friend' else e.relation_note end,
  relation_to_her = case when e.relation_to_her = 'TEST only' then 'Friend' else e.relation_to_her end
from public.contributors c
where e.contributor_id = c.id
  and c.token in ('test-written-nia', 'test-written-jules')
  and (
    coalesce(e.body, '') like '%TEST Written%'
    or coalesce(e.when_she_is_herself, '') like '%TEST Written%'
    or e.relation_note = 'TEST only'
    or e.relation_to_her = 'TEST only'
  );
