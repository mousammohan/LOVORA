-- Fresh install only: run this FIRST in the Supabase SQL Editor, then migration-v2, v3, v4 (all are safe to re-run).
-- Existing projects that already have public.gifts can skip this file.
create table if not exists public.gifts (
  id uuid primary key,
  owner uuid references auth.users(id),
  name text not null,
  payload jsonb not null,
  plan text not null,
  amount integer not null,
  order_id text unique not null,
  payment_id text unique,
  status text not null default 'pending' check (status in ('pending','paid')),
  created_at timestamptz not null default now(),
  expires_at timestamptz
);
alter table public.gifts enable row level security;
