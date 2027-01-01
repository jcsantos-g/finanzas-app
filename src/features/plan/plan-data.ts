import { addDays, toIsoDate } from '@/lib/dates';
import type {
  Ahorro,
  CierreVivir,
  Cuenta,
  Movimiento,
  MovimientoRecurrente,
  ParaVivir,
  Traspaso,
} from '@/types/database';

import {
  buildPeriods,
  hasDueDate,
  type IncomeDate,
  type LivingInput,
  type PlanInput,
  type PlanPeriod,
} from './allocation';
import { cardStatus } from './cards';
import type { FixedIncome } from './month';
import { suggestTransfers } from './transfers';

/** Días de historial que usa el plan. */
export const HISTORY_DAYS = 400;
/** Días hacia adelante: cubre un pago anual. */
export const FUTURE_DAYS = 400;

export type LivingItem = ParaVivir & { nombre: string };

export type PlanMovement = Pick<
  Movimiento,
  | 'id'
  | 'cuenta_id'
  | 'categoria_id'
  | 'tipo'
  | 'monto'
  | 'fecha'
  | 'descripcion'
  | 'origen'
  | 'movimiento_recurrente_id'
  | 'fecha_programada'
>;

export type PlanRows = {
  accounts: Pick<
    Cuenta,
    | 'id'
    | 'nombre'
    | 'tipo'
    | 'activa'
    | 'saldo_inicial'
    | 'dia_corte'
    | 'dia_pago'
    | 'cuenta_pago_id'
    | 'anota_compras'
    | 'creado_en'
  >[];
  /** Saldo por cuenta. */
  balances: { cuenta_id: string; saldo: number }[];
  schedules: MovimientoRecurrente[];
  dates: { programacion_id: string; fecha: string }[];
  debts: { programacion_id: string; restante: number }[];
  living: LivingItem[];
  closings: Pick<CierreVivir, 'para_vivir_id' | 'hasta'>[];
  savings: Ahorro[];
  movements: PlanMovement[];
  transfers: Pick<Traspaso, 'cuenta_origen_id' | 'cuenta_destino_id' | 'monto' | 'fecha' | 'ahorro_id'>[];
  cutFirst: 'gustos' | 'ahorro';
};

const toCents = (amount: number) => Math.round(Number(amount) * 100);
const localDate = (timestamp: string) => toIsoDate(new Date(timestamp));
const sum = <T>(items: T[], value: (item: T) => number) => items.reduce((total, item) => total + value(item), 0);

export const scheduleName = ({ nombre, descripcion }: Pick<MovimientoRecurrente, 'nombre' | 'descripcion'>) =>
  nombre ?? descripcion ?? 'Sin nombre';

