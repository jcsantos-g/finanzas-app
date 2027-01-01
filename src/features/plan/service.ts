import { addDays, todayIso } from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import { isPositiveAmount } from '@/lib/validators';
import type { Ahorro, Movimiento, ParaVivir, TipoMovimiento } from '@/types/database';

import { buildPlan, pendingClosings } from './allocation';
import { summarizeMonths } from './month';
import { buildPlanInput, buildTransfers, FUTURE_DAYS, HISTORY_DAYS, type LivingItem, type PlanMovement, type PlanRows } from './plan-data';
import { isPending, recordDate, type Schedule, type ScheduleInput } from './schedule';

export async function listSchedules(tipo: TipoMovimiento): Promise<Schedule[]> {
  const [schedules, debts] = await Promise.all([
    supabase
      .from('movimientos_recurrentes')
      .select('*')
      .eq('tipo', tipo)
      .order('proxima_fecha', { ascending: true }),
    supabase.rpc('deudas_restantes'),
  ]);
  if (schedules.error) throw schedules.error;
  if (debts.error) throw debts.error;

  const left = new Map(debts.data.map(({ programacion_id, restante }) => [programacion_id, Number(restante)]));
  return schedules.data.map((schedule) => ({ ...schedule, restante: left.get(schedule.id) ?? null }));
}

/** Ingresos y pagos por confirmar, del más antiguo al más reciente. */
export async function listPending(): Promise<Schedule[]> {
  const [incomes, payments] = await Promise.all([listSchedules('ingreso'), listSchedules('gasto')]);
  return pendingOf([...incomes, ...payments]);
}

export function pendingOf(schedules: Schedule[]): Schedule[] {
  const today = todayIso();
  return schedules
    .filter((schedule) => isPending(schedule, today))
    .sort((a, b) => a.proxima_fecha.localeCompare(b.proxima_fecha));
}

export async function createSchedule({ restante, proxima_fecha, ...fields }: ScheduleInput): Promise<void> {
  const firstDate = proxima_fecha ?? todayIso();
  const { error } = await supabase.from('movimientos_recurrentes').insert({
    ...fields,
    deuda_total: restante,
    fecha_inicio: firstDate,
    proxima_fecha: firstDate,
  });
  if (error) throw error;
}

export async function updateSchedule(
  id: string,
  { restante, proxima_fecha, ...fields }: ScheduleInput,
): Promise<void> {
  let deuda_total: number | null = null;
  if (restante !== null) {
    // La base guarda la deuda original: lo que falta más lo ya pagado.
    const { data, error } = await supabase
      .from('movimientos')
      .select('monto')
      .eq('movimiento_recurrente_id', id);
    if (error) throw error;
    const paidCents = data.reduce((total, { monto }) => total + Math.round(monto * 100), 0);
    deuda_total = (Math.round(restante * 100) + paidCents) / 100;
  }

  const { error } = await supabase
    .from('movimientos_recurrentes')
    .update({
      ...fields,
      deuda_total,
      ...(proxima_fecha ? { fecha_inicio: proxima_fecha, proxima_fecha } : {}),
    })
    .eq('id', id)
    .select('id')
    .single();
  if (error) throw error;
}

/** Borra la programación. Lo ya registrado se conserva. */
export async function deleteSchedule(id: string): Promise<void> {
  const { error } = await supabase.from('movimientos_recurrentes').delete().eq('id', id).select('id').single();
  if (error) throw error;
}

/** Al reanudar, la base salta las fechas que pasaron durante la pausa. */
export async function setScheduleActive(id: string, active: boolean): Promise<void> {
  const { error } = await supabase.rpc('cambiar_estado_programacion', {
    p_id: id,
    p_activo: active,
    p_hoy: todayIso(),
  });
  if (error) throw error;
}

