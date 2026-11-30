-- LovNote: change the Birthday price to ₹99 for new orders.
-- Run in Supabase SQL Editor after migration-v4.sql if a saved override exists.
-- Does not alter existing gifts, orders, payments, enabled state or default songs.
begin;
update public.templates
set price = 9900, updated_at = now()
where id = 'birthday' and price is not null and price <> 9900;
commit;
