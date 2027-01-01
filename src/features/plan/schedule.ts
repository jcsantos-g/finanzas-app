import { firstMonthlyDate } from '@/lib/dates';
import { formatMonthDays } from '@/lib/formatters';
import { isPositiveAmount } from '@/lib/validators';
import type { Categoria, Frecuencia, MovimientoRecurrente, TipoMovimiento } from '@/types/database';

/** Ingreso fijo o pago, con lo que falta si es una deuda. */
export type Schedule = MovimientoRecurrente & { restante: number | null };

export type ScheduleForm = {
  tipo: TipoMovimiento;
  name: string;
  amount: number | null;
  variable: boolean;
  automatic: boolean;
  categoryId: string | null;
  accountId: string;
  frequency: Frecuencia;
  /** Frecuencia mensual: [15, 30]. */
  monthDays: number[];
  /** Las demás frecuencias: "YYYY-MM-DD". */
  nextDate: string;
  isDebt: boolean;
  debtLeft: number | null;
  /** Pagos: true = el usuario decide cuánto apartar un ingreso antes (R-08). */
  splitByHand: boolean;
  setAsideBefore: number | null;
  /** Ingresos: repartir junto con otros cercanos (I-05). */
  group: boolean;
};

export type ScheduleInput = Pick<
  MovimientoRecurrente,
  | 'tipo'
  | 'nombre'
  | 'monto_esperado'
  | 'monto_variable'
  | 'cobro_automatico'
  | 'categoria_id'
  | 'cuenta_id'
  | 'frecuencia'
  | 'dias_mes'
  | 'apartar_antes'
  | 'agrupar'
> & {
  /** Solo si cambiaron las fechas; si no, se conserva la próxima fecha actual. */
  proxima_fecha?: string;
  /** Lo que falta hoy, o null si no es deuda. */
  restante: number | null;
};

export const FREQUENCY_LABELS: Record<Frecuencia, string> = {
  mensual: 'Cada mes',
  semanal: 'Cada semana',
  quincenal: 'Cada 14 días',
  trimestral: 'Cada 3 meses',
  semestral: 'Cada 6 meses',
  anual: 'Cada año',
};

export const FREQUENCY_OPTIONS = (Object.keys(FREQUENCY_LABELS) as Frecuencia[]).map((value) => ({
  value,
  label: FREQUENCY_LABELS[value],
}));

/** Ya llegó su fecha: espera que el usuario la confirme u omita (I-02, P-03). */
export const isPending = ({ activo, proxima_fecha }: Pick<Schedule, 'activo' | 'proxima_fecha'>, today: string) =>
  activo && proxima_fecha <= today;

/**
 * Fecha con la que se registra al confirmar. Un ingreso o un cobro automático ocurre en su fecha
 * aunque se confirme después; un pago manual, el día en que se marca.
 */
export const recordDate = (
  { cobro_automatico, proxima_fecha }: Pick<Schedule, 'cobro_automatico' | 'proxima_fecha'>,
  today: string,
) => (cobro_automatico && proxima_fecha < today ? proxima_fecha : today);

/** Los demás se reparten en partes iguales entre los ingresos que faltan (R-02). */
export const canSplitByHand = (frequency: Frecuencia) =>
  frequency === 'mensual' || frequency === 'semanal' || frequency === 'quincenal';

/** Primero las categorías que más se usan en los pagos; luego, las más comunes para un pago. */
export function rankCategories<T extends Pick<Categoria, 'id' | 'icono'>>(
  categories: T[],
  schedules: Pick<Schedule, 'categoria_id'>[],
): T[] {
  const common = ['vivienda', 'servicios'];
  const score = ({ id, icono }: T) =>
    schedules.filter(({ categoria_id }) => categoria_id === id).length + (common.includes(icono ?? '') ? 0.5 : 0);
  return [...categories].sort((a, b) => score(b) - score(a));
}

