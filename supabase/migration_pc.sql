-- ============================================================
-- GAMEDIGITAL_LC · Migración: juegos de PC (cuenta offline, key, cuenta online)
-- Ejecutar en Supabase: SQL Editor > New query > Run
-- (Si ya corriste migration_pc.sql, no pasa nada: se puede repetir.)
-- ============================================================

alter table public.products drop constraint if exists products_platform_check;
alter table public.products
  add constraint products_platform_check
  check (platform in ('PS4', 'PS5', 'Nintendo', 'Switch2', 'PC'));

alter table public.products
  add column if not exists price_offline numeric(12, 2),
  add column if not exists price_key numeric(12, 2),
  add column if not exists price_online numeric(12, 2);

-- Los pedidos del QR ahora entienden las 3 opciones de PC (el precio se sigue calculando aquí)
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
    v_type := coalesce(it->>'accountType', 'principal');
    select * into prod from public.products where id = (it->>'productId')::uuid and available;
    if not found then
      raise exception 'Uno de los juegos ya no está disponible. Actualiza tu carrito.';
    end if;
    if prod.platform = 'PC' then
      -- Juegos de PC: cuenta offline, key o cuenta online (cada una con su precio)
      v_price := case v_type
        when 'offline' then prod.price_offline
        when 'key' then prod.price_key
        when 'online' then prod.price_online
      end;
      if v_price is null then
        raise exception 'Esa opción ya no está disponible para %. Actualiza tu carrito.', prod.name;
      end if;
    else
      v_type := case when v_type = 'secundaria' then 'secundaria' else 'principal' end;
      if v_type = 'secundaria' and prod.price_secondary is null then
        v_type := 'principal';
      end if;
      v_price := case when v_type = 'secundaria' then prod.price_secondary else prod.price end;
    end if;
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