/** Convierte los datos guardados en la entrada del reparto. */
export function buildPlanInput(rows: PlanRows, today: string) {
  // El plan solo usa el dinero para gastar: cuentas diarias y efectivo.
  const spendable = new Set(
    rows.accounts.filter(({ tipo }) => tipo === 'diaria' || tipo === 'efectivo').map(({ id }) => id),
  );
  const inPlan = ({ cuenta_id }: { cuenta_id: string }) => spendable.has(cuenta_id);
  // Una compra con tarjeta también es un gasto del plan (T-01).
  const cards = rows.accounts.filter(({ tipo, anota_compras }) => tipo === 'tarjeta' && anota_compras);
  const cardIds = new Set(cards.map(({ id }) => id));
  const canPay = (item: { cuenta_id: string }) => inPlan(item) || cardIds.has(item.cuenta_id);
  const scheduleById = new Map(rows.schedules.map((schedule) => [schedule.id, schedule]));
  const active = rows.schedules.filter(({ activo }) => activo);
  const movements = rows.movements.filter(inPlan);
  const expenses = rows.movements.filter((movement) => movement.tipo === 'gasto' && canPay(movement));
  const isScheduled = ({ origen, fecha_programada }: PlanMovement) => origen === 'recurrente' && fecha_programada;

  // Periodos pasados: ingresos que sí llegaron. Futuros: fechas programadas.
  const incomes: IncomeDate[] = movements
    .filter((movement) => movement.tipo === 'ingreso' && isScheduled(movement))
    .map((movement) => {
      const planned = movement.fecha_programada ?? movement.fecha;
      return {
        id: movement.id,
        name: movement.descripcion ?? 'Ingreso',
        date: movement.fecha < planned ? movement.fecha : planned,
        amount: toCents(movement.monto),
        group: scheduleById.get(movement.movimiento_recurrente_id ?? '')?.agrupar ?? true,
      };
    });
  for (const { programacion_id, fecha } of rows.dates) {
    const schedule = scheduleById.get(programacion_id);
    if (schedule?.tipo !== 'ingreso' || !inPlan(schedule) || fecha <= today) continue;
    incomes.push({
      id: programacion_id,
      name: scheduleName(schedule),
      date: fecha,
      amount: toCents(schedule.monto_esperado),
      group: schedule.agrupar,
    });
  }

  const debtLeft = new Map(rows.debts.map(({ programacion_id, restante }) => [programacion_id, toCents(restante)]));
  const datesById = new Map<string, string[]>();
  for (const { programacion_id, fecha } of rows.dates) {
    datesById.set(programacion_id, [...(datesById.get(programacion_id) ?? []), fecha]);
  }

  const living = rows.living.filter(inPlan).map((item): LivingInput & { logsAll: boolean } => ({
    id: item.id,
    name: item.nombre,
    monthly: toCents(item.monto_mensual),
    isTreat: item.es_gusto,
    logsAll: item.anota_todo,
    createdOn: localDate(item.creado_en),
  }));
  const savings = rows.savings
    .filter(({ cuenta_origen_id }) => spendable.has(cuenta_origen_id))
    .map((item) => ({
      id: item.id,
      name: item.nombre,
      monthly: toCents(item.monto_mensual),
      evenly: item.partes_iguales,
      createdOn: item.desde,
    }));

  const firstUse = [today, ...living.map(({ createdOn }) => createdOn), ...savings.map(({ createdOn }) => createdOn)]
    .sort()[0];
  const historyStart = addDays(today, -HISTORY_DAYS);
  const categoryById = new Map(rows.living.map(({ id, categoria_id }) => [id, categoria_id]));

  const input: PlanInput = {
    today,
    balance: sum(rows.balances.filter(inPlan), ({ saldo }) => toCents(saldo)),
    periods: incomes.length === 0 ? [] : buildPeriods(incomes, firstUse > historyStart ? firstUse : historyStart),
    payments: active
      .filter((schedule) => schedule.tipo === 'gasto' && canPay(schedule))
      .map((schedule) => ({
        id: schedule.id,
        name: scheduleName(schedule),
        amount: toCents(schedule.monto_esperado),
        frequency: schedule.frecuencia,
        dates: (datesById.get(schedule.id) ?? []).sort(),
        debtLeft: debtLeft.get(schedule.id) ?? null,
        setAsideBefore: schedule.apartar_antes === null ? null : toCents(schedule.apartar_antes),
        createdOn: localDate(schedule.creado_en),
      })),
    living,
    savings,
    cards: cards.map((card) => cardStatus(cardInput(card, rows, historyStart), today)),
    paid: expenses
      .filter(isScheduled)
      .map((movement) => {
        const schedule = scheduleById.get(movement.movimiento_recurrente_id ?? '');
        return {
          due: movement.fecha_programada ?? movement.fecha,
          paidOn: movement.fecha,
          amount: toCents(movement.monto),
          frequency: schedule?.frecuencia ?? null,
          createdOn: schedule && localDate(schedule.creado_en),
        };
      }),
    netSince: (from) =>
      sum(
        movements.filter(({ fecha }) => fecha >= from),
        ({ tipo, monto }) => (tipo === 'ingreso' ? toCents(monto) : -toCents(monto)),
      ) +
      sum(
        rows.transfers.filter(({ fecha }) => fecha >= from),
        ({ cuenta_origen_id, cuenta_destino_id, monto }) =>
          (spendable.has(cuenta_destino_id) ? toCents(monto) : 0) -
          (spendable.has(cuenta_origen_id) ? toCents(monto) : 0),
      ),
    spentOn: (livingId, from, to) =>
      sum(
        expenses.filter(
          ({ categoria_id, movimiento_recurrente_id, origen, fecha }) =>
            origen !== 'recurrente' &&
            // Un abono extra a una deuda no es dinero para vivir.
            movimiento_recurrente_id === null &&
            categoria_id === categoryById.get(livingId) &&
            fecha >= from &&
            fecha <= to,
        ),
        ({ monto }) => toCents(monto),
      ),
    savedSince: (savingId, from) =>
      sum(
        rows.transfers.filter(({ ahorro_id, fecha }) => ahorro_id === savingId && fecha >= from),
        ({ monto }) => toCents(monto),
      ),
    cutFirst: rows.cutFirst,
  };

  // Para el resumen del mes también cuenta lo que falta confirmar.
  const fixedIncomes: FixedIncome[] = [
    ...movements
      .filter((movement) => movement.tipo === 'ingreso' && isScheduled(movement))
      .map(({ fecha, fecha_programada, monto }) => ({ date: fecha_programada ?? fecha, amount: toCents(monto) })),
    ...rows.dates.flatMap(({ programacion_id, fecha }) => {
      const schedule = scheduleById.get(programacion_id);
      return schedule?.tipo === 'ingreso' && inPlan(schedule)
        ? [{ date: fecha, amount: toCents(schedule.monto_esperado) }]
        : [];
    }),
  ];

  return {
    input,
    living,
    fixedIncomes,
    /** Ingresos y pagos que no entran en el reparto por la cuenta que usan. */
    outside: active
      .filter((schedule) => !(schedule.tipo === 'gasto' ? canPay(schedule) : inPlan(schedule)))
      .map(scheduleName),
  };
}

