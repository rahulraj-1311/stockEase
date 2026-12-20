-- Security and integrity tests. Each check prints PASS or FAIL.
-- Runs as the superuser for setup, then switches to the "authenticated" role
-- (the same role Supabase uses for signed-in users) so RLS really applies.
\set ON_ERROR_STOP 1

create or replace function public.t_expect_error(p_name text, p_sql text) returns void
language plpgsql as $$
begin
  execute p_sql;
  raise notice 'FAIL: % (no error was raised)', p_name;
exception when others then
  raise notice 'PASS: % [%]', p_name, sqlerrm;
end $$;

create or replace function public.t_expect_ok(p_name text, p_sql text) returns void
language plpgsql as $$
begin
  execute p_sql;
  raise notice 'PASS: %', p_name;
exception when others then
  raise notice 'FAIL: % -> %', p_name, sqlerrm;
end $$;

create or replace function public.t_check(p_name text, p_sql text) returns void
language plpgsql as $$
declare v boolean;
begin
  execute p_sql into v;
  if coalesce(v, false) then raise notice 'PASS: %', p_name;
  else raise notice 'FAIL: %', p_name; end if;
exception when others then
  raise notice 'FAIL: % -> %', p_name, sqlerrm;
end $$;

-- ---- Setup: two users (profiles are created by the trigger) ----------------
insert into auth.users (id, email, raw_user_meta_data) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'alice@test.local', '{"full_name":"Alice"}'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'bob@test.local',   '{"full_name":"Bob"}');

select t_check('registration creates a profile for each user',
  $$select count(*) = 2 from public.profiles where full_name in ('Alice','Bob')$$);
select t_check('RLS is enabled on every table',
  $$select count(*) = 5 from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relname in
     ('profiles','categories','suppliers','products','stock_movements') and c.relrowsecurity$$);
select t_check('required indexes exist',
  $$select count(*) >= 7 from pg_indexes where schemaname = 'public' and indexname like '%_idx' or indexname like '%_key'$$);

-- ---- Alice --------------------------------------------------------------
set role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-0000-0000-000000000001', false);

insert into public.categories (id, name) values ('c1000000-0000-0000-0000-00000000000a', 'Electronics');
insert into public.suppliers (id, name, email) values ('51000000-0000-0000-0000-00000000000a', 'Nova Traders', 'sales@nova.test');

select t_expect_ok('create_product with opening stock',
  $$select public.create_product('Lamp','lmp-1','c1000000-0000-0000-0000-00000000000a','51000000-0000-0000-0000-00000000000a',100,150,5,2,'Desk lamp',null)$$);
select t_check('opening stock creates an "in" movement',
  $$select count(*) = 1 from public.stock_movements where reason = 'Opening stock' and quantity = 5 and updated_quantity = 5$$);
select t_check('product quantity is 5 after opening stock',
  $$select quantity = 5 from public.products where sku = 'LMP-1'$$);

select t_expect_ok('stock in +3 via function',
  $$select public.record_stock_movement((select id from public.products where sku='LMP-1'), 'in', 3, 'Restock')$$);
select t_check('stock in updates quantity 5 -> 8',
  $$select quantity = 8 from public.products where sku = 'LMP-1'$$);
select t_expect_error('stock out beyond stock is blocked',
  $$select public.record_stock_movement((select id from public.products where sku='LMP-1'), 'out', 99, 'Sale')$$);
select t_expect_ok('stock out to exactly zero',
  $$select public.record_stock_movement((select id from public.products where sku='LMP-1'), 'out', 8, 'Sale')$$);
select t_expect_error('negative stock is blocked',
  $$select public.record_stock_movement((select id from public.products where sku='LMP-1'), 'out', 1, 'Sale')$$);
select t_expect_ok('adjustment sets counted quantity to 12',
  $$select public.record_stock_movement((select id from public.products where sku='LMP-1'), 'adjust', 12, 'Cycle count')$$);
select t_check('adjustment logs previous 0 and updated 12',
  $$select previous_quantity = 0 and updated_quantity = 12 from public.stock_movements where type = 'adjust' order by created_at desc limit 1$$);
select t_expect_error('direct quantity edit is blocked (must use movements)',
  $$update public.products set quantity = 999 where sku = 'LMP-1'$$);
select t_expect_error('direct insert into stock_movements is blocked',
  $$insert into public.stock_movements (product_id, type, quantity, previous_quantity, updated_quantity, reason)
    values ((select id from public.products where sku='LMP-1'), 'in', 500, 0, 500, 'forged')$$);