/** Resume lo que queda plegado en el formulario, para que se vea sin abrirlo. */
export function describeOptions(form: ScheduleForm, accountName: string): string {
  const isIncome = form.tipo === 'ingreso';
  return [
    form.variable ? 'Monto variable' : 'Monto fijo',
    isIncome ? null : form.automatic ? 'Se cobra solo' : 'Lo pago yo',
    `${isIncome ? 'Llega a' : 'Sale de'} ${accountName}`,
    form.isDebt ? 'Es una deuda' : null,
    isIncome && !form.group ? 'Se reparte por separado' : null,
    !isIncome && form.splitByHand && canSplitByHand(form.frequency) ? 'Reparto a mano' : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

export function scheduleMonthDays(schedule: Pick<Schedule, 'dias_mes' | 'fecha_inicio'>): number[] {
  return schedule.dias_mes ?? [Number(schedule.fecha_inicio.slice(-2))];
}

export function describeFrequency(schedule: Pick<Schedule, 'frecuencia' | 'dias_mes' | 'fecha_inicio'>): string {
  if (schedule.frecuencia !== 'mensual') return FREQUENCY_LABELS[schedule.frecuencia];
  return formatMonthDays(scheduleMonthDays(schedule));
}

export function emptyForm(tipo: TipoMovimiento, accountId: string, today: string): ScheduleForm {
  return {
    tipo,
    name: '',
    amount: null,
    variable: false,
    automatic: tipo === 'ingreso',
    categoryId: null,
    accountId,
    frequency: 'mensual',
    monthDays: [],
    nextDate: today,
    isDebt: false,
    debtLeft: null,
    splitByHand: false,
    setAsideBefore: null,
    group: true,
  };
}

export function formFromSchedule(schedule: Schedule): ScheduleForm {
  return {
    tipo: schedule.tipo,
    name: schedule.nombre ?? schedule.descripcion ?? '',
    amount: schedule.monto_esperado,
    variable: schedule.monto_variable,
    automatic: schedule.tipo === 'ingreso' || schedule.cobro_automatico,
    categoryId: schedule.categoria_id,
    accountId: schedule.cuenta_id,
    frequency: schedule.frecuencia,
    monthDays: schedule.frecuencia === 'mensual' ? scheduleMonthDays(schedule) : [],
    nextDate: schedule.proxima_fecha,
    isDebt: schedule.restante !== null,
    debtLeft: schedule.restante,
    splitByHand: schedule.apartar_antes !== null,
    setAsideBefore: schedule.apartar_antes,
    group: schedule.agrupar,
  };
}

/** Valida el formulario y lo convierte en datos para guardar. Lanza un error que se puede mostrar. */
export function buildScheduleInput(form: ScheduleForm, current: Schedule | null, today: string): ScheduleInput {
  if (form.name.trim() === '') throw new Error('Escribe un nombre.');
  if (!isPositiveAmount(form.amount)) throw new Error('El monto debe ser mayor que cero.');
  if (!form.categoryId) throw new Error('Elige una categoría.');
  if (form.isDebt && !isPositiveAmount(form.debtLeft)) throw new Error('Escribe cuánto falta por pagar.');

  const splitByHand = form.tipo === 'gasto' && form.splitByHand && canSplitByHand(form.frequency);
  const setAsideBefore = splitByHand ? (form.setAsideBefore ?? 0) : null;
  if (setAsideBefore !== null && setAsideBefore > form.amount) {
    throw new Error('Lo que apartas antes no puede ser mayor que el pago.');
  }

  let days: number[] | null = null;
  let nextDate: string | undefined;

  if (form.frequency === 'mensual') {
    days = form.monthDays;
    if (days.length === 0) throw new Error('Elige el día del mes.');
    const unchanged =
      current?.frecuencia === 'mensual' && scheduleMonthDays(current).join() === days.join();
    if (!unchanged) nextDate = firstMonthlyDate(today, days);
  } else {
    const unchanged = current?.frecuencia === form.frequency && current.proxima_fecha === form.nextDate;
    if (!unchanged) nextDate = form.nextDate;
  }

  // Los saldos ya incluyen lo ocurrido antes de hoy: una fecha pasada lo contaría dos veces.
  if (nextDate && nextDate < today) throw new Error('La próxima fecha no puede ser anterior a hoy.');

  return {
    tipo: form.tipo,
    nombre: form.name.trim(),
    monto_esperado: form.amount,
    monto_variable: form.variable,
    cobro_automatico: form.automatic,
    categoria_id: form.categoryId,
    cuenta_id: form.accountId,
    frecuencia: form.frequency,
    dias_mes: days,
    apartar_antes: setAsideBefore,
    agrupar: form.group,
    proxima_fecha: nextDate,
    restante: form.isDebt ? form.debtLeft : null,
  };
}
