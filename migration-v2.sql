-- Run in existing Supabase SQL Editor. Does not delete gifts or users.
begin;
alter table public.gifts enable row level security;
revoke all on public.gifts from anon, authenticated;
grant select, insert, update, delete on public.gifts to service_role;
create index if not exists gifts_owner_created_idx on public.gifts(owner, created_at desc);
update storage.buckets set public=false, file_size_limit=10485760, allowed_mime_types=array['image/jpeg','image/png','image/webp','video/mp4'] where id='lovenote-media';
commit;