/** Los días que falten se toman como fin de mes hasta que el usuario los complete. */
function cardInput(card: PlanRows['accounts'][number], rows: PlanRows, historyStart: string) {
  const createdOn = localDate(card.creado_en);
  const balance = toCents(rows.balances.find(({ cuenta_id }) => cuenta_id === card.id)?.saldo ?? 0);
  return {
    id: card.id,
    name: card.nombre,
    payFrom: card.cuenta_pago_id,
    cutDay: card.dia_corte ?? 31,
    payDay: card.dia_pago ?? 31,
    createdOn,
    owed: -balance,
    // Sin el historial completo no se sabe cuánto se ha pagado: se trata como compras.
    initialDebt: createdOn >= historyStart ? Math.max(0, -toCents(card.saldo_inicial)) : 0,
    entries: [
      ...rows.movements
        .filter(({ cuenta_id }) => cuenta_id === card.id)
        .map(({ fecha, tipo, monto }) => ({ date: fecha, amount: tipo === 'gasto' ? toCents(monto) : -toCents(monto) })),
      ...rows.transfers
        .filter(({ cuenta_origen_id, cuenta_destino_id }) => cuenta_origen_id === card.id || cuenta_destino_id === card.id)
        .map(({ fecha, cuenta_origen_id, monto }) => ({
          date: fecha,
          amount: cuenta_origen_id === card.id ? toCents(monto) : -toCents(monto),
        })),
    ],
  };
}

/** Traspasos entre cuentas para que cada una cubra lo suyo en el periodo actual. */
export function buildTransfers(rows: PlanRows, current: PlanPeriod | undefined) {
  if (!current) return [];
  const names = new Map(rows.accounts.map(({ id, nombre }) => [id, nombre]));
  const origins = new Map([
    ...[...rows.schedules, ...rows.living].map(({ id, cuenta_id }) => [id, cuenta_id] as const),
    ...rows.savings.map(({ id, cuenta_origen_id }) => [id, cuenta_origen_id] as const),
    ...rows.accounts.filter(({ tipo }) => tipo === 'tarjeta').map(({ id }) => [id, id] as const),
  ]);
  // El dinero de lo que se carga a una tarjeta está en la cuenta con la que se paga.
  const payFrom = new Map(rows.accounts.map(({ id, cuenta_pago_id }) => [id, cuenta_pago_id ?? id]));
  const accountOf = ({ id }: { id: string }) => payFrom.get(origins.get(id) ?? '');
  const accounts = rows.accounts
    .filter(({ tipo }) => tipo === 'diaria' || tipo === 'efectivo')
    .map(({ id }) => ({
      id,
      balance: toCents(rows.balances.find(({ cuenta_id }) => cuenta_id === id)?.saldo ?? 0),
      incoming: sum(
        current.incomes.filter((income) => origins.get(income.id) === id),
        ({ amount }) => amount,
      ),
    }));
  return suggestTransfers(accounts, current.lines, accountOf).map((transfer) => ({
    ...transfer,
    /** Primer pago que necesita ese dinero. */
    neededBy:
      current.lines
        .filter((line) => hasDueDate(line) && accountOf(line) === transfer.to)
        .map(({ due }) => due ?? current.end)
        .sort()
        .at(0) ?? null,
    fromName: names.get(transfer.from) ?? 'Cuenta',
    toName: names.get(transfer.to) ?? 'Cuenta',
  }));
}
