-- Girlfriend template, optional voice notes. Safe to rerun after migration-v4.
begin;
insert into public.templates(id, enabled, price) values ('girlfriend', true, 9900) on conflict (id) do nothing;
update storage.buckets set allowed_mime_types = case when allowed_mime_types is null then null else array(select distinct unnest(allowed_mime_types || array['audio/mp4','audio/webm','audio/ogg'])) end where id='lovenote-media';
commit;
