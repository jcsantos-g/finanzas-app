-- =============================================================================
-- 0007_cuentas_ingresos_pagos.sql — Cuentas, ingresos fijos y pagos
--
-- CÓMO EJECUTARLO
--   Supabase Dashboard -> SQL Editor -> New query -> pegar TODO -> Run.
--   Requiere 0001, 0003, 0004, 0005 y 0006. Se ejecuta una sola vez. Si algo falla,
--   no se guarda nada (todo va en una transacción).
--
-- QUÉ HACE (reglas en docs/funcionamiento.md)
--   1. Crea "cuentas", "traspasos" y "preferencias" (moneda), con RLS.
--   2. Crea una "Cuenta principal" a cada usuario, actual o nuevo, y le asigna los
--      movimientos que ya existen. No borra ni cambia montos.
--   3. Amplía "movimientos_recurrentes" para guardar los ingresos fijos y los pagos.
--   4. Agrega las funciones que registran, omiten y calculan fechas y saldos.
--
-- COMPATIBILIDAD
--   La versión entregada sigue funcionando: si no indica cuenta, se usa la primera
--   cuenta diaria del usuario.
-- =============================================================================
begin;

-- 1. CUENTAS, TRASPASOS Y PREFERENCIAS ----------------------------------------
create table public.cuentas (
  id             uuid primary key default gen_random_uuid(),
  usuario_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nombre         text not null check (char_length(btrim(nombre)) between 1 and 60),
  tipo           text not null check (tipo in ('diaria', 'efectivo', 'ahorro', 'tarjeta')),
  -- Saldo antes de los movimientos registrados. En una tarjeta es negativo: lo que se debe.
  saldo_inicial  numeric(12, 2) not null default 0,
  activa         boolean not null default true,
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  unique (id, usuario_id),
  unique (usuario_id, nombre)
);

create trigger cuentas_actualizado_en
  before update on public.cuentas
  for each row execute function public.actualizar_actualizado_en();

create table public.traspasos (
  id                uuid primary key default gen_random_uuid(),
  usuario_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cuenta_origen_id  uuid not null,
  cuenta_destino_id uuid not null,
  monto             numeric(12, 2) not null check (monto > 0),
  fecha             date not null default current_date,
  descripcion       text,
  creado_en         timestamptz not null default now(),
  check (cuenta_origen_id <> cuenta_destino_id),
  foreign key (cuenta_origen_id, usuario_id) references public.cuentas (id, usuario_id),
  foreign key (cuenta_destino_id, usuario_id) references public.cuentas (id, usuario_id)
);

create index traspasos_origen_idx  on public.traspasos (cuenta_origen_id);
create index traspasos_destino_idx on public.traspasos (cuenta_destino_id);

create table public.preferencias (
  usuario_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  moneda     text not null check (moneda ~ '^[A-Z]{3}$')
);

alter table public.cuentas      enable row level security;
alter table public.traspasos    enable row level security;
alter table public.preferencias enable row level security;

create policy "cuentas: solo el dueño" on public.cuentas
  for all to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));

create policy "traspasos: solo el dueño" on public.traspasos
  for all to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));

create policy "preferencias: solo el dueño" on public.preferencias
  for all to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));

grant select, insert, update, delete
  on public.cuentas, public.traspasos, public.preferencias to authenticated;

-- 2. CUENTA PRINCIPAL ----------------------------------------------------------
insert into public.cuentas (usuario_id, nombre, tipo)
select id, 'Cuenta principal', 'diaria' from auth.users;

create function public.crear_cuenta_inicial()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.cuentas (usuario_id, nombre, tipo) values (new.id, 'Cuenta principal', 'diaria');
  return new;
end;
$$;

revoke execute on function public.crear_cuenta_inicial() from public, anon, authenticated;

create trigger al_crear_usuario_cuenta
  after insert on auth.users
  for each row execute function public.crear_cuenta_inicial();

-- 3. MOVIMIENTOS Y PROGRAMACIONES ----------------------------------------------
alter table public.movimientos
  add column cuenta_id  uuid,
  add column automatico boolean not null default false;

alter table public.movimientos_recurrentes
  add column nombre           text check (char_length(btrim(nombre)) between 1 and 60),
  add column cuenta_id        uuid,
  add column monto_variable   boolean not null default false,
  add column cobro_automatico boolean not null default false,
  -- Días fijos del mes, solo en frecuencia mensual. Vacío = el día de fecha_inicio.
  add column dias_mes         smallint[],
  -- Lo que se debía al crear el pago. Lo que falta se calcula restando lo pagado.
  add column deuda_total      numeric(12, 2);

