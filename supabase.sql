-- Run once in the Supabase SQL editor.
create table public.orders (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  customer_name text not null,
  customer_contact text not null,
  delivery_address text not null,
  items jsonb not null,
  total_amount numeric not null,
  status text not null default 'pending'
);

alter table public.orders enable row level security;

-- Visitors can place orders but cannot read, change or delete them.
create policy "place orders" on public.orders
  for insert to anon with check (status = 'pending');
grant insert on public.orders to anon;

-- Readable list: one row per item. Private to you (not for website visitors).
create view public.order_list with (security_invoker = true) as
select o.id as order_no,
       o.created_at at time zone 'Asia/Nicosia' as ordered_at,
       o.customer_name, o.customer_contact, o.delivery_address,
       i ->> 'title' as item,
       i ->> 'details' as details,
       (i ->> 'qty')::int as qty,
       (i ->> 'price')::numeric as price,
       o.total_amount as order_total,
       o.status
from public.orders o
cross join lateral jsonb_array_elements(o.items) as i;

revoke all on public.order_list from anon, authenticated;
