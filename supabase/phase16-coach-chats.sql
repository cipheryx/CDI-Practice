-- Phase 16 — saved coach chats and photos
--
-- Each learner's conversations with the AI coach, plus a PRIVATE bucket for the
-- photos they send. A learner can only ever see and change their own.
-- Until this is run the coach still answers, but chats are not saved.
--
-- Run once in the Supabase SQL editor. Safe to re-run.

create table if not exists public.coach_chats (
  id         uuid primary key,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title      text not null check (char_length(title) between 1 and 80),
  pinned     boolean not null default false,
  messages   jsonb not null default '[]'::jsonb
             check (jsonb_typeof(messages) = 'array' and octet_length(messages::text) <= 1000000),
  material   text check (char_length(material) <= 50000),
  updated_at timestamptz not null default now()
);

create index if not exists coach_chats_by_user on public.coach_chats (user_id, pinned desc, updated_at desc);

alter table public.coach_chats enable row level security;
revoke all on public.coach_chats from anon;
grant select, insert, update, delete on public.coach_chats to authenticated;

drop policy if exists "coach chats own" on public.coach_chats;
create policy "coach chats own"
  on public.coach_chats for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('coach-photos', 'coach-photos', false, 1048576, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Files live at "<user id>/<chat id>/<photo id>.jpg".
drop policy if exists "coach photos read own" on storage.objects;
create policy "coach photos read own"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'coach-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "coach photos add own" on storage.objects;
create policy "coach photos add own"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'coach-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "coach photos delete own" on storage.objects;
create policy "coach photos delete own"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'coach-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