/** Registra la próxima fecha. Sin `amount`, la base usa el monto esperado o lo que falte de la deuda. */
export async function paySchedule(schedule: Schedule, amount: number | null): Promise<void> {
  const { error } = await supabase.rpc('resolver_programacion', {
    p_id: schedule.id,
    p_fecha_programada: schedule.proxima_fecha,
    p_accion: 'confirmar',
    p_monto: amount,
    p_fecha_real: recordDate(schedule, todayIso()),
  });
  if (error) throw error;
}

/** Pasa a la siguiente fecha sin crear un movimiento (P-05). */
export async function skipSchedule(schedule: Schedule): Promise<void> {
  const { error } = await supabase.rpc('resolver_programacion', {
    p_id: schedule.id,
    p_fecha_programada: schedule.proxima_fecha,
    p_accion: 'omitir',
    p_monto: null,
    p_fecha_real: null,
  });
  if (error) throw error;
}

/** Deshace el último pago u omisión. `before` es la programación como estaba antes. */
export async function undoSchedule(before: Schedule): Promise<void> {
  const removed = await supabase
    .from('movimientos')
    .delete()
    .eq('movimiento_recurrente_id', before.id)
    .eq('fecha_programada', before.proxima_fecha);
  if (removed.error) throw removed.error;

  const { error } = await supabase
    .from('movimientos_recurrentes')
    .update({ proxima_fecha: before.proxima_fecha, activo: true })
    .eq('id', before.id)
    .select('id')
    .single();
  if (error) throw error;
}

/** Lo que la app registró sola en los últimos 7 días, para poder corregirlo. */
export async function listRecentAutomatic(tipo: TipoMovimiento): Promise<Movimiento[]> {
  const { data, error } = await supabase
    .from('movimientos')
    .select('*')
    .eq('tipo', tipo)
    .eq('automatico', true)
    .gte('fecha', addDays(todayIso(), -7))
    .order('fecha', { ascending: false });
  if (error) throw error;
  return data;
}

// Mi plan -----------------------------------------------------------------------

const PAGE = 1000; // máximo de filas que Supabase devuelve por consulta

async function listMovementsSince(from: string): Promise<PlanMovement[]> {
  const all: PlanMovement[] = [];
  for (;;) {
    const { data, error } = await supabase
      .from('movimientos')
      .select('id, cuenta_id, categoria_id, tipo, monto, fecha, descripcion, origen, movimiento_recurrente_id, fecha_programada')
      .gte('fecha', from)
      .order('id')
      .range(all.length, all.length + PAGE - 1);
    if (error) throw error;
    all.push(...data);
    if (data.length < PAGE) return all;
  }
}

export async function listLiving(): Promise<LivingItem[]> {
  const [living, categories] = await Promise.all([
    supabase.from('para_vivir').select('*').order('creado_en'),
    supabase.from('categorias').select('*').eq('tipo', 'gasto'),
  ]);
  if (living.error) throw living.error;
  if (categories.error) throw categories.error;
  const names = new Map(categories.data.map(({ id, nombre }) => [id, nombre]));
  return living.data.map((item) => ({ ...item, nombre: names.get(item.categoria_id) ?? 'Categoría' }));
}

export async function listSavings(): Promise<Ahorro[]> {
  const { data, error } = await supabase.from('ahorros').select('*').order('creado_en');
  if (error) throw error;
  return data;
}

