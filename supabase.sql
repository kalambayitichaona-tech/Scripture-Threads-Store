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
