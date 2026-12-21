-- Toy Soldier Airsoft E-Commerce Schema for Supabase (PostgreSQL)
-- Run this in the Supabase SQL Editor to initialize tables, RLS, and functions.

create extension if not exists "pgcrypto";

-- 1. Store Owners (Authorized Inventory Managers)
create table if not exists public.store_owners (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  created_at timestamptz not null default now()
);

alter table public.store_owners enable row level security;

create policy "Owners can read own owner record"
  on public.store_owners
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Helper function to check if current user is an authorized Toy Soldier owner
create or replace function public.is_store_owner()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.store_owners
    where user_id = auth.uid()
  );
$$;

-- 2. Products / Inventory
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  name text not null,
  slug text not null unique,
  category text not null check (
    category in ('AEG', 'GBB', 'HPA', 'Attachments', 'Gear', 'BBs & Gas', 'Etc.')
  ),
  description text not null default '',
  price numeric(10, 2) not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  fps integer check (fps is null or fps >= 0),
  caliber text default '6mm BB',
  image_url text,
  images jsonb not null default '[]'::jsonb,
  youtube_url text,
  specs jsonb not null default '[]'::jsonb,
  includes jsonb not null default '[]'::jsonb,
  featured boolean not null default false,
  is_active boolean not null default true,
  arrival_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category on public.products(category);
create index if not exists idx_products_active on public.products(is_active);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

alter table public.products enable row level security;

create policy "Public can view active products"
  on public.products
  for select
  to anon, authenticated
  using (is_active = true or public.is_store_owner());

create policy "Owners can insert products"
  on public.products
  for insert
  to authenticated
  with check (public.is_store_owner());

create policy "Owners can update products"
  on public.products
  for update
  to authenticated
  using (public.is_store_owner())
  with check (public.is_store_owner());

create policy "Owners can delete products"
  on public.products
  for delete
  to authenticated
  using (public.is_store_owner());

-- 3. Orders & Order Items
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  shipping_address text not null,
  status text not null default 'pending' check (
    status in ('pending', 'processing', 'shipped', 'completed', 'cancelled')
  ),
  total_amount numeric(10, 2) not null check (total_amount >= 0),
  created_at timestamptz not null default now()
);

alter table public.orders enable row level security;

create policy "Owners can view all orders"
  on public.orders
  for select
  to authenticated
  using (public.is_store_owner());

create policy "Owners can update orders"
  on public.orders
  for update
  to authenticated
  using (public.is_store_owner())
  with check (public.is_store_owner());

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(10, 2) not null check (unit_price >= 0)
);

alter table public.order_items enable row level security;

create policy "Owners can view order items"
  on public.order_items
  for select
  to authenticated
  using (public.is_store_owner());

-- 4. Atomic Checkout Function (validates stock, decrements inventory, creates order)
create or replace function public.place_order(
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_shipping_address text,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
as $$
declare
  v_order_id uuid;
  v_total numeric(10, 2) := 0;
  v_item jsonb;
  v_product record;
  v_qty integer;
begin
  if jsonb_array_length(p_items) = 0 then
    raise exception 'Cart cannot be empty';
  end if;

  insert into public.orders (customer_name, customer_email, customer_phone, shipping_address, total_amount)
  values (p_customer_name, p_customer_email, p_customer_phone, p_shipping_address, 0)
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item->>'quantity')::integer;
    if v_qty <= 0 then
      raise exception 'Quantity must be positive';
    end if;

    select id, name, price, stock, is_active
      into v_product
      from public.products
      where id = (v_item->>'product_id')::uuid
      for update;

    if not found or not v_product.is_active then
      raise exception 'Product not available';
    end if;

    if v_product.stock < v_qty then
      raise exception 'Insufficient stock for %', v_product.name;
    end if;

    update public.products
      set stock = stock - v_qty
      where id = v_product.id;

    insert into public.order_items (order_id, product_id, product_name, quantity, unit_price)
      values (v_order_id, v_product.id, v_product.name, v_qty, v_product.price);

    v_total := v_total + (v_product.price * v_qty);
  end loop;

  update public.orders
    set total_amount = v_total
    where id = v_order_id;

  return v_order_id;
end;
$$;

-- 5. Site Settings (Mini CMS)
create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  logo_url text,
  footer_description text not null default 'Precision airsoft rifles, gas blowback sidearms, HPA builds, and tactical gear. Stay mission-ready with our latest drops.',
  landline text not null default '(02) 8555-0192',
  mobile_phone text not null default '+63 917 555 0148',
  facebook_url text not null default 'https://facebook.com',
  tiktok_url text not null default 'https://tiktok.com',
  youtube_url text not null default 'https://youtube.com',
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id) values (1) on conflict (id) do nothing;

alter table public.site_settings enable row level security;

create policy "Public can read site settings"
  on public.site_settings
  for select
  to anon, authenticated
  using (true);

create policy "Owners can update site settings"
  on public.site_settings
  for update
  to authenticated
  using (public.is_store_owner())
  with check (public.is_store_owner());

create policy "Owners can insert site settings"
  on public.site_settings
  for insert
  to authenticated
  with check (public.is_store_owner());

-- 6. Email Subscribers
create table if not exists public.email_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.email_subscribers enable row level security;

create policy "Public can subscribe email"
  on public.email_subscribers
  for insert
  to anon, authenticated
  with check (true);

create policy "Owners can view email subscribers"
  on public.email_subscribers
  for select
  to authenticated
  using (public.is_store_owner());

create policy "Owners can delete email subscribers"
  on public.email_subscribers
  for delete
  to authenticated
  using (public.is_store_owner());
