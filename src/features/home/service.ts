import { hasSetBalances, listAccounts } from '@/features/accounts/service';
import { refreshAlerts } from '@/features/alerts/service';
import { listRecentAutomatic, listSchedules, loadPlan, pendingOf } from '@/features/plan/service';
import { hasSavedCurrency } from '@/features/settings/service';
import { todayIso } from '@/lib/dates';

/** Todo lo que muestra Inicio. */
export async function loadHome() {
  const today = todayIso();
  const [plan, payments, incomes, automaticIncomes, automaticExpenses, accounts, currency] = await Promise.all([
    loadPlan(),
    listSchedules('gasto'),
    listSchedules('ingreso'),
    listRecentAutomatic('ingreso'),
    listRecentAutomatic('gasto'),
    listAccounts(),
    hasSavedCurrency(),
  ]);
  const current = plan.periods.at(0);
  // Los avisos del teléfono se actualizan aparte: si fallan, Inicio se muestra igual.
  void refreshAlerts(plan).catch(() => {});
  return {
    plan,
    accounts,
    current,
    nextIncome: plan.periods.flatMap(({ incomes: dates }) => dates).at(0),
    /** Ingresos y pagos cuya fecha ya llegó. */
    pending: pendingOf([...incomes, ...payments]),
    /** Lo que falta pagar en este periodo. */
    payments: payments.filter(
      ({ activo, proxima_fecha }) => activo && current && proxima_fecha > today && proxima_fecha <= current.end,
    ),
    /** Estados de cuenta por pagar en este periodo. */
    cards: plan.cards.filter(({ statement }) => statement && (!current || statement.due <= current.end)),
    automatic: [...automaticIncomes, ...automaticExpenses].sort((a, b) => b.fecha.localeCompare(a.fecha)),
    setup: {
      currency,
      accounts: hasSetBalances(accounts),
      incomes: incomes.length > 0,
      payments: payments.length > 0,
      living: plan.living.length > 0,
      onlyAccountId: accounts.length === 1 ? accounts[0].id : null,
    },
  };
}
