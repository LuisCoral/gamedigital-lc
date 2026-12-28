-- ============================================================
-- GAMEDIGITAL_LC · Correos de pedido (cliente + aviso de venta para ti)
-- Ejecutar DESPUÉS de migration_pedidos_qr.sql
-- ============================================================

-- ===== Envío por Resend (si falta la clave, simplemente no envía y el pedido sigue funcionando)
create or replace function public.send_mail(p_to text, p_subject text, p_html text, p_reply_to text default null)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_key text := (select value from public.private_settings where key = 'resend_api_key');
  v_from text := coalesce((select value from public.private_settings where key = 'from_email'), 'GAMEDIGITAL_LC <onboarding@resend.dev>');
  v_body jsonb;
begin
  if v_key is null or v_key = '' or v_key like 'PEGA%' then
    raise warning 'send_mail: falta resend_api_key';
    return;
  end if;
  v_body := jsonb_build_object('from', v_from, 'to', jsonb_build_array(p_to), 'subject', p_subject, 'html', p_html);
  if p_reply_to is not null and p_reply_to <> '' then
    v_body := v_body || jsonb_build_object('reply_to', p_reply_to);
  end if;
  perform net.http_post(
    url := 'https://api.resend.com/emails',
    body := v_body,
    headers := jsonb_build_object('Authorization', 'Bearer ' || v_key, 'Content-Type', 'application/json')
  );
end;
$fn$;
revoke all on function public.send_mail(text, text, text, text) from public, anon, authenticated;

-- ===== Correos del pedido
create or replace function public.notify_order_reported() returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  s_site text := coalesce((select value from public.private_settings where key = 'site_url'), 'https://gamedigital.store');
  s_seller text := (select value from public.private_settings where key = 'seller_email');
  s_wa text := coalesce((select value from public.private_settings where key = 'whatsapp'), '573180625499');
  v_first text := split_part(btrim(new.customer_name), ' ', 1);
  v_rows text := '';
  v_total text := public.money_cop(new.total);
  v_wa_client text := 'https://wa.me/57' || new.customer_phone || '?text=' ||
    public.url_enc('Hola ' || v_first || ', te escribimos de GAMEDIGITAL_LC por tu pedido ' || new.ref || '.');
  v_wa_store text := 'https://wa.me/' || s_wa || '?text=' ||
    public.url_enc('Hola, hice el pedido ' || new.ref || ' en la página.');
  v_head text;
  v_btn text;
  r record;
