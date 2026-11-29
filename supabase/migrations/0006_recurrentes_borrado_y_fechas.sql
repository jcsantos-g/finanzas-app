-- =============================================================================
-- 0006_recurrentes_borrado_y_fechas.sql — Correcciones de movimientos recurrentes
--
-- CÓMO EJECUTARLO
--   Supabase Dashboard -> SQL Editor -> New query -> pegar TODO el archivo -> Run.
--   Requiere haber ejecutado antes 0001_init.sql y 0004. Se ejecuta una sola vez.
--   No borra ni modifica datos.
--
-- QUÉ CORRIGE
--   1. No se podía borrar una programación con movimientos confirmados: al borrarla,
--      la base vacía el vínculo del movimiento ("on delete set null"), pero una regla
--      de 0001 exigía ese vínculo en todo movimiento de origen 'recurrente'.
--   2. La función de 0004 permitía confirmar u omitir antes de la fecha programada y
--      aceptaba cualquier fecha real, incluso futura.
--
-- QUÉ HACE
--   1. Cambia esa regla: un movimiento recurrente conserva siempre su fecha programada,
--      pero el vínculo puede quedar vacío cuando se borra la programación.
--   2. Sustituye la función por una versión que valida las fechas. Recibe los mismos
--      parámetros, así que la app la llama igual y se conservan sus permisos.
-- =============================================================================
begin;

-- 1. Regla de los movimientos recurrentes.
-- La regla original no tiene nombre propio en 0001: se busca por su contenido.
do $$
declare
  v_regla text;
begin
  select conname
    into v_regla
    from pg_constraint
   where conrelid = 'public.movimientos'::regclass
     and contype = 'c'
     and pg_get_constraintdef(oid) like '%movimiento_recurrente_id IS NOT NULL%';

  if v_regla is null then
    raise exception 'No se encontró la regla de movimientos recurrentes. ¿Ya se aplicó esta migración?';
  end if;

  execute format('alter table public.movimientos drop constraint %I', v_regla);
end;
$$;

alter table public.movimientos
  add constraint movimientos_recurrente_con_fecha_programada
  check (origen <> 'recurrente' or fecha_programada is not null);

comment on column public.movimientos.movimiento_recurrente_id is
  'Programación de origen, si viene de un recurrente. Queda vacío si la programación se borra.';

-- 2. Función para confirmar u omitir.
create or replace function public.resolver_movimiento_recurrente(
  p_movimiento_recurrente_id uuid,
  p_fecha_programada date,
  p_proxima_fecha date,
  p_accion text,
  p_monto numeric,
  p_fecha_real date
)
returns date
language plpgsql
-- "security invoker": se ejecuta con los permisos del usuario, así que RLS sigue aplicando.
security invoker
set search_path = public, pg_temp
as $$
declare
  v_programacion public.movimientos_recurrentes%rowtype;
  v_siguiente_esperada date;
  v_mes_destino date;
  v_ultimo_dia integer;
  -- La base no conoce la zona horaria del teléfono. Se usa la fecha más adelantada
  -- que existe en el mundo (UTC+14) para no rechazar el "hoy" de ningún usuario.
  v_hoy_maximo date := (now() at time zone 'utc' + interval '14 hours')::date;
begin
  if auth.uid() is null then
    raise exception 'Se requiere una sesión iniciada.';
  end if;

  if p_accion is null or p_accion not in ('confirmar', 'omitir') then
    raise exception 'La acción debe ser confirmar u omitir.';
  end if;

  if p_fecha_programada is null or p_proxima_fecha is null then
    raise exception 'Las fechas de la ocurrencia son obligatorias.';
  end if;

  -- "for update" bloquea la fila: dos confirmaciones simultáneas se atienden una por una.
  select *
    into v_programacion
    from public.movimientos_recurrentes
   where id = p_movimiento_recurrente_id
     and usuario_id = (select auth.uid())
     and activo
   for update;

  if not found then
    raise exception 'No se encontró un movimiento recurrente activo para este usuario.';
  end if;

  if v_programacion.proxima_fecha <> p_fecha_programada then
    raise exception 'La ocurrencia ya fue resuelta o la programación cambió. Actualiza la pantalla.';
  end if;

  if p_fecha_programada > v_hoy_maximo then
    raise exception 'La ocurrencia todavía no llega a su fecha.';
  end if;

  -- Misma regla que addInterval en la app (RN-09 y RN-10): si el día no existe en el
  -- mes siguiente se usa el último, sin perder el día original de la programación.
  if v_programacion.frecuencia = 'semanal' then
    v_siguiente_esperada := p_fecha_programada + 7;
  elsif v_programacion.frecuencia = 'quincenal' then
    v_siguiente_esperada := p_fecha_programada + 14;
  else
    v_mes_destino := date_trunc('month', p_fecha_programada + interval '1 month')::date;
    v_ultimo_dia := extract(day from ((v_mes_destino + interval '1 month')::date - 1))::integer;
    v_siguiente_esperada :=
      v_mes_destino + least(extract(day from v_programacion.fecha_inicio)::integer, v_ultimo_dia) - 1;
  end if;

  if p_proxima_fecha <> v_siguiente_esperada then
    raise exception 'La siguiente fecha no coincide con la frecuencia programada.';
  end if;

  -- RN-06: confirmar crea el movimiento real. RN-07: omitir solo avanza la fecha.
  if p_accion = 'confirmar' then
    if p_monto is null or p_monto <= 0 or p_fecha_real is null then
      raise exception 'Para confirmar se requiere un monto mayor que cero y la fecha real.';
    end if;

    if p_fecha_real > v_hoy_maximo then
      raise exception 'La fecha del movimiento no puede ser futura.';
    end if;

    insert into public.movimientos (
      usuario_id,
      categoria_id,
      tipo,
      monto,
      fecha,
      descripcion,
      origen,
      movimiento_recurrente_id,
      fecha_programada
    )
    values (
      v_programacion.usuario_id,
      v_programacion.categoria_id,
      v_programacion.tipo,
      p_monto,
      p_fecha_real,
      v_programacion.descripcion,
      'recurrente',
      v_programacion.id,
      p_fecha_programada
    );
  end if;

  update public.movimientos_recurrentes
     set proxima_fecha = p_proxima_fecha
   where id = v_programacion.id
     and usuario_id = v_programacion.usuario_id;

  return p_proxima_fecha;
end;
$$;

commit;
