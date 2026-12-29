-- VIP codes: single use, checked by the database. Run once.
begin;

create table public.vip_codes (
  code text primary key,
  client_name text,
  used_at timestamptz
);
alter table public.vip_codes enable row level security;
revoke all on public.vip_codes from anon, authenticated;

alter table public.orders
  add column vip_code text,
  add column vip_discount numeric not null default 0;

create function public.apply_vip() returns trigger
language plpgsql security definer set search_path = '' as $$
declare off numeric;
begin
  new.vip_discount := 0;
  if new.vip_code is null then return new; end if;
  new.vip_code := upper(trim(new.vip_code));

  select coalesce(sum(least(greatest((i ->> 'price')::numeric, 0), 30)), 0) into off
  from (select i from jsonb_array_elements(new.items) as i
        where i ->> 'fit' = 'classic' limit 2) as free;

  update public.vip_codes set used_at = now()
  where code = new.vip_code and used_at is null;

  if not found or off = 0 then raise exception 'INVALID_VIP'; end if;

  new.vip_discount := off;
  new.total_amount := greatest(new.total_amount - off, 0);
  return new;
end $$;

create trigger apply_vip before insert on public.orders
for each row execute function public.apply_vip();

create or replace view public.order_list with (security_invoker = true) as
select o.id as order_no,
       o.created_at at time zone 'Asia/Jerusalem' as ordered_at,
       o.customer_name, o.customer_contact, o.delivery_address,
       i ->> 'title' as item,
       i ->> 'details' as details,
       (i ->> 'qty')::int as qty,
       (i ->> 'price')::numeric as price,
       o.total_amount as order_total,
       o.status, o.vip_code, o.vip_discount
from public.orders o
cross join lateral jsonb_array_elements(o.items) as i;

commit;

-- To make a code for a VIP client (run each time, change the name):
-- insert into public.vip_codes (code, client_name)
-- values ('VIP-' || upper(substr(md5(gen_random_uuid()::text), 1, 8)), 'Client name')
-- returning code;
