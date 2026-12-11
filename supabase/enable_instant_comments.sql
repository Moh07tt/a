-- Enable instant public comments for Mohammed Al-Safi Cyber Intelligence
-- Run this once in Supabase SQL Editor.

alter table public.site_comments
  alter column status set default 'approved';

drop policy if exists "Public can read approved comments" on public.site_comments;
create policy "Public can read approved comments"
on public.site_comments for select
to anon, authenticated
using (status = 'approved');

drop policy if exists "Visitors can submit pending comments" on public.site_comments;
drop policy if exists "Visitors can submit approved comments" on public.site_comments;
create policy "Visitors can submit approved comments"
on public.site_comments for insert
to anon, authenticated
with check (
  status = 'approved'
  and char_length(btrim(nickname)) between 2 and 40
  and char_length(btrim(content)) between 3 and 1000
);

-- Existing approved comments remain visible.
-- Existing pending/rejected comments remain hidden until changed to approved.
