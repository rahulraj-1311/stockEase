-- ============================================================================
-- StockEase database schema
-- Run once in a NEW Supabase project: SQL Editor > New query > paste > Run.
-- Safe to read: every table is protected by Row-Level Security (RLS).
-- ============================================================================

-- ---------- Tables -----------------------------------------------------------

create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text not null default '',
  created_at  timestamptz not null default now()
);

create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 80),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint categories_user_id_key unique (user_id, id)
);

create table public.suppliers (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name            text not null check (char_length(btrim(name)) between 1 and 120),
  contact_person  text not null default '',
  email           text not null default '' check (email = '' or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone           text not null default '',
  address         text not null default '',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint suppliers_user_id_key unique (user_id, id)
);

create table public.products (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name               text not null check (char_length(btrim(name)) between 1 and 120),
  sku                text not null check (sku ~ '^[A-Z0-9-]{3,20}$'),
  description        text,
  category_id        uuid,
  supplier_id        uuid,
  purchase_cost     numeric(12,2) not null default 0 check (purchase_cost >= 0),
  selling_price      numeric(12,2) not null default 0 check (selling_price >= 0),
  quantity           integer not null default 0 check (quantity >= 0),
  reorder_threshold  integer not null default 0 check (reorder_threshold >= 0),
  image_data         text check (image_data is null or char_length(image_data) <= 600000),
  archived           boolean not null default false,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint products_user_id_key unique (user_id, id),
  -- SKU is unique per user, not globally
  constraint products_user_sku_key unique (user_id, sku),
  -- Composite foreign keys include user_id, so a product can only point
  -- at a category or supplier owned by the same user.
  constraint products_category_fk foreign key (user_id, category_id)
    references public.categories (user_id, id) on delete restrict,
  constraint products_supplier_fk foreign key (user_id, supplier_id)
    references public.suppliers (user_id, id) on delete restrict
);

create table public.stock_movements (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null default auth.uid() references auth.users(id) on delete cascade,
  product_id          uuid not null,
  type                text not null check (type in ('in', 'out', 'adjust')),
  quantity            integer not null check (quantity >= 0),
  previous_quantity   integer not null check (previous_quantity >= 0),
  updated_quantity    integer not null check (updated_quantity >= 0),
  reason              text not null check (char_length(btrim(reason)) between 1 and 200),
  created_by          uuid default auth.uid() references auth.users(id) on delete set null,
  created_at          timestamptz not null default now(),
  constraint stock_movements_product_fk foreign key (user_id, product_id)
    references public.products (user_id, id) on delete cascade
);

-- ---------- Indexes ----------------------------------------------------------

create unique index categories_user_name_key on public.categories (user_id, lower(name));
create unique index suppliers_user_name_key  on public.suppliers  (user_id, lower(name));
create index products_user_name_idx          on public.products   (user_id, name);
create index products_user_category_idx      on public.products   (user_id, category_id);
create index products_user_supplier_idx      on public.products   (user_id, supplier_id);
create index movements_user_created_idx      on public.stock_movements (user_id, created_at desc);
create index movements_product_created_idx   on public.stock_movements (product_id, created_at desc);

-- ---------- Triggers ---------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger categories_touch before update on public.categories
  for each row execute function public.touch_updated_at();
create trigger suppliers_touch before update on public.suppliers
  for each row execute function public.touch_updated_at();
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

-- Stock can only change through record_stock_movement() (which writes a
-- movement row in the same transaction). Owners cannot be reassigned.
create or replace function public.guard_product_update()
returns trigger language plpgsql as $$
begin
  if new.user_id is distinct from old.user_id then
    raise exception 'Products cannot be moved to another account' using errcode = '42501';
  end if;
  if new.quantity is distinct from old.quantity
     and coalesce(current_setting('stockease.allow_qty', true), '') <> 'on' then
    raise exception 'Stock quantity can only change through a stock movement' using errcode = '42501';
  end if;
  return new;
end $$;

create trigger products_guard before update on public.products
  for each row execute function public.guard_product_update();

-- Create a profile row automatically when someone registers.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Row-Level Security ----------------------------------------------

alter table public.profiles        enable row level security;
alter table public.categories      enable row level security;
alter table public.suppliers       enable row level security;
alter table public.products        enable row level security;
alter table public.stock_movements enable row level security;

create policy profiles_select_own on public.profiles for select to authenticated
  using (id = auth.uid());
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy categories_select on public.categories for select to authenticated
  using (user_id = auth.uid());
create policy categories_insert on public.categories for insert to authenticated
  with check (user_id = auth.uid());
create policy categories_update on public.categories for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy categories_delete on public.categories for delete to authenticated
  using (user_id = auth.uid());

create policy suppliers_select on public.suppliers for select to authenticated
  using (user_id = auth.uid());
create policy suppliers_insert on public.suppliers for insert to authenticated
  with check (user_id = auth.uid());
create policy suppliers_update on public.suppliers for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy suppliers_delete on public.suppliers for delete to authenticated
  using (user_id = auth.uid());

create policy products_select on public.products for select to authenticated
  using (user_id = auth.uid());
create policy products_insert on public.products for insert to authenticated
  with check (user_id = auth.uid());
create policy products_update on public.products for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy products_delete on public.products for delete to authenticated
  using (user_id = auth.uid());

-- Movements are read-only for clients. They are written only by the
-- SECURITY DEFINER functions below, which enforce ownership themselves.
create policy movements_select on public.stock_movements for select to authenticated
  using (user_id = auth.uid());

-- ---------- Transactional functions ----------------------------------------

-- Record a stock in / out / adjustment and update the product atomically.
create or replace function public.record_stock_movement(
  p_product_id uuid,
  p_type       text,
  p_qty        integer,
  p_reason     text
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid  uuid := auth.uid();
  v_prod public.products%rowtype;
  v_next integer;
  v_recorded integer;
begin
  if v_uid is null then
    raise exception 'Please sign in first' using errcode = '42501';
  end if;
  if p_type not in ('in', 'out', 'adjust') then
    raise exception 'Invalid movement type' using errcode = '22023';
  end if;
  if p_qty is null or p_qty < 0 then
    raise exception 'Quantity must be zero or more' using errcode = '22023';
  end if;
  if p_type <> 'adjust' and p_qty < 1 then
    raise exception 'Quantity must be at least 1' using errcode = '22023';
  end if;
  if p_reason is null or btrim(p_reason) = '' then
    raise exception 'Reason is required' using errcode = '22023';
  end if;

  -- Lock the row so two movements cannot race each other.
  select * into v_prod from public.products
   where id = p_product_id and user_id = v_uid
   for update;
  if not found then
    raise exception 'Product not found' using errcode = 'P0002';
  end if;

  v_next := case p_type
              when 'in'  then v_prod.quantity + p_qty
              when 'out' then v_prod.quantity - p_qty
              else p_qty
            end;
  if v_next < 0 then
    raise exception 'Only % in stock. Stock cannot go negative.', v_prod.quantity
      using errcode = '23514';
  end if;

  v_recorded := case when p_type = 'adjust' then abs(v_next - v_prod.quantity) else p_qty end;

  perform set_config('stockease.allow_qty', 'on', true);  -- transaction-local
  update public.products set quantity = v_next where id = v_prod.id;

  insert into public.stock_movements
    (user_id, product_id, type, quantity, previous_quantity, updated_quantity, reason, created_by)
  values
    (v_uid, v_prod.id, p_type, v_recorded, v_prod.quantity, v_next, btrim(p_reason), v_uid);

  return jsonb_build_object('product_id', v_prod.id,
                            'previous_quantity', v_prod.quantity,
                            'updated_quantity', v_next);
end $$;

-- Create a product and its opening stock in one transaction.
create or replace function public.create_product(
  p_name              text,
  p_sku               text,
  p_category_id       uuid,
  p_supplier_id       uuid,
  p_purchase_cost     numeric,
  p_selling_price     numeric,
  p_quantity          integer,
  p_reorder_threshold integer,
  p_description       text default null,
  p_image_data        text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_id  uuid;
begin
  if v_uid is null then
    raise exception 'Please sign in first' using errcode = '42501';
  end if;
  if p_quantity is null or p_quantity < 0 then
    raise exception 'Quantity must be zero or more' using errcode = '22023';
  end if;

  insert into public.products
    (user_id, name, sku, description, category_id, supplier_id,
     purchase_cost, selling_price, quantity, reorder_threshold, image_data)
  values
    (v_uid, btrim(p_name), upper(btrim(p_sku)), nullif(p_description, ''), p_category_id, p_supplier_id,
     p_purchase_cost, p_selling_price, 0, p_reorder_threshold, nullif(p_image_data, ''))
  returning id into v_id;

  if p_quantity > 0 then
    perform public.record_stock_movement(v_id, 'in', p_quantity, 'Opening stock');
  end if;
  return v_id;
end $$;

-- Only signed-in users may run the functions above.
revoke all on function public.record_stock_movement(uuid, text, integer, text) from public, anon;
revoke all on function public.create_product(text, text, uuid, uuid, numeric, numeric, integer, integer, text, text) from public, anon;
grant execute on function public.record_stock_movement(uuid, text, integer, text) to authenticated;
grant execute on function public.create_product(text, text, uuid, uuid, numeric, numeric, integer, integer, text, text) to authenticated;

-- ---------- Table privileges (defence in depth on top of RLS) ----------------

revoke all on all tables in schema public from anon;
grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;
grant select, insert, update, delete on public.categories, public.suppliers, public.products to authenticated;
grant select on public.stock_movements to authenticated;