-- Se pausa el disparador para no cambiar la fecha de última edición de cada movimiento.
alter table public.movimientos disable trigger movimientos_actualizado_en;
update public.movimientos m
   set cuenta_id = c.id
  from public.cuentas c
 where c.usuario_id = m.usuario_id;
alter table public.movimientos enable trigger movimientos_actualizado_en;

update public.movimientos_recurrentes r
   set cuenta_id = c.id
  from public.cuentas c
 where c.usuario_id = r.usuario_id;

alter table public.movimientos
  alter column cuenta_id set not null,
  add constraint movimientos_cuenta_fkey
    foreign key (cuenta_id, usuario_id) references public.cuentas (id, usuario_id);

alter table public.movimientos_recurrentes
  alter column cuenta_id set not null,
  add constraint movimientos_recurrentes_cuenta_fkey
    foreign key (cuenta_id, usuario_id) references public.cuentas (id, usuario_id),
  drop constraint movimientos_recurrentes_frecuencia_check,
  add constraint movimientos_recurrentes_frecuencia_check
    check (frecuencia in ('semanal', 'quincenal', 'mensual', 'trimestral', 'semestral', 'anual')),
  add constraint movimientos_recurrentes_dias_mes_check
    check (dias_mes is null or (
      frecuencia = 'mensual'
      and cardinality(dias_mes) between 1 and 28
      and array_position(dias_mes, null) is null
      and 1 <= all (dias_mes)
      and 31 >= all (dias_mes)
    )),
  add constraint movimientos_recurrentes_deuda_check
    check (deuda_total is null or (tipo = 'gasto' and deuda_total > 0));

create index movimientos_cuenta_idx on public.movimientos (cuenta_id);
create index movimientos_recurrentes_cuenta_idx on public.movimientos_recurrentes (cuenta_id);

create function public.asignar_cuenta_por_defecto()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if new.cuenta_id is null then
    select id into new.cuenta_id
      from public.cuentas
     where usuario_id = new.usuario_id and activa
     order by (tipo = 'diaria') desc, (tipo = 'efectivo') desc, creado_en
     limit 1;
    if new.cuenta_id is null then
      raise exception 'Crea una cuenta antes de registrar movimientos.';
    end if;
  end if;
  return new;
end;
$$;

create trigger movimientos_cuenta_por_defecto
  before insert on public.movimientos
  for each row execute function public.asignar_cuenta_por_defecto();

create trigger movimientos_recurrentes_cuenta_por_defecto
  before insert on public.movimientos_recurrentes
  for each row execute function public.asignar_cuenta_por_defecto();

-- 4. FUNCIONES -----------------------------------------------------------------

-- Siguiente fecha DESPUÉS de p_fecha (P-06). Si el día no existe en el mes, usa el último (I-04).
create function public.siguiente_fecha(
  p_fecha date, p_frecuencia text, p_fecha_inicio date, p_dias_mes smallint[]
)
returns date
language plpgsql
immutable
set search_path = public
as $$
declare
  v_dias   smallint[] := coalesce(p_dias_mes, array[extract(day from p_fecha_inicio)::smallint]);
  v_meses  integer;
  v_mes    date;
  v_ultimo integer;
begin
  if p_frecuencia = 'semanal' then return p_fecha + 7; end if;
  if p_frecuencia = 'quincenal' then return p_fecha + 14; end if;

  if p_frecuencia = 'mensual' then
    return (
      select min(m.mes + least(d.dia, extract(day from m.mes + interval '1 month' - interval '1 day')::integer) - 1)
        from (select (date_trunc('month', p_fecha) + make_interval(months => n))::date as mes
                from generate_series(0, 1) n) m
       cross join unnest(v_dias) d(dia)
       where m.mes + least(d.dia, extract(day from m.mes + interval '1 month' - interval '1 day')::integer) - 1 > p_fecha
    );
  end if;

  v_meses := case p_frecuencia when 'trimestral' then 3 when 'semestral' then 6 when 'anual' then 12 end;
  if v_meses is null then raise exception 'Frecuencia no válida: %', p_frecuencia; end if;
  v_mes := (date_trunc('month', p_fecha) + make_interval(months => v_meses))::date;
  v_ultimo := extract(day from v_mes + interval '1 month' - interval '1 day')::integer;
  return v_mes + least(extract(day from p_fecha_inicio)::integer, v_ultimo) - 1;
end;
$$;

-- Confirma u omite la próxima fecha de un ingreso o pago, todo o nada.
create function public.resolver_programacion(
  p_id uuid,
  p_fecha_programada date,
  p_accion text,
  p_monto numeric default null,
  p_fecha_real date default null,
  p_automatico boolean default false
)
returns date
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_prog      public.movimientos_recurrentes%rowtype;
  v_siguiente date;
  v_restante  numeric;
  v_monto     numeric;
  -- La base no conoce la zona horaria del teléfono: se acepta la fecha más adelantada del mundo.
  v_hoy_maximo date := (now() at time zone 'utc' + interval '14 hours')::date;
