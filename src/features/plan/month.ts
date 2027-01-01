import { addMonths, daysInMonth, monthOf, monthRange, monthsBetween, type Month } from '@/lib/dates';
import type { Frecuencia } from '@/types/database';

import { firstSavingMonth, SPREAD_MONTHS, type PlanInput, type PlanPeriod } from './allocation';

/** Resumen de un mes del calendario (R-11): lo fijo y planeado, en CENTAVOS. */
export type MonthSummary = {
  month: Month;
  income: number;
  payments: number;
  living: number;
  savings: number;
  /** Lo que sobra; negativo si falta. */
  left: number;
  /** El plan marca algo en riesgo. null si el reparto no llega hasta el fin del mes. */
  atRisk: boolean | null;
};

/** Ingresos fijos por su fecha programada: recibidos, por confirmar y por llegar. */
export type FixedIncome = { date: string; amount: number };

const sum = <T>(items: T[], value: (item: T) => number) => items.reduce((total, item) => total + value(item), 0);

/** Parte de un pago que toca a un mes. Uno anual cuenta poco a poco hasta su fecha (R-02). */
function shareIn(month: Month, due: string, amount: number, frequency: Frecuencia | null, createdOn?: string) {
  const left = monthsBetween(month, monthOf(due));
  const cycle = (frequency && SPREAD_MONTHS[frequency]) ?? 1;
  const known = createdOn ? monthsBetween(monthOf(createdOn), monthOf(due)) + 1 : cycle;
  const count = Math.max(1, Math.min(cycle, known));
  return left >= 0 && left < count ? Math.round(amount / count) : 0;
}

function summarize(month: Month, input: PlanInput, incomes: FixedIncome[], periods: PlanPeriod[]): MonthSummary {
  const { start, end } = monthRange(month.year, month.month);
  const isCurrent = input.today >= start && input.today <= end;
  const inMonth = (date: string) => date >= start && date <= end;
  /** Lo vencido de meses anteriores se debe pagar en el actual. */
  const dueNow = (date: string) => (isCurrent && date < start ? start : date);

  let payments = sum(input.paid, ({ due, paidOn, amount, frequency, createdOn }) =>
    frequency && SPREAD_MONTHS[frequency]
      ? shareIn(month, due, amount, frequency, createdOn)
      : inMonth(paidOn > due ? paidOn : due)
        ? amount
        : 0,
  );
  for (const payment of input.payments) {
    let debtLeft = payment.debtLeft ?? Infinity;
    for (const due of payment.dates) {
      const amount = Math.min(payment.amount, debtLeft);
      if (amount <= 0) break;
      debtLeft -= amount;
      payments += SPREAD_MONTHS[payment.frequency]
        ? shareIn(month, due, amount, payment.frequency, payment.createdOn)
        : inMonth(dueNow(due))
          ? amount
          : 0;
    }
  }
  // De una tarjeta solo se suma lo que ya se debía al crearla (T-07): cada compra nueva ya
  // cuenta como pago o dinero para vivir.
  for (const card of input.cards) {
    if (inMonth(dueNow(card.initialDue))) payments += isCurrent ? card.owedBefore(start).initial : card.initialLeft;
  }

  const days = daysInMonth(month.year, month.month);
  const living = sum(input.living, ({ monthly, createdOn }) => {
    if (createdOn > end) return 0;
    const from = createdOn > start ? Number(createdOn.slice(8)) : 1;
    return Math.round((monthly * (days - from + 1)) / days);
  });
  const index = month.year * 12 + month.month - 1;
  const savings = sum(input.savings, (saving) =>
    firstSavingMonth(saving, input.periods) <= index ? saving.monthly : 0,
  );
  const income = sum(
    incomes.filter(({ date }) => inMonth(date)),
    ({ amount }) => amount,
  );

  const risky = periods.some(({ atRisk }) => atRisk.some(({ due }) => inMonth(dueNow(due))));
  const covered = (periods.at(-1)?.end ?? '') >= end;
  return {
    month,
    income,
    payments,
    living,
    savings,
    left: income - payments - living - savings,
    atRisk: risky || (covered ? false : null),
  };
}

/** Mes actual y siguiente. Vacío si todavía no hay ingresos fijos. */
export function summarizeMonths(input: PlanInput, incomes: FixedIncome[], periods: PlanPeriod[]): MonthSummary[] {
  if (input.periods.length === 0) return [];
  const current = monthOf(input.today);
  return [current, addMonths(current, 1)].map((month) => summarize(month, input, incomes, periods));
}
