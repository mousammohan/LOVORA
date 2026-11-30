-- Run in Supabase SQL Editor AFTER migration-v3.sql. Does not delete gifts.
-- Adds: song library, per-template settings (on/off, price, default song), private music bucket.
begin;

create table if not exists public.songs (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  artist text not null default '' check (char_length(artist) <= 120),
  src text not null,                              -- storage key "music/<uuid>.mp3" or an https:// URL
  templates text[] not null default '{birthday}', -- which templates can pick this song
  active boolean not null default true,           -- inactive = hidden from the buyer picker (existing gifts keep playing)
  created_at timestamptz not null default now()
);

create table if not exists public.templates (
  id text primary key,
  enabled boolean not null default true,
  price integer check (price is null or price between 100 and 1000000),  -- paise; null = default price in worker.js
  default_song uuid references public.songs(id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into public.templates(id) values ('birthday') on conflict do nothing;

alter table public.songs enable row level security;
alter table public.templates enable row level security;
revoke all on public.songs, public.templates from anon, authenticated;
grant select, insert, update, delete on public.songs, public.templates to service_role;

-- Private bucket for uploaded music (15 MB per file)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lovenote-music', 'lovenote-music', false, 15728640, array['audio/mpeg','audio/mp4','audio/x-m4a','audio/ogg'])
on conflict (id) do update set public = false, file_size_limit = 15728640,
  allowed_mime_types = array['audio/mpeg','audio/mp4','audio/x-m4a','audio/ogg'];

commit;
