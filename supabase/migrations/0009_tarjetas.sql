-- =============================================================================
-- 0009_tarjetas.sql — Datos de las tarjetas de crédito
--
-- CÓMO EJECUTARLO
--   Supabase Dashboard -> SQL Editor -> New query -> pegar TODO -> Run.
--   Requiere 0008. Se ejecuta una sola vez; si algo falla, no se guarda nada.
--
-- QUÉ HACE (reglas T-01 a T-07 en docs/funcionamiento.md)
--   Agrega a "cuentas" los días de corte y de pago, la cuenta con la que se paga y si se
--   anota cada compra. No borra ni cambia datos. Lo que se debe se calcula en la app.
-- =============================================================================
begin;

alter table public.cuentas
  add column dia_corte      smallint check (dia_corte between 1 and 31),
  add column dia_pago       smallint check (dia_pago between 1 and 31),
  add column cuenta_pago_id uuid,
  add column anota_compras  boolean not null default true,
  add constraint cuentas_cuenta_pago_fkey
    foreign key (cuenta_pago_id, usuario_id) references public.cuentas (id, usuario_id),
  add constraint cuentas_tarjeta_check
    check (tipo = 'tarjeta' or (dia_corte is null and dia_pago is null and cuenta_pago_id is null)),
  add constraint cuentas_cuenta_pago_check check (cuenta_pago_id <> id);

comment on column public.cuentas.dia_corte is 'Tarjetas: día en que cierra el estado de cuenta.';
comment on column public.cuentas.dia_pago is 'Tarjetas: último día para pagar.';
comment on column public.cuentas.cuenta_pago_id is 'Tarjetas: cuenta de la que sale el dinero para pagarla.';
comment on column public.cuentas.anota_compras is
  'Tarjetas: true = se anota cada compra; false = solo se registra el total como un pago (T-04).';

commit;