select t_expect_error('duplicate SKU for the same user is rejected',
  $$insert into public.products (name, sku, quantity) values ('Dup', 'LMP-1', 0)$$);
select t_expect_error('negative selling price is rejected',
  $$insert into public.products (name, sku, selling_price) values ('Bad', 'NEG-1', -5)$$);
select t_expect_error('negative quantity is rejected at insert',
  $$insert into public.products (name, sku, quantity) values ('Bad', 'NEG-2', -1)$$);
select t_expect_error('lower-case duplicate category name is rejected',
  $$insert into public.categories (name) values ('electronics')$$);
select t_expect_error('category in use cannot be deleted',
  $$delete from public.categories where id = 'c1000000-0000-0000-0000-00000000000a'$$);
select t_check('Alice sees only her own products',
  $$select count(*) = 1 from public.products$$);

-- ---- Bob ---------------------------------------------------------------
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-0000-0000-000000000002', false);
insert into public.categories (id, name) values ('c2000000-0000-0000-0000-00000000000b', 'Bob Private Category');
insert into public.suppliers (id, name) values ('52000000-0000-0000-0000-00000000000b', 'Bob Supplier');
insert into public.products (id, name, sku, quantity, category_id, supplier_id)
  values ('d2000000-0000-0000-0000-00000000000b', 'Bob Chair', 'CHR-1', 4,
          'c2000000-0000-0000-0000-00000000000b', '52000000-0000-0000-0000-00000000000b');
select t_expect_ok('same SKU is allowed for a different user',
  $$insert into public.products (name, sku) values ('Alice-style SKU', 'LMP-1')$$);

-- ---- Cross-user isolation (Alice trying to touch Bob's data) -------------
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-0000-0000-000000000001', false);
select t_check('Alice cannot see Bob products',
  $$select count(*) = 0 from public.products where sku = 'CHR-1'$$);
select t_check('Alice cannot see Bob categories',
  $$select count(*) = 0 from public.categories where name = 'Bob Private Category'$$);
select t_check('Alice cannot see Bob stock movements',
  $$select count(*) = 0 from public.stock_movements where product_id = 'd2000000-0000-0000-0000-00000000000b'$$);
select t_expect_error('Alice cannot move stock on Bob product',
  $$select public.record_stock_movement('d2000000-0000-0000-0000-00000000000b', 'in', 1, 'Hijack')$$);
select t_expect_error('Alice cannot attach her product to Bob category',
  $$insert into public.products (name, sku, category_id) values ('Stolen', 'STL-1', 'c2000000-0000-0000-0000-00000000000b')$$);
select t_expect_error('Alice cannot attach her product to Bob supplier',
  $$insert into public.products (name, sku, supplier_id) values ('Stolen2', 'STL-2', '52000000-0000-0000-0000-00000000000b')$$);
select t_expect_error('Alice cannot insert a product for another user',
  $$insert into public.products (user_id, name, sku) values ('bbbbbbbb-0000-0000-0000-000000000002', 'Forged', 'FRG-1')$$);
update public.products set name = 'Hacked' where id = 'd2000000-0000-0000-0000-00000000000b';
delete from public.categories where id = 'c2000000-0000-0000-0000-00000000000b';

-- ---- Anonymous visitors ----------------------------------------------------
set role anon;
select t_expect_error('anonymous user cannot call record_stock_movement',
  $$select public.record_stock_movement('d2000000-0000-0000-0000-00000000000b', 'in', 1, 'x')$$);
select t_expect_error('anonymous user cannot read products',
  $$select count(*) from public.products$$);
reset role;

-- ---- Bob verifies his data is intact ---------------------------------------
set role authenticated;
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-0000-0000-000000000002', false);
select t_check('Bob product name unchanged after Alice attempt',
  $$select name = 'Bob Chair' and quantity = 4 from public.products where id = 'd2000000-0000-0000-0000-00000000000b'$$);
select t_check('Bob category still exists after Alice delete attempt',
  $$select count(*) = 1 from public.categories where id = 'c2000000-0000-0000-0000-00000000000b'$$);
select t_check('Bob sees only his own products',
  $$select count(*) = 2 from public.products$$);
reset role;

-- ---- Summary -----------------------------------------------------------
drop function public.t_expect_error(text, text);
drop function public.t_expect_ok(text, text);
drop function public.t_check(text, text);
