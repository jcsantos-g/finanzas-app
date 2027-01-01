import { addDays } from '@/lib/dates';
import type { Frecuencia } from '@/types/database';

import type { CardStatus } from './cards';

/**
 * Reparto automático (docs/funcionamiento.md, secciones 7 y 8). Es cálculo puro: no consulta
 * datos ni guarda resultados. Todos los montos están en CENTAVOS.
 */

export type IncomeDate = { id: string; name: string; date: string; amount: number; group: boolean };

export type PaymentInput = {
  id: string;
  name: string;
  amount: number;
  frequency: Frecuencia;
  /** Fechas sin pagar, en orden. */
  dates: string[];
  /** Lo que falta si es una deuda; null si no lo es. */
  debtLeft: number | null;
  /** Ajuste del usuario: cuánto apartar un ingreso antes. null = automático. */
  setAsideBefore: number | null;
  createdOn: string;
};

export type LivingInput = {
  id: string;
  name: string;
  monthly: number;
  isTreat: boolean;
  createdOn: string;
};

export type SavingInput = { id: string; name: string; monthly: number; evenly: boolean; createdOn: string };

export type PaidInput = {
  due: string;
  paidOn: string;
  amount: number;
  frequency: Frecuencia | null;
  createdOn?: string;
};

export type Period = {
  start: string;
  end: string;
  incomes: IncomeDate[];
  /** Posición y cantidad de periodos que empiezan en el mismo mes. */
  indexInMonth: number;
  periodsInMonth: number;
  /** Meses siguientes sin ningún ingreso, que este periodo también debe cubrir. */
  extraMonths: number;
  /** Días desde el primer uso hasta el primer ingreso conocido. */
  isInitial: boolean;
};

export type PlanInput = {
  today: string;
  /** Saldo en cuentas diarias y efectivo. */
  balance: number;
  periods: Period[];
  payments: PaymentInput[];
  living: LivingInput[];
  savings: SavingInput[];
  /** Tarjetas en las que se anota cada compra. */
  cards: CardStatus[];
  /** Pagos programados ya registrados. */
  paid: PaidInput[];
  /** Cuánto cambió el saldo desde una fecha, inclusive. */
  netSince: (from: string) => number;
  spentOn: (livingId: string, from: string, to: string) => number;
  /** Lo traspasado a un ahorro desde una fecha, inclusive. */
  savedSince: (savingId: string, from: string) => number;
  cutFirst: 'gustos' | 'ahorro';
};

export type PlanLine = {
  kind: 'pago' | 'tarjeta' | 'vivir' | 'ahorro';
  id: string;
  name: string;
  /** Fecha del pago o de la tarjeta; en vivir, inicio del periodo siguiente si se aparta para él. */
  due: string | null;
  /** Lo que se aparta en este periodo (en el actual, incluye lo apartado antes). */
  amount: number;
  /** Parte de `amount` que ya debía estar apartada de ingresos anteriores al periodo actual. */
  earlier: number;
  /** Monto completo del pago o lo previsto antes de recortar. */
  total: number;
  isTreat: boolean;
  /** El usuario fijó este reparto. */
  pinned: boolean;
};

export type PlanPeriod = {
  start: string;
  end: string;
  isCurrent: boolean;
  /** Ingresos por llegar. */
  incomes: IncomeDate[];
  /** Todos los ingresos del periodo, también los recibidos. */
  sources: IncomeDate[];
  /** Saldo e ingresos por llegar en el periodo actual; ingresos en los siguientes. */
  available: number;
  lines: PlanLine[];
  leftover: number;
  /** Sobrante de periodos anteriores (E-10). Solo en el periodo actual. */
  cushion: number;
  /** Pagos que no se alcanzan a cubrir y cuánto falta. */
  atRisk: { name: string; due: string; missing: number }[];
  /** Hay un ajuste manual en un periodo que no alcanza (R-08). */
  pinnedProblem: boolean;
};

const SHOWN = 4;
const SIMULATED = 10;
const GROUP_DAYS = 7;
/** Pagos que se apartan poco a poco (R-02) y los meses de su ciclo. */
export const SPREAD_MONTHS: Partial<Record<Frecuencia, number>> = { trimestral: 3, semestral: 6, anual: 12 };

const dayNumber = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86_400_000;
};
const daysBetween = (from: string, to: string) => dayNumber(to) - dayNumber(from);
const monthOf = (iso: string) => iso.slice(0, 7);
const max = (a: string, b: string) => (a > b ? a : b);

