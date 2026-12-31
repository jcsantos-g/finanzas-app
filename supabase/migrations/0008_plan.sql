-- =============================================================================
-- 0008_plan.sql — Dinero para vivir, ahorro y datos para el reparto (Mi plan)
--
-- CÓMO EJECUTARLO
--   Supabase Dashboard -> SQL Editor -> New query -> pegar TODO -> Run.
--   Requiere 0007. Se ejecuta una sola vez; si algo falla, no se guarda nada.
--
-- QUÉ HACE (reglas en docs/funcionamiento.md)
--   1. Crea "para_vivir", "cierres_vivir" y "ahorros", con RLS.
--   2. Agrega los ajustes manuales del reparto a los ingresos fijos y pagos.
--   3. Agrega "fechas_programadas" y "cerrar_vivir".
--   No borra ni cambia datos. El reparto se calcula en la app; no se guarda.
-- =============================================================================
begin;

-- 1. DINERO PARA VIVIR Y AHORRO -------------------------------------------------
create table public.para_vivir (
  id             uuid primary key default gen_random_uuid(),
  usuario_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  categoria_id   uuid not null,
  categoria_tipo text generated always as ('gasto') stored,
  cuenta_id      uuid not null,
  monto_mensual  numeric(12, 2) not null check (monto_mensual > 0),
  es_gusto       boolean not null default false,
  anota_todo     boolean not null default false,
  creado_en      timestamptz not null default now(),
  unique (id, usuario_id),
  unique (usuario_id, categoria_id),
  foreign key (categoria_id, usuario_id, categoria_tipo) references public.categorias (id, usuario_id, tipo),
  foreign key (cuenta_id, usuario_id) references public.cuentas (id, usuario_id)
);

-- Un periodo se cierra una sola vez por categoría (V-02 y V-03).
create table public.cierres_vivir (
  para_vivir_id uuid not null,
  usuario_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  periodo       date not null,
  hasta         date not null check (hasta >= periodo),
  primary key (para_vivir_id, periodo),
  foreign key (para_vivir_id, usuario_id) references public.para_vivir (id, usuario_id) on delete cascade
);

create table public.ahorros (
  id                uuid primary key default gen_random_uuid(),
  usuario_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nombre            text not null check (char_length(btrim(nombre)) between 1 and 60),
  monto_mensual     numeric(12, 2) not null check (monto_mensual > 0),
  cuenta_origen_id  uuid not null,
  cuenta_destino_id uuid not null,
  -- false = del ingreso más holgado (R-04); true = partes iguales en cada ingreso.
  partes_iguales    boolean not null default false,
  -- Desde cuándo se cuenta. Al cambiar el monto pasa al mes actual.
  desde             date not null default current_date,
  creado_en         timestamptz not null default now(),
  unique (id, usuario_id),
  check (cuenta_origen_id <> cuenta_destino_id),
  foreign key (cuenta_origen_id, usuario_id) references public.cuentas (id, usuario_id),
  foreign key (cuenta_destino_id, usuario_id) references public.cuentas (id, usuario_id)
);

alter table public.traspasos
  add column ahorro_id uuid,
  add constraint traspasos_ahorro_fkey
    foreign key (ahorro_id, usuario_id) references public.ahorros (id, usuario_id)
    on delete set null (ahorro_id);

alter table public.para_vivir    enable row level security;
alter table public.cierres_vivir enable row level security;
alter table public.ahorros       enable row level security;

create policy "para_vivir: solo el dueño" on public.para_vivir
  for all to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));

create policy "cierres_vivir: solo el dueño" on public.cierres_vivir
  for all to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));

create policy "ahorros: solo el dueño" on public.ahorros
  for all to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));

grant select, insert, update, delete
  on public.para_vivir, public.cierres_vivir, public.ahorros to authenticated;

