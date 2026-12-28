-- ============================================================
-- GAMEDIGITAL_LC · Migración: agregar la categoría "Juegos de PC"
-- Ejecutar en Supabase: SQL Editor > New query > Run
-- ============================================================

alter table public.products drop constraint if exists products_platform_check;

alter table public.products
  add constraint products_platform_check
  check (platform in ('PS4', 'PS5', 'Nintendo', 'Switch2', 'PC'));