const monthIndex = (iso: string) => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1;
const monthName = (index: number) =>
  `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
const nextMonth = (month: string) => monthName(monthIndex(month) + 1);

/**
 * Agrupa los ingresos en periodos (I-05). Los que llegan menos de 7 días después del primero
 * del grupo se reparten juntos. `firstUse` crea un periodo inicial antes del primer ingreso.
 */
export function buildPeriods(incomes: IncomeDate[], firstUse: string): Period[] {
  const sorted = [...incomes].sort((a, b) => a.date.localeCompare(b.date));
  const groups: IncomeDate[][] = [];
  for (const income of sorted) {
    const last = groups.at(-1);
    const joins =
      last && last[0].group && income.group && daysBetween(last[0].date, income.date) < GROUP_DAYS;
    if (joins) last.push(income);
    else if (last && last[0].date === income.date) last.push(income);
    else groups.push([income]);
  }
  if (groups.length === 0) return [];

  const countByMonth = new Map<string, number>();
  for (const [first] of groups) {
    countByMonth.set(monthOf(first.date), (countByMonth.get(monthOf(first.date)) ?? 0) + 1);
  }
  const firstMonth = monthOf(groups[0][0].date);
  // El primer mes conocido puede estar incompleto: se toma como referencia el siguiente.
  const periodsIn = (month: string) => {
    const known = countByMonth.get(month) ?? 0;
    return month <= firstMonth ? Math.max(known, countByMonth.get(nextMonth(month)) ?? 0, 1) : known;
  };

  const seen = new Map<string, number>();
  const periods: Period[] = groups.map((group, i) => {
    const month = monthOf(group[0].date);
    const total = periodsIn(month);
    const known = countByMonth.get(month) ?? 0;
    const order = seen.get(month) ?? 0;
    seen.set(month, order + 1);
    return {
      start: group[0].date,
      end: i + 1 < groups.length ? addDays(groups[i + 1][0].date, -1) : addDays(group[0].date, 30),
      incomes: group,
      // En un mes incompleto, los conocidos son los últimos.
      indexInMonth: total - known + order,
      periodsInMonth: total,
      extraMonths:
        i + 1 < groups.length ? Math.max(0, monthIndex(groups[i + 1][0].date) - monthIndex(month) - 1) : 0,
      isInitial: false,
    };
  });

  if (firstUse < periods[0].start) {
    const start = max(firstUse, addDays(periods[0].start, -30));
    const month = monthOf(start);
    periods.unshift({
      start,
      end: addDays(periods[0].start, -1),
      incomes: [],
      indexInMonth: 0,
      periodsInMonth: Math.max(periodsIn(month), 1),
      extraMonths: 0,
      isInitial: true,
    });
  }
  return periods;
}

/** Parte mensual que toca a un periodo (V-01). Si se creó a mitad del periodo, es proporcional. */
export function livingShare(item: LivingInput, period: Period): number {
  if (item.createdOn > period.end) return 0;
  const share = item.monthly / period.periodsInMonth + item.monthly * period.extraMonths;
  const from = max(item.createdOn, period.start);
  const length = period.isInitial
    ? 30 / period.periodsInMonth
    : daysBetween(period.start, period.end) + 1;
  const fraction = Math.min(1, (daysBetween(from, period.end) + 1) / length);
  return Math.round(share * fraction);
}

/** Periodos terminados que falta cerrar, con lo que no se anotó (V-02 y V-03). */
export function pendingClosings(
  item: LivingInput & { logsAll: boolean },
  periods: Period[],
  today: string,
  /** Último día ya cerrado de esta categoría. */
  closedUntil: string | null,
  spentOn: PlanInput['spentOn'],
): { start: string; end: string; amount: number }[] {
  return periods
    .filter(({ start, end }) => end < today && item.createdOn <= end && (!closedUntil || start > closedUntil))
    .map((period) => {
      const spent = spentOn(item.id, max(period.start, item.createdOn), period.end);
      const amount = item.logsAll ? 0 : Math.max(0, livingShare(item, period) - spent);
      return { start: period.start, end: period.end, amount };
    });
}

type WorkPeriod = { period: Period; available: number; lines: PlanLine[]; isCurrent: boolean };

/** Reparte el monto de una fecha de pago entre periodos: índice de periodo -> centavos. */
function allocatePayment(payment: PaymentInput, due: string, amount: number, periods: Period[]) {
  // R-01: último periodo que empezó antes de la fecha. Un ingreso del mismo día no cuenta.
  const target = Math.max(periods.findLastIndex(({ start }) => start < due), 0);
  const parts = new Map<number, number>();

  const months = SPREAD_MONTHS[payment.frequency];
  if (months) {
    // R-02: partes iguales entre los ingresos del ciclo.
    const cycleStart = max(payment.createdOn, addDays(due, -Math.round(months * 30.44)));
    let first = periods.findIndex(({ end }) => end >= cycleStart);
    if (first < 0 || first > target) first = target;
    const count = target - first + 1;
    for (let i = 0; i < count; i++) {
      const part = Math.round((amount * (i + 1)) / count) - Math.round((amount * i) / count);
      parts.set(first + i, part);
    }
    return parts;
  }

  const before = target > 0 ? Math.min(payment.setAsideBefore ?? 0, amount) : 0;
  if (before > 0) parts.set(target - 1, before);
  parts.set(target, amount - before);
  return parts;
}

/** Pagos y tarjetas: tienen fecha límite y nunca se recortan (E-05). */
export const hasDueDate = ({ kind }: Pick<PlanLine, 'kind'>) => kind === 'pago' || kind === 'tarjeta';

const total = (lines: PlanLine[]) => lines.reduce((sum, { amount }) => sum + amount, 0);
const slack = ({ available, lines }: WorkPeriod) => available - total(lines);

/** Mayor faltante del periodo y los pagos que lo causan, respetando cuándo llega cada ingreso. */
function findDeficit(work: WorkPeriod, today: string, balance: number) {
  const payments = work.lines
    .filter((line) => hasDueDate(line) && line.amount > 0)
    .sort((a, b) => a.due!.localeCompare(b.due!));
  let worst = { amount: Math.max(0, -slack(work)), payments };

  let used = 0;
  payments.forEach((payment, i) => {
    used += payment.amount;
    // Lo que vence después del periodo solo necesita estar al final.
    if (payment.due! > work.period.end) return;
    const arrived = work.period.incomes
      .filter(({ date }) => date < payment.due! && (!work.isCurrent || date > today))
      .reduce((sum, { amount }) => sum + amount, 0);
    const missing = used - arrived - (work.isCurrent ? balance : 0);
    if (missing > worst.amount) worst = { amount: missing, payments: payments.slice(0, i + 1) };
  });
  return worst;
}

export function buildPlan(input: PlanInput): PlanPeriod[] {
  const { today, balance, periods, payments, living, savings } = input;
  const current = periods.findLastIndex(({ start }) => start <= today);
  if (current < 0) return [];

  const works: WorkPeriod[] = periods.slice(current, current + SIMULATED).map((period, i) => ({
    period,
    isCurrent: i === 0,
    available:
      (i === 0 ? balance : 0) +
      period.incomes.filter(({ date }) => i > 0 || date > today).reduce((sum, { amount }) => sum + amount, 0),
    lines: [],
  }));

  /** Dinero de periodos anteriores que ya tenía destino al empezar el actual. */
  let carried = 0;
  /** Lo que cada ingreso debía cubrir según el plan, sin contar imprevistos. */
  const planned = periods.map((period, i) => ({
    income: period.incomes.reduce((sum, { amount }) => sum + amount, 0),
    committed: living.reduce((sum, item) => sum + livingShare(item, period), 0),
    i,
  }));
  for (const { due, paidOn, amount, frequency } of input.paid) {
    const spread = frequency !== null && frequency in SPREAD_MONTHS;
    const target = periods.findLastIndex(({ start }) => start < due);
    if (!spread && target >= 0) planned[target].committed += amount;
    if (paidOn >= periods[current].start && (spread || target < current)) carried += amount;
  }

  // Pagos (R-01, R-02 y R-08).
  for (const payment of payments) {
    let debtLeft = payment.debtLeft ?? Infinity;
    for (const due of payment.dates) {
      const amount = Math.min(payment.amount, debtLeft);
      if (amount <= 0) break;
      debtLeft -= amount;
      const byWork = new Map<number, number>();
      let earlier = 0;
      for (const [index, part] of allocatePayment(payment, due, amount, periods)) {
        planned[index].committed += part;
        if (index < current) {
          carried += part;
          earlier += part;
        }
        const i = Math.max(index - current, 0);
        byWork.set(i, (byWork.get(i) ?? 0) + part);
      }
      for (const [i, part] of byWork) {
        if (part <= 0) continue;
        works[i]?.lines.push({
          kind: 'pago',
          id: payment.id,
          name: payment.name,
          due,
          amount: part,
          earlier: i === 0 ? earlier : 0,
          total: amount,
          isTreat: false,
          pinned: payment.setAsideBefore !== null && !SPREAD_MONTHS[payment.frequency],
        });
      }
    }
  }

  // Tarjetas: lo comprado se aparta desde el día de la compra (T-02). Lo que ya se debía al
  // crearla se cubre como cualquier pago, con el último ingreso antes de su fecha (T-07).
  for (const card of input.cards) {
    const target = Math.max(periods.findLastIndex(({ start }) => start < card.initialDue), 0);
    const start = periods[current].start;
    const before = card.owedBefore(start);
    carried += before.purchases;
    if (target < current && card.createdOn < start) carried += before.initial;

    let initialLeft = card.initialLeft;
    for (const { due, amount } of card.dues) {
      const initial = Math.min(initialLeft, amount);
      initialLeft -= initial;
      const byWork = new Map([[0, amount - initial]]);
      const i = Math.max(target - current, 0);
      byWork.set(i, (byWork.get(i) ?? 0) + initial);
      for (const [index, part] of byWork) {
        if (part > 0) works[index]?.lines.push({ ...baseLine('tarjeta', card), due, amount: part, total: amount });
      }
    }
  }

  // Dinero para vivir (R-03).
  for (const work of works) {
    for (const item of living) {
      const share = livingShare(item, work.period);
      const from = max(work.period.start, item.createdOn);
      const left = work.isCurrent ? Math.max(0, share - input.spentOn(item.id, from, today)) : share;
      if (left > 0) {
        work.lines.push({ ...baseLine('vivir', item), amount: left, total: left, isTreat: item.isTreat });
      }
    }
  }

  // Ahorro (R-04). Lo que no se ha traspasado sigue apartado, aunque cambie el mes (V-04).
  const currentMonth = monthIndex(periods[current].start);
  const lastMonth = monthIndex(works[works.length - 1].period.start);
  for (const saving of savings) {
    const firstMonth = firstSavingMonth(saving, periods);
    const assigned = new Map<number, number>();
    let past = Math.max(0, currentMonth - firstMonth) * saving.monthly;
    for (let month = Math.max(firstMonth, currentMonth); month <= lastMonth; month++) {
      for (const [i, amount] of placeSaving(saving, month, planned, periods)) {
        if (i < current) past += amount;
        else assigned.set(i, amount);
      }
    }

    const monthStart = `${monthName(firstMonth)}-01`;
    let saved = input.savedSince(saving.id, monthStart);
    const savedBefore = saved - input.savedSince(saving.id, max(monthStart, periods[current].start));
    carried += Math.max(0, past - savedBefore);
    assigned.set(current, (assigned.get(current) ?? 0) + past);

    for (const [i, goal] of [...assigned].sort(([x], [y]) => x - y)) {
      const amount = Math.max(0, goal - saved);
      saved = Math.max(0, saved - goal);
      if (amount > 0) works[i - current]?.lines.push({ ...baseLine('ahorro', saving), amount, total: amount });
    }
  }

  const shown = works.slice(0, SHOWN);
  const cutOrder: ((line: PlanLine) => boolean)[] = [
    (line) => line.kind === 'vivir' && line.isTreat,
    (line) => line.kind === 'ahorro',
  ];
  if (input.cutFirst === 'ahorro') cutOrder.reverse();

  /** Lo que se puede apartar antes: el pago más grande o, si no hay pagos, lo esencial para vivir. */
  function movable(work: WorkPeriod): PlanLine | undefined {
    const { payments: causes } = findDeficit(work, today, balance);
    const options =
      causes.length > 0
        ? causes.filter(({ pinned }) => !pinned)
        : work.lines.filter(({ kind, isTreat, amount }) => kind === 'vivir' && !isTreat && amount > 0);
    return options.sort((a, b) => b.amount - a.amount)[0];
  }

  /** R-05: aparta parte de ese monto en periodos anteriores con dinero libre. */
  function moveEarlier(i: number) {
    for (let guard = 0; guard < 200; guard++) {
      const deficit = findDeficit(shown[i], today, balance);
      if (deficit.amount <= 0) return;
      const line = movable(shown[i]);
      let j = i - 1;
      while (j >= 0 && slack(shown[j]) <= 0) j--;
      if (!line || j < 0) return;
      const amount = Math.min(deficit.amount, line.amount, slack(shown[j]));
      line.amount -= amount;
      const due = line.due ?? shown[i].period.start;
      const existing = shown[j].lines.find((other) => other.id === line.id && other.due === due);
      if (existing) existing.amount += amount;
      else shown[j].lines.push({ ...line, due, amount });
    }
  }

  const plan = shown.map((work, i): PlanPeriod => {
    moveEarlier(i);
    // R-06: recorta gustos y ahorro, primero en este periodo y luego en los anteriores.
    for (const canCut of cutOrder) {
      for (let j = i; j >= 0; j--) {
        for (const line of shown[j].lines.filter(canCut)) {
          const missing = findDeficit(work, today, balance).amount;
          if (missing <= 0) break;
          // Recortar un periodo que ya tenía faltante propio no libera dinero para este.
          if (j < i && (slack(shown[j]) < 0 || !movable(work))) continue;
          // El recorte del propio periodo solo ayuda al faltante total, no al de fechas.
          const useful = j === i ? Math.max(0, -slack(work)) : missing;
          line.amount -= Math.min(line.amount, useful);
          if (j < i) moveEarlier(i);
        }
      }
    }

    const deficit = findDeficit(work, today, balance);
    const atRisk: PlanPeriod['atRisk'] = [];
    let missing = deficit.amount;
    for (const line of [...deficit.payments].reverse()) {
      if (missing <= 0) break;
      const part = Math.min(missing, line.amount);
      atRisk.push({ name: line.name, due: line.due!, missing: part });
      missing -= part;
    }
    if (missing > 0) atRisk.push({ name: 'Dinero para vivir', due: work.period.start, missing });

    return {
      start: work.period.start,
      end: work.period.end,
      isCurrent: work.isCurrent,
      incomes: work.period.incomes.filter(({ date }) => !work.isCurrent || date > today),
      sources: work.period.incomes,
      available: work.available,
      lines: work.lines,
      leftover: 0,
      cushion: 0,
      atRisk,
      pinnedProblem: deficit.amount > 0 && work.lines.some(({ pinned }) => pinned),
    };
  });

  // Se calcula al final: un periodo posterior pudo tomar dinero de uno anterior.
  const opening = periods[current].isInitial ? 0 : balance - input.netSince(periods[current].start) - carried;
  return plan.map((period, i) => {
    const free = Math.max(0, slack(shown[i]));
    // Los imprevistos usan primero el sobrante (E-01) y después el colchón (E-02).
    const cushion = i === 0 ? Math.min(free, Math.max(0, opening)) : 0;
    return {
    ...period,
    leftover: free - cushion,
    cushion,
    lines: shown[i].lines
      .filter((line) => line.amount > 0 || !hasDueDate(line))
      .sort((a, b) => (a.due ?? '9').localeCompare(b.due ?? '9')),
    };
  });
}

type PlannedIncome = { income: number; committed: number; i: number };

/** Primer mes de un ahorro (número de mes): el actual solo cuenta si se creó en su primer periodo. */
export function firstSavingMonth({ createdOn }: SavingInput, periods: Period[]): number {
  let i = Math.max(periods.findLastIndex(({ start }) => start <= createdOn), 0);
  if (periods[i].isInitial && i + 1 < periods.length) i++;
  return monthIndex(periods[i].start) + (periods[i].indexInMonth > 0 ? 1 : 0);
}

/** Decide de qué ingresos del mes sale un ahorro: índice de periodo -> centavos. */
function placeSaving(saving: SavingInput, month: number, planned: PlannedIncome[], periods: Period[]) {
  const options = planned
    .filter(({ i }) => !periods[i].isInitial && monthIndex(periods[i].start) === month)
    .map(({ income, committed, i }) => ({ i, free: Math.max(0, income - committed) }));
  const parts = new Map<number, number>();
  if (options.length === 0) return parts;

  if (saving.evenly) {
    options.forEach(({ i }, n) => {
      const share = (k: number) => Math.round((saving.monthly * k) / options.length);
      parts.set(i, share(n + 1) - share(n));
    });
  } else {
    options.sort((a, b) => b.free - a.free);
    let left = saving.monthly;
    for (const { i, free } of options) {
      parts.set(i, Math.min(left, free));
      left -= Math.min(left, free);
    }
    // Lo que no cabe queda en el más holgado y se resuelve como faltante.
    parts.set(options[0].i, (parts.get(options[0].i) ?? 0) + left);
  }
  // Varios ahorros no deben contar con el mismo dinero libre.
  for (const [i, amount] of parts) planned[i].committed += amount;
  return parts;
}

function baseLine(kind: Exclude<PlanLine['kind'], 'pago'>, { id, name }: { id: string; name: string }) {
  return { kind, id, name, due: null, earlier: 0, isTreat: false, pinned: false };
}
