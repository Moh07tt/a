-- Mohammed Al-Safi Cyber Intelligence: visitor comments
-- Run this entire script in Supabase SQL Editor.
create table if not exists public.site_comments (
  id bigint generated always as identity primary key,
  nickname text not null check (char_length(btrim(nickname)) between 2 and 40),
  content text not null check (char_length(btrim(content)) between 3 and 1000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

alter table public.site_comments enable row level security;

revoke all on table public.site_comments from anon, authenticated;
grant select, insert on table public.site_comments to anon, authenticated;

drop policy if exists "Public can read approved comments" on public.site_comments;
create policy "Public can read approved comments"
on public.site_comments for select
to anon, authenticated
using (status = 'approved');

drop policy if exists "Visitors can submit pending comments" on public.site_comments;
create policy "Visitors can submit pending comments"
on public.site_comments for insert
to anon, authenticated
with check (
  status = 'pending'
  and char_length(btrim(nickname)) between 2 and 40
  and char_length(btrim(content)) between 3 and 1000
);

-- No public UPDATE or DELETE policy is created.
-- Approve/reject comments only from the Supabase dashboard as project owner.
