-- NexPharm Supabase PostgreSQL Schema
-- Matches src/lib/powersync/schema.ts and src/types/database-types.ts
-- Run this in Supabase Dashboard -> SQL Editor before running seed.sql

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. TABLES
-- ============================================================================

-- PHARMACIES
create table if not exists public.pharmacies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  license_number text not null,
  address text not null,
  city text not null,
  state text not null,
  pincode text not null,
  phone text not null,
  email text,
  gst_number text,
  owner_id uuid not null references auth.users(id) on delete cascade,
  subscription_plan text not null default 'free' check (subscription_plan in ('free', 'basic', 'pro', 'enterprise')),
  subscription_expires_at timestamptz,
  is_active boolean not null default true,
  logo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists pharmacies_owner_idx on public.pharmacies(owner_id);
create index if not exists pharmacies_active_idx on public.pharmacies(is_active);

-- PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  avatar_url text,
  default_pharmacy_id uuid references public.pharmacies(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- PHARMACY MEMBERS
create table if not exists public.pharmacy_members (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'pharmacist', 'cashier')),
  is_active boolean not null default true,
  invited_by uuid references auth.users(id) on delete set null,
  joined_at timestamptz not null default now(),
  unique (pharmacy_id, user_id)
);

create index if not exists pharmacy_members_pharmacy_idx on public.pharmacy_members(pharmacy_id);
create index if not exists pharmacy_members_user_idx on public.pharmacy_members(user_id);
create index if not exists pharmacy_members_active_idx on public.pharmacy_members(is_active);

-- SUPPLIERS
create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  name text not null,
  contact_person text,
  phone text not null,
  email text,
  address text,
  gst_number text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists suppliers_pharmacy_idx on public.suppliers(pharmacy_id);