begin
  for r in select * from public.order_items where order_id = new.id order by product_name loop
    v_rows := v_rows || '<tr><td style="padding:10px 0;border-bottom:1px solid #2a2a2a;color:#ffffff;font-size:14px">'
      || public.html_esc(r.product_name) || '<br><span style="color:#a1a1aa;font-size:12px">'
      || public.html_esc(coalesce(r.platform, '')) || ' · ' || public.html_esc(case r.account_type when 'key' then 'Key' when 'offline' then 'Cuenta offline' when 'online' then 'Cuenta online' else 'Cuenta ' || r.account_type end) || ' · x' || r.quantity
      || '</span></td><td align="right" style="padding:10px 0;border-bottom:1px solid #2a2a2a;color:#ffffff;font-size:14px;white-space:nowrap">'
      || public.money_cop(r.unit_price * r.quantity) || '</td></tr>';
  end loop;

  v_head := '<div style="background:#050505;padding:24px 12px;font-family:Arial,Helvetica,sans-serif">'
    || '<div style="max-width:520px;margin:0 auto;background:#151515;border:1px solid #2a2a2a;border-radius:16px;overflow:hidden">'
    || '<div style="background:#000000;padding:20px;text-align:center"><img src="' || s_site || '/logo.png" width="56" height="56" alt="" style="border-radius:50%;vertical-align:middle">'
    || '<span style="color:#ffffff;font-size:20px;font-weight:bold;margin-left:10px;vertical-align:middle">GAMEDIGITAL<span style="color:#00F5FF">_LC</span></span></div>'
    || '<div style="padding:24px">';

  -- ---------- Correo para el cliente
  v_btn := '<p style="text-align:center;margin:24px 0 8px"><a href="' || v_wa_store
    || '" style="background:#39FF88;color:#050505;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px;display:inline-block">Escribir por WhatsApp</a></p>';
  perform public.send_mail(
    new.customer_email,
    'Recibimos tu pedido ' || new.ref || ' · GAMEDIGITAL_LC',
    v_head
      || '<h1 style="color:#ffffff;font-size:22px;margin:0 0 8px">¡Gracias por tu compra, ' || public.html_esc(v_first) || '!</h1>'
      || '<p style="color:#d4d4d8;font-size:14px;line-height:1.6;margin:0 0 16px">Recibimos tu pedido <b style="color:#39FF88">' || new.ref
      || '</b>. Estamos validando tu pago y en unos minutos te escribimos por WhatsApp al <b style="color:#ffffff">' || public.html_esc(new.customer_phone)
      || '</b> para entregarte tu juego.</p>'
      || '<table width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0">' || v_rows
      || '<tr><td style="padding:12px 0;color:#a1a1aa;font-size:14px">Total pagado</td><td align="right" style="padding:12px 0;color:#39FF88;font-size:18px;font-weight:bold">' || v_total || '</td></tr></table>'
      || '<p style="color:#a1a1aa;font-size:12px;line-height:1.6;margin:12px 0 0">Si tus datos están mal (nombre, correo o celular), responde este correo o escríbenos para corregirlos.</p>'
      || v_btn
      || '</div></div><p style="text-align:center;color:#71717a;font-size:11px;margin:16px 0 0">GAMEDIGITAL_LC · Tienda de videojuegos</p></div>',
    s_seller
  );

  -- ---------- Aviso de venta para el vendedor
  if s_seller is not null and s_seller <> '' and s_seller not like 'TU_%' then
    perform public.send_mail(
      s_seller,
      '💰 Nueva venta ' || new.ref || ' · ' || v_total || ' · ' || new.customer_name,
      v_head
        || '<h1 style="color:#39FF88;font-size:22px;margin:0 0 4px">¡Vendiste! 🎮</h1>'
        || '<p style="color:#d4d4d8;font-size:14px;margin:0 0 16px">Pedido <b>' || new.ref || '</b> por <b style="color:#ffffff">' || v_total || '</b></p>'
        || '<div style="background:#0d0d0d;border:1px solid #2a2a2a;border-radius:12px;padding:14px;margin-bottom:16px;color:#ffffff;font-size:14px;line-height:1.8">'
        || '<b>Cliente:</b> ' || public.html_esc(new.customer_name) || '<br>'
        || '<b>Celular:</b> ' || public.html_esc(new.customer_phone) || '<br>'
        || '<b>Correo:</b> ' || public.html_esc(new.customer_email) || '</div>'
        || '<table width="100%" cellpadding="0" cellspacing="0">' || v_rows || '</table>'
        || '<p style="color:#d4d4d8;font-size:14px;line-height:1.7;margin:20px 0 0"><b style="color:#ffffff">Qué hacer ahora:</b><br>'
        || '1. Revisa en tu app del banco que entró el pago de ' || v_total || '.<br>'
        || '2. Escríbele al cliente y entrégale su juego.<br>'
        || '3. Marca el pedido como entregado en tu panel.</p>'
        || '<p style="text-align:center;margin:24px 0 8px"><a href="' || v_wa_client
        || '" style="background:#39FF88;color:#050505;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px;display:inline-block">Escribir al cliente por WhatsApp</a></p>'
        || '<p style="text-align:center;margin:8px 0 0"><a href="' || s_site || '/admin/pedidos" style="color:#00F5FF;font-size:13px">Abrir mis pedidos</a></p>'
        || '</div></div></div>',
      new.customer_email
    );
  end if;

  return new;
exception when others then
  -- Un fallo de correo nunca debe impedir que el pedido quede registrado.
  raise warning 'notify_order_reported: %', sqlerrm;
  return new;
end;
$fn$;

drop trigger if exists orders_notify_reported on public.orders;
create trigger orders_notify_reported
  after update of status on public.orders
  for each row
  when (old.status = 'esperando_pago' and new.status = 'pago_reportado')
  execute function public.notify_order_reported();
