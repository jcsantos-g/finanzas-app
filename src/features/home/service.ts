import { refreshAlerts } from '@/features/alerts/service';
import { listRecentAutomatic, listSchedules, loadPlan } from '@/features/plan/service';

/** Todo lo que muestra Inicio. */
export async function loadHome() {
  const [plan, payments, incomes, automaticIncomes, automaticExpenses] = await Promise.all([
    loadPlan(),
    listSchedules('gasto'),
    listSchedules('ingreso'),
    listRecentAutomatic('ingreso'),
    listRecentAutomatic('gasto'),
  ]);
  const current = plan.periods.at(0);
  // Los avisos del teléfono se actualizan aparte: si fallan, Inicio se muestra igual.
  void refreshAlerts(plan).catch(() => {});
  return {
    plan,
    current,
    nextIncome: plan.periods.flatMap(({ incomes: dates }) => dates).at(0),
    /** Pagos de este periodo, con los vencidos primero. */
    payments: payments.filter(({ activo, proxima_fecha }) => activo && current && proxima_fecha <= current.end),
    /** Estados de cuenta por pagar en este periodo. */
    cards: plan.cards.filter(({ statement }) => statement && (!current || statement.due <= current.end)),
    automatic: [...automaticIncomes, ...automaticExpenses].sort((a, b) => b.fecha.localeCompare(a.fecha)),
    setup: { incomes: incomes.length > 0, payments: payments.length > 0, living: plan.living.length > 0 },
  };
}