async function loadRows(today: string): Promise<PlanRows> {
  const from = addDays(today, -HISTORY_DAYS);
  const [living, savings, movements, accounts, balances, schedules, dates, debts, closings, transfers, preferences] =
    await Promise.all([
      listLiving(),
      listSavings(),
      listMovementsSince(from),
      supabase.from('cuentas').select('*'),
      supabase.rpc('saldos_cuentas'),
      supabase.from('movimientos_recurrentes').select('*'),
      supabase.rpc('fechas_programadas', { p_hasta: addDays(today, FUTURE_DAYS) }),
      supabase.rpc('deudas_restantes'),
      supabase.from('cierres_vivir').select('*').gte('hasta', from),
      supabase.from('traspasos').select('*').gte('fecha', from),
      supabase.from('preferencias').select('*').maybeSingle(),
    ]);
  for (const { error } of [accounts, balances, schedules, dates, debts, closings, transfers, preferences]) {
    if (error) throw error;
  }
  return {
    living,
    savings,
    movements,
    accounts: accounts.data ?? [],
    balances: balances.data ?? [],
    schedules: schedules.data ?? [],
    dates: dates.data ?? [],
    debts: debts.data ?? [],
    closings: closings.data ?? [],
    transfers: transfers.data ?? [],
    cutFirst: preferences.data?.recortar_primero ?? 'gustos',
  };
}

/** El reparto se calcula cada vez: cualquier cambio se refleja solo (R-09). */
export async function loadPlan() {
  const today = todayIso();
  const rows = await loadRows(today);
  const { input, outside, fixedIncomes } = buildPlanInput(rows, today);
  const periods = buildPlan(input);
  return {
    periods,
    months: summarizeMonths(input, fixedIncomes, periods),
    outside,
    living: rows.living,
    savings: rows.savings,
    /** Saldo en cuentas diarias y efectivo, en centavos. */
    balance: input.balance,
    transfers: buildTransfers(rows, periods[0]),
    cards: input.cards,
    schedules: rows.schedules,
    /** Falta confirmar un ingreso: el plan todavía no cuenta ese dinero. */
    awaitsIncome: rows.schedules.some((schedule) => schedule.tipo === 'ingreso' && isPending(schedule, today)),
    dates: rows.dates,
    debts: rows.debts,
  };
}

export type Plan = Awaited<ReturnType<typeof loadPlan>>;

/** Cuánto queda en el plan para cada categoría (T-05), en centavos. No incluye el colchón. */
export async function loadSpendingLimits() {
  const { periods, living } = await loadPlan();
  const current = periods.at(0);
  if (!current) return null;
  const left = (id: string) =>
    current.lines.find((line) => line.kind === 'vivir' && line.id === id && line.due === null)?.amount ?? 0;
  return {
    from: current.start,
    leftover: current.leftover,
    byCategory: new Map(living.map(({ id, categoria_id }) => [categoria_id, left(id)])),
  };
}

/** Dinero para vivir y sobrante que quedan en el periodo actual, en centavos. */
export const spendableNow = ({ lines, leftover }: Plan['periods'][number]) =>
  lines.filter(({ kind, due }) => kind === 'vivir' && due === null).reduce((sum, { amount }) => sum + amount, leftover);

/** Al abrir la app, registra lo no anotado de los periodos terminados (V-02). Devuelve cuántos cerró. */
export async function closePeriods(): Promise<number> {
  if ((await listLiving()).length === 0) return 0;
  const today = todayIso();
  const rows = await loadRows(today);
  // Sin confirmar un ingreso no se sabe dónde termina el periodo.
  if (rows.schedules.some((schedule) => schedule.tipo === 'ingreso' && isPending(schedule, today))) return 0;
  const { input, living } = buildPlanInput(rows, today);

  let closed = 0;
  for (const item of living) {
    const closedUntil =
      rows.closings
        .filter(({ para_vivir_id }) => para_vivir_id === item.id)
        .map(({ hasta }) => hasta)
        .sort()
        .at(-1) ?? null;
    for (const { start, end, amount } of pendingClosings(item, input.periods, today, closedUntil, input.spentOn)) {
      const { data, error } = await supabase.rpc('cerrar_vivir', {
        p_id: item.id,
        p_periodo: start,
        p_fecha: end,
        p_monto: amount / 100,
      });
      if (error) throw error;
      if (data) closed++;
    }
  }
  return closed;
}

/** Traduce los errores de la base que el usuario puede resolver. */
function planError(error: { code?: string; message: string }): Error {
  return error.code === '23505' ? new Error('Esa categoría ya está en tu dinero para vivir.') : new Error(error.message);
}