-- MEDICINES (Global Master Catalog - no pharmacy_id)
create table if not exists public.medicines (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  generic_name text,
  brand_names text,
  manufacturer text,
  category text,
  strength text,
  pack_size text,
  how_to_use text,
  dosage_adults text,
  dosage_children text,
  dosage_elderly text,
  duration text,
  side_effects text,
  warnings text,
  shelf_life text,
  barcode text,
  requires_prescription boolean default false,
  medicine_image_url text,
  medicine_images text,
  package_image_url text,
  unit_type text,
  medicine_group text,
  tags text,
  is_active boolean default true,
  is_otc boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists medicines_barcode_idx on public.medicines(barcode);
create index if not exists medicines_name_idx on public.medicines(name);
create index if not exists medicines_active_idx on public.medicines(is_active);

-- PHARMACY MEDICINES (Junction Table)
create table if not exists public.pharmacy_medicines (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  medicine_id uuid not null references public.medicines(id) on delete cascade,
  mrp numeric(10, 2) not null default 0,
  price_range_min numeric(10, 2) not null default 0,
  price_range_max numeric(10, 2) not null default 0,
  stock_quantity integer not null default 0,
  reorder_level integer not null default 10,
  storage_conditions text,
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (pharmacy_id, medicine_id)
);

create index if not exists pharmacy_medicines_pharmacy_idx on public.pharmacy_medicines(pharmacy_id);
create index if not exists pharmacy_medicines_medicine_idx on public.pharmacy_medicines(medicine_id);
create index if not exists pharmacy_medicines_available_idx on public.pharmacy_medicines(pharmacy_id, is_available);

-- MEDICINE BATCHES
create table if not exists public.medicine_batches (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  medicine_id uuid not null references public.medicines(id) on delete cascade,
  supplier_id uuid references public.suppliers(id) on delete set null,
  batch_number text not null,
  manufacture_date text,
  expiry_date text not null,
  mrp numeric(10, 2) not null default 0,
  purchase_price numeric(10, 2) not null default 0,
  selling_price numeric(10, 2) not null default 0,
  quantity integer not null default 0,
  available_quantity integer not null default 0,
  gst_percentage numeric(5, 2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists medicine_batches_pharmacy_idx on public.medicine_batches(pharmacy_id);
create index if not exists medicine_batches_medicine_idx on public.medicine_batches(pharmacy_id, medicine_id);
create index if not exists medicine_batches_expiry_idx on public.medicine_batches(pharmacy_id, expiry_date);
create index if not exists medicine_batches_batch_number_idx on public.medicine_batches(pharmacy_id, batch_number);

-- CUSTOMERS
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  name text not null,
  phone text not null,
  email text,
  address text,
  date_of_birth text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists customers_pharmacy_idx on public.customers(pharmacy_id);
create index if not exists customers_phone_idx on public.customers(pharmacy_id, phone);
create index if not exists customers_email_idx on public.customers(pharmacy_id, email);

-- SALES
create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  invoice_number text not null,
  customer_id uuid references public.customers(id) on delete set null,
  user_id uuid not null references auth.users(id) on delete restrict,
  total_amount numeric(10, 2) not null default 0,
  discount_amount numeric(10, 2) not null default 0,
  tax_amount numeric(10, 2) not null default 0,
  net_amount numeric(10, 2) not null default 0,
  payment_method text,
  payment_status text not null default 'paid',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists sales_pharmacy_idx on public.sales(pharmacy_id);
create index if not exists sales_user_idx on public.sales(pharmacy_id, user_id);
create index if not exists sales_customer_idx on public.sales(pharmacy_id, customer_id);
create index if not exists sales_created_idx on public.sales(pharmacy_id, created_at);
create index if not exists sales_invoice_idx on public.sales(pharmacy_id, invoice_number);

-- SALE ITEMS
create table if not exists public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  medicine_batch_id uuid references public.medicine_batches(id) on delete set null,
  medicine_name text not null,
  batch_number text,
  quantity integer not null,
  unit_price numeric(10, 2) not null,
  discount numeric(10, 2) not null default 0,
  gst_percentage numeric(5, 2) default 0,
  gst_amount numeric(10, 2) default 0,
  total_price numeric(10, 2) not null,
  created_at timestamptz not null default now()
);

create index if not exists sale_items_sale_idx on public.sale_items(sale_id);
create index if not exists sale_items_pharmacy_idx on public.sale_items(pharmacy_id);

-- EXPIRY ALERTS
create table if not exists public.expiry_alerts (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  medicine_batch_id uuid not null references public.medicine_batches(id) on delete cascade,
  alert_type text not null check (alert_type in ('15_days', '30_days', '90_days', 'expired')),
  is_acknowledged boolean not null default false,
  acknowledged_by uuid references auth.users(id) on delete set null,
  acknowledged_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists expiry_alerts_pharmacy_idx on public.expiry_alerts(pharmacy_id);
create index if not exists expiry_alerts_batch_idx on public.expiry_alerts(pharmacy_id, medicine_batch_id);
create index if not exists expiry_alerts_acknowledged_idx on public.expiry_alerts(pharmacy_id, is_acknowledged);

-- STOCK ALERTS
create table if not exists public.stock_alerts (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  medicine_id uuid not null references public.medicines(id) on delete cascade,
  current_stock integer not null,
  reorder_level integer not null,
  is_resolved boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists stock_alerts_pharmacy_idx on public.stock_alerts(pharmacy_id);
create index if not exists stock_alerts_medicine_idx on public.stock_alerts(pharmacy_id, medicine_id);
create index if not exists stock_alerts_resolved_idx on public.stock_alerts(pharmacy_id, is_resolved);

-- ============================================================================
-- 2. ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Helper function to check active membership in a pharmacy
create or replace function public.is_pharmacy_member(p_pharmacy_id uuid)
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1
    from public.pharmacy_members pm
    where pm.pharmacy_id = p_pharmacy_id
      and pm.user_id = auth.uid()
      and pm.is_active = true
  );
$$;

alter table public.pharmacies enable row level security;
alter table public.profiles enable row level security;
alter table public.pharmacy_members enable row level security;
alter table public.suppliers enable row level security;
alter table public.medicines enable row level security;
alter table public.pharmacy_medicines enable row level security;
alter table public.medicine_batches enable row level security;
alter table public.customers enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.expiry_alerts enable row level security;
alter table public.stock_alerts enable row level security;

-- Pharmacies: allow reading pharmacy metadata (needed by /register Pharmacy ID check) and owner/member updates
drop policy if exists "pharmacies_select_all" on public.pharmacies;
create policy "pharmacies_select_all" on public.pharmacies
  for select using (true);

drop policy if exists "pharmacies_owner_write" on public.pharmacies;
create policy "pharmacies_owner_write" on public.pharmacies
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- Profiles: users manage their own profile
drop policy if exists "profiles_self_all" on public.profiles;
create policy "profiles_self_all" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

-- Pharmacy members: members can read their pharmacy's members; users can insert own membership on signup
drop policy if exists "pharmacy_members_select" on public.pharmacy_members;
create policy "pharmacy_members_select" on public.pharmacy_members
  for select using (user_id = auth.uid() or public.is_pharmacy_member(pharmacy_id));

drop policy if exists "pharmacy_members_insert_self" on public.pharmacy_members;
create policy "pharmacy_members_insert_self" on public.pharmacy_members
  for insert with check (user_id = auth.uid());

drop policy if exists "pharmacy_members_update_member" on public.pharmacy_members;
create policy "pharmacy_members_update_member" on public.pharmacy_members
  for update using (public.is_pharmacy_member(pharmacy_id));

-- Medicines (global catalog): authenticated users can read and insert/update
drop policy if exists "medicines_auth_select" on public.medicines;
create policy "medicines_auth_select" on public.medicines
  for select to authenticated using (true);

drop policy if exists "medicines_auth_write" on public.medicines;
create policy "medicines_auth_write" on public.medicines
  for all to authenticated using (true) with check (true);

-- Tenant-scoped tables: accessible to active members of that pharmacy
drop policy if exists "suppliers_member_all" on public.suppliers;
create policy "suppliers_member_all" on public.suppliers
  for all using (public.is_pharmacy_member(pharmacy_id)) with check (public.is_pharmacy_member(pharmacy_id));

drop policy if exists "pharmacy_medicines_member_all" on public.pharmacy_medicines;
create policy "pharmacy_medicines_member_all" on public.pharmacy_medicines
  for all using (public.is_pharmacy_member(pharmacy_id)) with check (public.is_pharmacy_member(pharmacy_id));

drop policy if exists "medicine_batches_member_all" on public.medicine_batches;
create policy "medicine_batches_member_all" on public.medicine_batches
  for all using (public.is_pharmacy_member(pharmacy_id)) with check (public.is_pharmacy_member(pharmacy_id));

drop policy if exists "customers_member_all" on public.customers;
create policy "customers_member_all" on public.customers
  for all using (public.is_pharmacy_member(pharmacy_id)) with check (public.is_pharmacy_member(pharmacy_id));

drop policy if exists "sales_member_all" on public.sales;
create policy "sales_member_all" on public.sales
  for all using (public.is_pharmacy_member(pharmacy_id)) with check (public.is_pharmacy_member(pharmacy_id));

drop policy if exists "sale_items_member_all" on public.sale_items;
create policy "sale_items_member_all" on public.sale_items
  for all using (public.is_pharmacy_member(pharmacy_id)) with check (public.is_pharmacy_member(pharmacy_id));

drop policy if exists "expiry_alerts_member_all" on public.expiry_alerts;
create policy "expiry_alerts_member_all" on public.expiry_alerts
  for all using (public.is_pharmacy_member(pharmacy_id)) with check (public.is_pharmacy_member(pharmacy_id));

drop policy if exists "stock_alerts_member_all" on public.stock_alerts;
create policy "stock_alerts_member_all" on public.stock_alerts
  for all using (public.is_pharmacy_member(pharmacy_id)) with check (public.is_pharmacy_member(pharmacy_id));

-- ============================================================================
-- 3. GRANTS (Ensure anon, authenticated, and service_role can access tables)
-- ============================================================================

grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;
