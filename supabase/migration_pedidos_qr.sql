-- ============================================================
-- GAMEDIGITAL_LC · Pagos con QR (Bre-B) + correos de pedido
-- Ejecutar UNA vez en Supabase: SQL Editor > New query > Run
-- (Si el editor corta el texto, ejecútalo por partes: cada bloque
--  separado por una línea de "=====" es independiente.)
-- ============================================================

create extension if not exists pgcrypto;
create extension if not exists pg_net with schema extensions;

-- ===== 1. Ajustes privados (clave de Resend y correos). Nadie puede leerlos desde la web.
create table if not exists public.private_settings (
  key text primary key,
  value text not null
);
alter table public.private_settings enable row level security;
revoke all on public.private_settings from anon, authenticated;

-- ===== 2. Pedidos
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  access_token text not null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  status text not null default 'esperando_pago'
    check (status in ('esperando_pago', 'pago_reportado', 'pagado', 'entregado', 'cancelado')),
  total numeric(12, 2) not null check (total >= 0),
  created_at timestamptz not null default now(),
  reported_at timestamptz
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid,
  product_name text not null,
  platform text,
  account_type text not null default 'principal',
  quantity int not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0)
);

create index if not exists orders_created_idx on public.orders (created_at desc);
create index if not exists orders_email_idx on public.orders (lower(customer_email), created_at desc);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Solo el administrador (usuario autenticado) ve y cambia pedidos. Los clientes
-- crean y reportan su pedido únicamente a través de las funciones de abajo.
drop policy if exists "Admin lee pedidos" on public.orders;
create policy "Admin lee pedidos" on public.orders for select to authenticated using (true);
drop policy if exists "Admin actualiza pedidos" on public.orders;
create policy "Admin actualiza pedidos" on public.orders for update to authenticated using (true) with check (true);
drop policy if exists "Admin lee items" on public.order_items;
create policy "Admin lee items" on public.order_items for select to authenticated using (true);

-- ===== 3. Utilidades para armar los correos
create or replace function public.html_esc(t text) returns text
language sql immutable as $fn$
  select replace(replace(replace(replace(replace(coalesce(t, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;'), '''', '&#39;');
$fn$;

create or replace function public.url_enc(t text) returns text
language sql immutable as $fn$
  select coalesce(string_agg(
    case when b between 48 and 57 or b between 65 and 90 or b between 97 and 122 or b in (45, 46, 95, 126)
         then chr(b) else '%' || upper(lpad(to_hex(b), 2, '0')) end, '' order by i), '')
  from (
    select i, get_byte(convert_to(t, 'UTF8'), i) as b
    from generate_series(0, length(convert_to(t, 'UTF8')) - 1) as i
  ) s;
$fn$;

create or replace function public.money_cop(n numeric) returns text
language sql immutable as $fn$
  select '$' || replace(to_char(round(n), 'FM999,999,999,999'), ',', '.');
$fn$;

-- ===== 4. Crear pedido (el precio SIEMPRE se calcula aquí, nunca en el navegador)
create or replace function public.create_qr_order(
  p_name text, p_email text, p_phone text, p_items jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_total numeric := 0;
  v_ref text;
  v_token text := encode(gen_random_bytes(16), 'hex');
  v_id uuid;
  it jsonb;
  prod public.products%rowtype;
  v_qty int;
  v_type text;
  v_price numeric;
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  i int;
begin
  if length(v_name) < 3 or length(v_name) > 80 then
    raise exception 'Escribe tu nombre completo.';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 120 then
    raise exception 'El correo no parece válido. Revísalo.';
  end if;
  if length(v_phone) = 12 and left(v_phone, 2) = '57' then
    v_phone := substr(v_phone, 3);
  end if;
  if v_phone !~ '^3\d{9}$' then
    raise exception 'Escribe tu celular de 10 dígitos (ejemplo: 3001234567).';
  end if;
  if coalesce(jsonb_typeof(p_items), '') <> 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 20 then
    raise exception 'Tu carrito está vacío.';
  end if;

  -- Freno básico contra abuso
  if (select count(*) from public.orders where lower(customer_email) = v_email and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Ya hiciste varios pedidos seguidos. Espera un rato o escríbenos por WhatsApp.';
  end if;
  if (select count(*) from public.orders where created_at > now() - interval '1 hour') >= 300 then
    raise exception 'Estamos recibiendo muchos pedidos. Intenta de nuevo en unos minutos.';
  end if;

  loop
    v_ref := 'GD-';
    for i in 1..5 loop
      v_ref := v_ref || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.orders where ref = v_ref);
  end loop;

  insert into public.orders (ref, access_token, customer_name, customer_email, customer_phone, total)
  values (v_ref, v_token, v_name, v_email, v_phone, 0)
  returning id into v_id;

  for it in select * from jsonb_array_elements(p_items) loop
    v_qty := coalesce((it->>'quantity')::int, 0);
    if v_qty < 1 or v_qty > 10 then
      raise exception 'Cantidad no válida.';
    end if;
    v_type := case when it->>'accountType' = 'secundaria' then 'secundaria' else 'principal' end;
    select * into prod from public.products where id = (it->>'productId')::uuid and available;
    if not found then
      raise exception 'Uno de los juegos ya no está disponible. Actualiza tu carrito.';
    end if;
    if v_type = 'secundaria' and prod.price_secondary is null then
      v_type := 'principal';
    end if;
    v_price := case when v_type = 'secundaria' then prod.price_secondary else prod.price end;
    insert into public.order_items (order_id, product_id, product_name, platform, account_type, quantity, unit_price)
    values (v_id, prod.id, prod.name, prod.platform, v_type, v_qty, v_price);
    v_total := v_total + v_price * v_qty;
  end loop;

  update public.orders set total = v_total where id = v_id;

  return jsonb_build_object('ref', v_ref, 'token', v_token, 'total', v_total);
end;
$fn$;

revoke all on function public.create_qr_order(text, text, text, jsonb) from public;
grant execute on function public.create_qr_order(text, text, text, jsonb) to anon, authenticated;

-- ===== 5. El cliente avisa que ya pagó (esto dispara los dos correos)
create or replace function public.report_qr_payment(p_ref text, p_token text) returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_status text;
begin
  select status into v_status from public.orders where ref = p_ref and access_token = p_token;
  if not found then
    raise exception 'No encontramos ese pedido.';
  end if;
  if v_status = 'esperando_pago' then
    update public.orders set status = 'pago_reportado', reported_at = now() where ref = p_ref and access_token = p_token;
  end if;
  return jsonb_build_object('ok', true);
end;
$fn$;

revoke all on function public.report_qr_payment(text, text) from public;
grant execute on function public.report_qr_payment(text, text) to anon, authenticated;
