-- ============================================================
-- GAMEDIGITAL_LC · Juegos de PC de ejemplo (precios base del proveedor)
-- REQUISITO: haber corrido antes supabase/migration_pc.sql
-- Cómo usarlo: Supabase > SQL Editor > New query. Pega UN bloque a la vez y dale Run.
-- Precio = precio del proveedor + 80% de ganancia, con ganancia máxima de $35.000 por juego y luego a pesos a 4000 por dólar. Cambia "4000" o "1.8" si quieres; los precios se
-- redondean a miles. Las imágenes se enlazan desde la página del proveedor; si
-- alguna deja de verse, súbela de nuevo desde el panel admin.
-- ============================================================

-- ===== BLOQUE 1 =====
with tasa as (select 4000::numeric as cop_por_usd, 1.8::numeric as margen, 35000::numeric as tope),
v(name, slug, category, description, image_url, usd, usd_antes, es_offline, orden) as (
values
  ('007 First Light', '007-first-light-pc', 'Acción', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2025/12/007-First-Light-2-430x645.webp', 4.9, 6.9, true, 1),
  ('A Plague Tale Bundle', 'a-plague-tale-bundle-pc', 'Aventura', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2025/09/A-Plague-Tale-Bundle-430x645.webp', 4.9, null, true, 2),
  ('A Quiet Place: The Road Ahead', 'a-quiet-place-the-road-ahead-pc', 'Terror', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2025/10/ae055f8cfcac3f47a1d0d3c1d2b4fe42-430x645.webp', 1.9, 2.9, true, 3),
  ('Age of Mythology: Retold Premium Edition', 'age-of-mythology-retold-premium-edition-pc', 'Estrategia', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2025/12/Age-of-Mythology-Retold-Premium-Edition-430x645.webp', 2.5, 3.9, true, 4),
  ('Alone in the Dark Digital Deluxe Edition', 'alone-in-the-dark-digital-deluxe-edition-pc', 'Terror', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2026/02/Alone-in-the-Dark-Digital-Deluxe-Edition-430x644.webp', 2.5, 3.9, true, 5),
  ('ARC Raiders', 'arc-raiders-pc', 'Disparos (Shooter)', 'Juego para PC. Cuenta online.', 'https://zeroxgames.gg/wp-content/uploads/2026/05/Arc-Raiders-430x645.webp', 9.9, 32.5, false, 6),
  ('ARK: Survival Ascended', 'ark-survival-ascended-pc', 'Aventura', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2025/08/ARK-Survival-Ascended-430x645.webp', 2.5, 4.5, true, 7),
  ('ARMORED CORE VI FIRES OF RUBICON', 'armored-core-vi-fires-of-rubicon-pc', 'Acción', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2025/08/0333c41ac034fc158c7dfb45266fb0f8-430x645.webp', 2.9, 4.8, true, 8),
  ('Assassin''s Creed Black Flag Resynced Deluxe Edition', 'assassins-creed-black-flag-resynced-deluxe-edition-pc', 'Mundo abierto', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2026/04/Assassins-Creed-Black-Flag-Resynced-Deluxe-Edition-430x644.webp', 7.9, 10.9, true, 9),
  ('Assassins Creed Mirage Master Assassin Edition', 'assassins-creed-mirage-master-assassin-edition-pc', 'Acción', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2025/12/AC-Mirage-430x645.webp', 5.3, 7.3, true, 10)
)
insert into public.products
  (name, slug, platform, categories, description, image_url, price, old_price, discount,
   price_offline, price_online, position, featured, available)
select v.name, v.slug, 'PC', array[v.category], v.description, v.image_url,
  greatest(round((v.usd::numeric * t.cop_por_usd + least(v.usd::numeric * t.cop_por_usd * (t.margen - 1), t.tope)) / 1000) * 1000, 2000),
  case when v.usd_antes::numeric is not null then greatest(round((v.usd_antes::numeric * t.cop_por_usd + least(v.usd::numeric * t.cop_por_usd * (t.margen - 1), t.tope)) / 1000) * 1000, 2000) end,
  case when v.usd_antes::numeric is not null and v.usd_antes::numeric > v.usd::numeric then round((1 - v.usd::numeric / v.usd_antes::numeric) * 100) end,
  case when v.es_offline then greatest(round((v.usd::numeric * t.cop_por_usd + least(v.usd::numeric * t.cop_por_usd * (t.margen - 1), t.tope)) / 1000) * 1000, 2000) end,
  case when not v.es_offline then greatest(round((v.usd::numeric * t.cop_por_usd + least(v.usd::numeric * t.cop_por_usd * (t.margen - 1), t.tope)) / 1000) * 1000, 2000) end,
  (select coalesce(max(position), 0) from public.products) + v.orden, false, true
from v, tasa t
on conflict (slug) do nothing;

-- ===== BLOQUE 2 =====
with tasa as (select 4000::numeric as cop_por_usd, 1.8::numeric as margen, 35000::numeric as tope),
v(name, slug, category, description, image_url, usd, usd_antes, es_offline, orden) as (
values
  ('Assassins Creed Shadows Premium Edition', 'assassins-creed-shadows-premium-edition-pc', 'Mundo abierto', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2025/11/AC-SHADOWS-430x645.webp', 7.9, 10.9, true, 11),
  ('Assassins Creed Valhalla – Complete Edition', 'assassins-creed-valhalla-complete-edition-pc', 'Mundo abierto', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2026/04/Assassins-Creed-Valhalla-Complete-Edition-430x645.webp', 5.9, 9.9, true, 12),
  ('Atomic Heart – Ultimate Edition', 'atomic-heart-ultimate-edition-pc', 'Disparos (Shooter)', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2025/08/Atomic-Heart-Ultiamte-Edition-430x644.webp', 4.9, 6.9, true, 13),
  ('Attack on Titan 2: Final Battle', 'attack-on-titan-2-final-battle-pc', 'Acción', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2025/08/3b3dc4a2b4d939198ac835a8a593bd60-430x645.webp', 4.9, null, true, 14),
  ('Avatar: Frontiers of Pandora – Complete Edition', 'avatar-frontiers-of-pandora-complete-edition-pc', 'Mundo abierto', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2025/12/Avatar-430x645.webp', 6.9, 8.9, true, 15),
  ('Avowed Premium Edition', 'avowed-premium-edition-pc', 'RPG', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2025/08/Avowed-Premium-Edition-430x645.webp', 2.2, 4.2, true, 16),
  ('Balatro', 'balatro-pc', 'Estrategia', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2025/08/Balatro-430x645.webp', 1.5, 2.5, true, 17),
  ('Baldurs Gate 3 Deluxe Edition', 'baldurs-gate-3-deluxe-edition-pc', 'RPG', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2025/08/Baldurs-Gate-3-Deluxe-Edition-430x645.webp', 3.9, 5.9, true, 18),
  ('Banishers: Ghosts of New Eden – Complete Edition', 'banishers-ghosts-of-new-eden-complete-edition-pc', 'RPG', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2025/09/f330097103ff622c360e43832544b2b5-430x645.webp', 1.9, 2.9, true, 19),
  ('Batman: Arkham Collection', 'batman-arkham-collection-pc', 'Acción', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2025/08/Batman-Arkham-Collection-430x645.webp', 2.9, null, true, 20)
)
insert into public.products
  (name, slug, platform, categories, description, image_url, price, old_price, discount,
   price_offline, price_online, position, featured, available)
select v.name, v.slug, 'PC', array[v.category], v.description, v.image_url,
  greatest(round((v.usd::numeric * t.cop_por_usd + least(v.usd::numeric * t.cop_por_usd * (t.margen - 1), t.tope)) / 1000) * 1000, 2000),
  case when v.usd_antes::numeric is not null then greatest(round((v.usd_antes::numeric * t.cop_por_usd + least(v.usd::numeric * t.cop_por_usd * (t.margen - 1), t.tope)) / 1000) * 1000, 2000) end,
  case when v.usd_antes::numeric is not null and v.usd_antes::numeric > v.usd::numeric then round((1 - v.usd::numeric / v.usd_antes::numeric) * 100) end,
  case when v.es_offline then greatest(round((v.usd::numeric * t.cop_por_usd + least(v.usd::numeric * t.cop_por_usd * (t.margen - 1), t.tope)) / 1000) * 1000, 2000) end,
  case when not v.es_offline then greatest(round((v.usd::numeric * t.cop_por_usd + least(v.usd::numeric * t.cop_por_usd * (t.margen - 1), t.tope)) / 1000) * 1000, 2000) end,
  (select coalesce(max(position), 0) from public.products) + v.orden, false, true
from v, tasa t
on conflict (slug) do nothing;

-- ===== BLOQUE 3 =====
with tasa as (select 4000::numeric as cop_por_usd, 1.8::numeric as margen, 35000::numeric as tope),
v(name, slug, category, description, image_url, usd, usd_antes, es_offline, orden) as (
values
  ('Battlefield 6', 'battlefield-6-pc', 'Disparos (Shooter)', 'Juego para PC. Cuenta online.', 'https://zeroxgames.gg/wp-content/uploads/2025/10/Battlefield-6-2-430x645.webp', 29.9, 69.99, false, 21),
  ('BIOMUTANT Bundle', 'biomutant-bundle-pc', 'RPG', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2025/09/806bdb88add3f32125a4cdfc7c0ab97d-430x645.webp', 1.9, 2.9, true, 22),
  ('Blasphemous 2 – Mea Culpa Edition', 'blasphemous-2-mea-culpa-edition-pc', 'Acción', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2025/08/Blasphemous-430x645.webp', 1.9, 2.9, true, 23),
  ('BLEACH Rebirth of Souls Edición Ultimate', 'bleach-rebirth-of-souls-edicion-ultimate-pc', 'Lucha', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2025/08/BLEACH-Rebirth-of-Souls-Edicion-Ultimate-430x645.webp', 5.9, 7.9, true, 24),
  ('Bodycam', 'bodycam-pc', 'Disparos (Shooter)', 'Juego para PC. Cuenta online.', 'https://zeroxgames.gg/wp-content/uploads/2026/01/Bodycam-430x645.webp', 14.9, 21.4, false, 25),
  ('Borderlands 4', 'borderlands-4-pc', 'Disparos (Shooter)', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2025/08/d1e1fa0779ea7cf1f4fbe2403b99d226-430x645.webp', 5.9, 8.9, true, 26),
  ('Borderlands 4 Super Deluxe Edition', 'borderlands-4-super-deluxe-edition-pc', 'Disparos (Shooter)', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2025/08/Borderlans-4-Super-Deluxe-430x645.webp', 9.9, 14.9, true, 27),
  ('Borderlands Collection: Pandoras Box', 'borderlands-collection-pandoras-box-pc', 'Disparos (Shooter)', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2026/03/Borderlands-Collection-Pandoras-Box-430x644.webp', 4.4, 8.2, true, 28),
  ('Anno 117: Pax Romana Gold Edition', 'anno-117-pax-romana-gold-edition-pc', 'Estrategia', 'Juego para PC. Cuenta offline.', 'https://zeroxgames.gg/wp-content/uploads/2026/03/Anno-117-Pax-Romana-430x645.png', 6.9, 9.9, true, 29)
)
insert into public.products
  (name, slug, platform, categories, description, image_url, price, old_price, discount,
   price_offline, price_online, position, featured, available)
select v.name, v.slug, 'PC', array[v.category], v.description, v.image_url,
  greatest(round((v.usd::numeric * t.cop_por_usd + least(v.usd::numeric * t.cop_por_usd * (t.margen - 1), t.tope)) / 1000) * 1000, 2000),
  case when v.usd_antes::numeric is not null then greatest(round((v.usd_antes::numeric * t.cop_por_usd + least(v.usd::numeric * t.cop_por_usd * (t.margen - 1), t.tope)) / 1000) * 1000, 2000) end,
  case when v.usd_antes::numeric is not null and v.usd_antes::numeric > v.usd::numeric then round((1 - v.usd::numeric / v.usd_antes::numeric) * 100) end,
  case when v.es_offline then greatest(round((v.usd::numeric * t.cop_por_usd + least(v.usd::numeric * t.cop_por_usd * (t.margen - 1), t.tope)) / 1000) * 1000, 2000) end,
  case when not v.es_offline then greatest(round((v.usd::numeric * t.cop_por_usd + least(v.usd::numeric * t.cop_por_usd * (t.margen - 1), t.tope)) / 1000) * 1000, 2000) end,
  (select coalesce(max(position), 0) from public.products) + v.orden, false, true
from v, tasa t
on conflict (slug) do nothing;