begin
  if p_accion is null or p_accion not in ('confirmar', 'omitir') then
    raise exception 'La acción debe ser confirmar u omitir.';
  end if;

  -- "for update" atiende una por una las confirmaciones simultáneas (P-07).
  select * into v_prog
    from public.movimientos_recurrentes
   where id = p_id and usuario_id = (select auth.uid()) and activo
   for update;
  if not found then
    raise exception 'No se encontró este ingreso o pago, o está pausado.';
  end if;
  if v_prog.proxima_fecha is distinct from p_fecha_programada then
    raise exception 'Esta fecha ya se registró o cambió. Actualiza la pantalla.';
  end if;

  v_siguiente := public.siguiente_fecha(
    v_prog.proxima_fecha, v_prog.frecuencia, v_prog.fecha_inicio, v_prog.dias_mes);

  if p_accion = 'confirmar' then
    v_monto := coalesce(p_monto, v_prog.monto_esperado);
    if v_monto <= 0 then raise exception 'El monto debe ser mayor que cero.'; end if;
    if p_fecha_real is null or p_fecha_real > v_hoy_maximo then
      raise exception 'La fecha del movimiento no puede ser futura.';
    end if;

    if v_prog.deuda_total is not null then
      select v_prog.deuda_total - coalesce(sum(monto), 0) into v_restante
        from public.movimientos where movimiento_recurrente_id = v_prog.id;
      -- La última cuota no cobra más de lo que falta, salvo que el usuario indique el monto.
      if p_monto is null then v_monto := least(v_monto, v_restante); end if;
    end if;

    if v_restante is null or v_restante > 0 then
      insert into public.movimientos (
        usuario_id, categoria_id, cuenta_id, tipo, monto, fecha, descripcion,
        origen, movimiento_recurrente_id, fecha_programada, automatico
      ) values (
        v_prog.usuario_id, v_prog.categoria_id, v_prog.cuenta_id, v_prog.tipo, v_monto, p_fecha_real,
        coalesce(v_prog.nombre, v_prog.descripcion),
        'recurrente', v_prog.id, v_prog.proxima_fecha, coalesce(p_automatico, false)
      )
      on conflict (movimiento_recurrente_id, fecha_programada)
        where movimiento_recurrente_id is not null and fecha_programada is not null
        do nothing;
      if not found and not coalesce(p_automatico, false) then
        raise exception 'Esta fecha ya estaba registrada.';
      end if;
      v_restante := v_restante - v_monto;
    end if;
  end if;

  update public.movimientos_recurrentes
     set proxima_fecha = v_siguiente,
         activo = coalesce(v_restante > 0, true)  -- P-08: la deuda terminada deja de cobrarse
   where id = v_prog.id;

  return v_siguiente;
end;
$$;

-- Registra los ingresos y pagos automáticos cuya fecha ya llegó (I-02, P-03). Devuelve cuántos.
create function public.registrar_automaticos(p_hoy date)
returns integer
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_hoy    date := least(p_hoy, (now() at time zone 'utc' + interval '14 hours')::date);
  v_prog   public.movimientos_recurrentes%rowtype;
  v_total  integer := 0;
begin
  for v_prog in
    select * from public.movimientos_recurrentes
     where usuario_id = (select auth.uid()) and activo and cobro_automatico and proxima_fecha <= v_hoy
     order by proxima_fecha, id
     for update
  loop
    while v_prog.activo and v_prog.proxima_fecha <= v_hoy loop
      perform public.resolver_programacion(
        v_prog.id, v_prog.proxima_fecha, 'confirmar', null, v_prog.proxima_fecha, true);
      v_total := v_total + 1;
      select * into v_prog from public.movimientos_recurrentes where id = v_prog.id;
    end loop;
  end loop;
  return v_total;
end;
$$;

-- Pausa o reanuda. Al reanudar salta las fechas que pasaron durante la pausa.
create function public.cambiar_estado_programacion(p_id uuid, p_activo boolean, p_hoy date)
returns void
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_prog public.movimientos_recurrentes%rowtype;
begin
  select * into v_prog from public.movimientos_recurrentes
   where id = p_id and usuario_id = (select auth.uid()) for update;
  if not found then raise exception 'No se encontró este ingreso o pago.'; end if;
  if p_hoy is null or p_activo is null then raise exception 'Faltan datos para cambiar el estado.'; end if;

  if p_activo and not v_prog.activo then
    while v_prog.proxima_fecha < p_hoy loop
      v_prog.proxima_fecha := public.siguiente_fecha(
        v_prog.proxima_fecha, v_prog.frecuencia, v_prog.fecha_inicio, v_prog.dias_mes);
    end loop;
  end if;

  update public.movimientos_recurrentes
     set activo = p_activo, proxima_fecha = v_prog.proxima_fecha
   where id = p_id;
