-- Run in Supabase SQL Editor AFTER migration-v2.sql. Does not delete gifts.
-- Enables login-free gifts: buyers no longer need an account.
begin;
alter table public.gifts alter column owner drop not null;
alter table public.gifts add column if not exists expires_at timestamptz;
commit;
