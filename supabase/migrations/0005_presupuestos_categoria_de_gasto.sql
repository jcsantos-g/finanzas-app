-- =============================================================================
-- 0005_presupuestos_categoria_de_gasto.sql — Regla de integridad para presupuestos
--
-- CÓMO EJECUTARLO
--   Supabase Dashboard -> SQL Editor -> New query -> pegar TODO el archivo -> Run.
--   Requiere haber ejecutado antes 0001_init.sql. Se ejecuta una sola vez.
--
-- QUÉ CORRIGE
--   En 0001, un presupuesto solo comprobaba que la categoría existiera. La base permitía
--   apuntar a una categoría de ingresos o a la categoría de otro usuario.
--
-- QUÉ HACE
--   1. Se detiene, sin cambiar nada, si ya hay presupuestos que rompan la regla.
--   2. Agrega la columna calculada "categoria_tipo", que siempre vale 'gasto'.
--   3. Sustituye la llave foránea simple por una compuesta, como en las demás tablas:
--      la categoría debe ser del MISMO usuario y de tipo gasto.
--
--   No borra ni modifica presupuestos. El presupuesto general (categoria_id vacío)
--   no se ve afectado. Al borrar una categoría se sigue borrando su presupuesto.
-- =============================================================================
begin;

do $$
declare
  v_invalidos integer;
begin
  select count(*)
    into v_invalidos
    from public.presupuestos p
   where p.categoria_id is not null
     and not exists (
       select 1
         from public.categorias c
        where c.id = p.categoria_id
          and c.usuario_id = p.usuario_id
          and c.tipo = 'gasto'
     );

  if v_invalidos > 0 then
    raise exception 'Hay % presupuesto(s) con una categoría ajena o de ingresos. Revísalos antes de aplicar esta migración.', v_invalidos;
  end if;
end;
$$;

alter table public.presupuestos
  add column categoria_tipo text generated always as ('gasto') stored;

alter table public.presupuestos
  drop constraint presupuestos_categoria_id_fkey;

alter table public.presupuestos
  add constraint presupuestos_categoria_de_gasto_fkey
  foreign key (categoria_id, usuario_id, categoria_tipo)
  references public.categorias (id, usuario_id, tipo)
  on delete cascade;

comment on column public.presupuestos.categoria_tipo is
  'Siempre "gasto" (columna calculada). Permite exigir que la categoría del presupuesto sea de gasto y del mismo usuario.';

commit;