-- 2. AJUSTES DEL USUARIO --------------------------------------------------------
alter table public.movimientos_recurrentes
  -- Cuánto apartar un ingreso antes del que le corresponde (R-08). Vacío = automático.
  add column apartar_antes numeric(12, 2),
  -- Repartir junto con otros ingresos que llegan con menos de 7 días de diferencia (I-05).
  add column agrupar       boolean not null default true,
  add constraint movimientos_recurrentes_apartar_check
    check (apartar_antes is null or (tipo = 'gasto' and apartar_antes between 0 and monto_esperado));

alter table public.preferencias
  alter column moneda set default 'MXN',
  add column recortar_primero text not null default 'gustos' check (recortar_primero in ('gustos', 'ahorro'));

-- 3. FUNCIONES ------------------------------------------------------------------

-- Fechas pendientes de los ingresos fijos y pagos activos, hasta p_hasta.
create function public.fechas_programadas(p_hasta date)
returns table (programacion_id uuid, fecha date)
language plpgsql
stable
security invoker
set search_path = public
as $$
declare
  v_prog  public.movimientos_recurrentes%rowtype;
  v_hasta date := least(p_hasta, current_date + 800);
begin
  for v_prog in
    select * from public.movimientos_recurrentes
     where usuario_id = (select auth.uid()) and activo
  loop
    programacion_id := v_prog.id;
    fecha := v_prog.proxima_fecha;
    while fecha <= v_hasta loop
      return next;
      fecha := public.siguiente_fecha(fecha, v_prog.frecuencia, v_prog.fecha_inicio, v_prog.dias_mes);
    end loop;
  end loop;
end;
$$;

-- Cierra un periodo: lo que no se anotó se registra como gasto, una sola vez (V-02).
create function public.cerrar_vivir(p_id uuid, p_periodo date, p_fecha date, p_monto numeric)
returns boolean
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_item public.para_vivir%rowtype;
begin
  select * into v_item from public.para_vivir where id = p_id and usuario_id = (select auth.uid());
  if not found then raise exception 'No se encontró este dinero para vivir.'; end if;
  if p_fecha is null or p_fecha < p_periodo or p_fecha > (now() at time zone 'utc' + interval '14 hours')::date then
    raise exception 'El periodo todavía no termina.';
  end if;

  insert into public.cierres_vivir (para_vivir_id, usuario_id, periodo, hasta)
  values (v_item.id, v_item.usuario_id, p_periodo, p_fecha)
  on conflict do nothing;
  if not found then return false; end if;

  if p_monto > 0 then
    insert into public.movimientos (usuario_id, categoria_id, cuenta_id, tipo, monto, fecha, descripcion, automatico)
    values (v_item.usuario_id, v_item.categoria_id, v_item.cuenta_id, 'gasto', p_monto, p_fecha,
            'Gastos sin anotar', true);
  end if;
  return true;
end;
$$;

revoke execute on function
  public.fechas_programadas(date),
  public.cerrar_vivir(uuid, date, date, numeric)
from public, anon;
grant execute on function
  public.fechas_programadas(date),
  public.cerrar_vivir(uuid, date, date, numeric)
to authenticated;

comment on table public.para_vivir is 'Dinero que se gasta poco a poco, por categoría: comida, transporte, gustos.';
comment on column public.para_vivir.es_gusto is 'true = se recorta primero si falta dinero.';
comment on column public.para_vivir.anota_todo is 'true = lo no gastado queda libre; false = se da por usado al terminar el periodo.';
comment on table public.cierres_vivir is 'Periodos ya cerrados de cada dinero para vivir.';
comment on table public.ahorros is 'Ahorro mensual y la cuenta donde se guarda.';
comment on column public.traspasos.ahorro_id is 'Ahorro al que corresponde el traspaso, si aplica.';
comment on column public.movimientos_recurrentes.apartar_antes is 'Monto a apartar un ingreso antes. Vacío = automático.';
comment on column public.movimientos_recurrentes.agrupar is 'Ingresos: repartir junto con otros cercanos.';

commit;
