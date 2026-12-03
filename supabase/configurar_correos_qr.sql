-- ============================================================
-- GAMEDIGITAL_LC · Configuración de los correos (edita los 5 valores y ejecuta)
-- La clave de Resend la pegas TÚ aquí; nadie más la ve ni se sube a GitHub.
-- ============================================================

insert into public.private_settings (key, value) values
  ('resend_api_key', 'PEGA_AQUI_TU_CLAVE_DE_RESEND'),
  ('from_email',     'GAMEDIGITAL_LC <pedidos@gamedigital.store>'),
  ('seller_email',   'TU_CORREO@gmail.com'),
  ('site_url',       'https://gamedigital.store'),
  ('whatsapp',       '573180625499')
on conflict (key) do update set value = excluded.value;