end;
$$;

-- Saldo de cada cuenta. Se calcula siempre, nunca se guarda.
create function public.saldos_cuentas()
returns table (cuenta_id uuid, saldo numeric)
language sql
stable
security invoker
set search_path = public
as $$
  select c.id,
         c.saldo_inicial
         + coalesce((select sum(case when m.tipo = 'ingreso' then m.monto else -m.monto end)
                       from public.movimientos m where m.cuenta_id = c.id), 0)
         + coalesce((select sum(t.monto) from public.traspasos t where t.cuenta_destino_id = c.id), 0)
         - coalesce((select sum(t.monto) from public.traspasos t where t.cuenta_origen_id = c.id), 0)
    from public.cuentas c
   where c.usuario_id = (select auth.uid());
$$;

-- Cuánto falta de cada deuda (P-08).
create function public.deudas_restantes()
returns table (programacion_id uuid, restante numeric)
language sql
stable
security invoker
set search_path = public
as $$
  select r.id, greatest(r.deuda_total - coalesce(sum(m.monto), 0), 0)
    from public.movimientos_recurrentes r
    left join public.movimientos m on m.movimiento_recurrente_id = r.id
   where r.usuario_id = (select auth.uid()) and r.deuda_total is not null
   group by r.id;
$$;

-- Dinero en cuentas diarias y efectivo. El ahorro y las tarjetas no cuentan (C-04).
create or replace function public.dinero_disponible()
returns numeric
language sql
stable
security invoker
set search_path = public
as $$
  select coalesce(sum(s.saldo), 0)
    from public.saldos_cuentas() s
    join public.cuentas c on c.id = s.cuenta_id
   where c.tipo in ('diaria', 'efectivo');
$$;

revoke execute on function
  public.siguiente_fecha(date, text, date, smallint[]),
  public.resolver_programacion(uuid, date, text, numeric, date, boolean),
  public.registrar_automaticos(date),
  public.cambiar_estado_programacion(uuid, boolean, date),
  public.saldos_cuentas(),
  public.deudas_restantes()
from public, anon;

grant execute on function
  public.siguiente_fecha(date, text, date, smallint[]),
  public.resolver_programacion(uuid, date, text, numeric, date, boolean),
  public.registrar_automaticos(date),
  public.cambiar_estado_programacion(uuid, boolean, date),
  public.saldos_cuentas(),
  public.deudas_restantes()
to authenticated;

-- 5. DESCRIPCIONES -------------------------------------------------------------
comment on table public.cuentas is 'Lugares donde el usuario tiene dinero: diaria, efectivo, ahorro o tarjeta.';
comment on column public.cuentas.saldo_inicial is 'Saldo sin contar los movimientos registrados. Negativo en tarjetas (deuda).';
comment on column public.cuentas.activa is 'false = archivada: conserva su historial, pero no se ofrece para movimientos nuevos.';
comment on table public.traspasos is 'Dinero que pasa entre cuentas propias. No es ingreso ni gasto.';
comment on table public.preferencias is 'Configuración de cada usuario.';
comment on table public.movimientos_recurrentes is
  'Ingresos fijos (tipo ingreso) y pagos (tipo gasto). No afectan saldos hasta registrarse en movimientos.';
comment on column public.movimientos_recurrentes.frecuencia is
  'semanal, quincenal (cada 14 días), mensual, trimestral, semestral o anual.';
comment on column public.movimientos_recurrentes.dias_mes is 'Días fijos en frecuencia mensual, por ejemplo {15,30}. Vacío = día de fecha_inicio.';
comment on column public.movimientos_recurrentes.monto_variable is 'true = monto_esperado es un estimado.';
comment on column public.movimientos_recurrentes.cobro_automatico is 'true = se registra solo al llegar la fecha.';
comment on column public.movimientos_recurrentes.deuda_total is 'Deuda al crear el pago. Lo restante lo calcula deudas_restantes().';
comment on column public.movimientos.cuenta_id is 'Cuenta a la que llegó o de la que salió el dinero.';
comment on column public.movimientos.automatico is 'true = lo registró la app sin intervención del usuario.';
comment on function public.dinero_disponible() is
  'Suma de los saldos en cuentas diarias y efectivo del usuario conectado. Respeta RLS.';

commit;
