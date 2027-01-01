import { formatDate } from '@/lib/formatters';

import type { IncomeDate, PlanPeriod } from './allocation';
import type { Schedule } from './schedule';

/** De dónde sale el dinero de un pago, en centavos. */
export type Funding = {
  parts: { label: string; amount: number }[];
  /** Lo que no se alcanza a cubrir. */
  missing: number;
};

const OWN_MONEY = 'lo que ya tienes';

/** "Sueldo del 15 ene y Bono del 18 ene". Sin el año: el plan solo muestra ingresos cercanos. */
export const describeIncomes = (incomes: Pick<IncomeDate, 'name' | 'date'>[]) =>
  incomes.map(({ name, date }) => `${name} del ${formatDate(date, date)}`).join(' y ');

/** Busca en el reparto los ingresos que cubren una fecha de pago. null si no está en el plan. */
export function fundingOf(
  periods: PlanPeriod[],
  { kind, id, due }: { kind: 'pago' | 'tarjeta'; id: string; due: string },
): Funding | null {
  const parts: Funding['parts'] = [];
  let left = 0;
  let missing = 0;
  for (const period of periods) {
    const line = period.lines.find((other) => other.kind === kind && other.id === id && other.due === due);
    if (!line) continue;
    if (parts.length === 0) left = line.total;
    left -= line.amount;
    missing += period.atRisk.find((risk) => risk.name === line.name && risk.due === due)?.missing ?? 0;

    if (line.earlier > 0) parts.push({ label: 'ingresos anteriores', amount: line.earlier });
    const amount = line.amount - line.earlier;
    if (amount <= 0) continue;
    // Un ingreso que llega el día del pago o después no lo cubre (R-01, I-05).
    const sources = period.sources.filter(({ date }) => date < due);
    // Lo comprado con tarjeta se aparta del saldo el día de la compra (T-02).
    const own = sources.length === 0 || (kind === 'tarjeta' && period.isCurrent);
    parts.push({ label: own ? OWN_MONEY : describeIncomes(sources), amount });
  }
  if (parts.length === 0) return null;
  if (left > 0) parts.push({ label: 'ingresos siguientes', amount: left });
  return { parts, missing };
}

export const scheduleFunding = (
  plan: { periods: PlanPeriod[] } | null,
  { id, activo, tipo, proxima_fecha }: Pick<Schedule, 'id' | 'activo' | 'tipo' | 'proxima_fecha'>,
) =>
  plan && activo && tipo === 'gasto' ? fundingOf(plan.periods, { kind: 'pago', id, due: proxima_fecha }) : null;

/** Una línea para la lista; el desglose se ve al abrir el pago. */
export function describeFunding({ parts }: Funding): string {
  return parts.length === 1 ? `Se aparta de ${parts[0].label}` : `Se aparta en ${parts.length} partes`;
}