export type LivingFields = Pick<ParaVivir, 'categoria_id' | 'cuenta_id' | 'monto_mensual' | 'es_gusto' | 'anota_todo'>;

export async function saveLiving(id: string | null, input: LivingFields): Promise<void> {
  const { error } = id
    ? await supabase.from('para_vivir').update(input).eq('id', id).select('id').single()
    : await supabase.from('para_vivir').insert(input);
  if (error) throw planError(error);
}

export async function deleteLiving(id: string): Promise<void> {
  const { error } = await supabase.from('para_vivir').delete().eq('id', id).select('id').single();
  if (error) throw error;
}

export type SavingFields = Pick<
  Ahorro,
  'nombre' | 'monto_mensual' | 'cuenta_origen_id' | 'cuenta_destino_id' | 'partes_iguales'
>;

export async function saveSaving(current: Ahorro | null, input: SavingFields): Promise<void> {
  const today = todayIso();
  if (!current) {
    const { error } = await supabase.from('ahorros').insert({ ...input, desde: today });
    if (error) throw error;
    return;
  }
  // El monto nuevo no se aplica a los meses anteriores.
  const monthStart = `${today.slice(0, 7)}-01`;
  const restart = current.monto_mensual !== input.monto_mensual && current.desde < monthStart;
  const { error } = await supabase
    .from('ahorros')
    .update({ ...input, ...(restart ? { desde: monthStart } : {}) })
    .eq('id', current.id)
    .select('id')
    .single();
  if (error) throw error;
}

export async function deleteSaving(id: string): Promise<void> {
  const { error } = await supabase.from('ahorros').delete().eq('id', id).select('id').single();
  if (error) throw error;
}

/** Confirma que el dinero ya se pasó a la cuenta de ahorro (V-04). Devuelve el id del traspaso. */
export async function confirmSaving(saving: Ahorro, amount: number): Promise<string> {
  const { data, error } = await supabase.from('traspasos').insert({
    cuenta_origen_id: saving.cuenta_origen_id,
    cuenta_destino_id: saving.cuenta_destino_id,
    monto: amount,
    fecha: todayIso(),
    descripcion: saving.nombre,
    ahorro_id: saving.id,
  }).select('id').single();
  if (error) throw error;
  return data.id;
}

/** Abona a una deuda además de sus pagos programados (E-09). */
export async function payDebtExtra(debt: Schedule, amount: number): Promise<void> {
  if (!isPositiveAmount(amount)) throw new Error('El monto debe ser mayor que cero.');
  if (amount > (debt.restante ?? 0)) throw new Error('El abono no puede ser mayor que lo que falta.');
  const { error } = await supabase.from('movimientos').insert({
    tipo: 'gasto',
    categoria_id: debt.categoria_id,
    cuenta_id: debt.cuenta_id,
    monto: amount,
    fecha: todayIso(),
    descripcion: `Abono extra: ${debt.nombre ?? debt.descripcion ?? 'deuda'}`,
    movimiento_recurrente_id: debt.id,
  });
  if (error) throw error;
  // P-08: si con esto se termina la deuda, deja de cobrarse.
  if (amount === debt.restante) await setScheduleActive(debt.id, false);
}

/** Qué se puede hacer con dinero extra (E-09). `free` está en centavos y ya descuenta lo que falta cubrir. */
export async function loadExtraMoney() {
  const [plan, payments] = await Promise.all([loadPlan(), listSchedules('gasto')]);
  const current = plan.periods.at(0);
  return {
    free: current ? current.leftover + current.cushion : 0,
    savings: plan.savings,
    debts: payments.filter(({ activo, restante }) => activo && restante !== null && restante > 0),
  };
}

export async function hasExtraMoneyOptions(): Promise<boolean> {
  const { free, savings, debts } = await loadExtraMoney();
  return free > 0 && savings.length + debts.length > 0;
}
