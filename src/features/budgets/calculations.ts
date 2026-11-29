import type { Presupuesto } from '@/types/database';

export type BudgetOverview = {
  budget: Presupuesto;
  spent: number;
  remaining: number;
  percentage: number;
};

/** Los montos se suman y restan en centavos para evitar errores de decimales (0.1 + 0.2). */
const toCents = (amount: number) => Math.round(amount * 100);

export function sumAmounts(amounts: number[]): number {
  return amounts.reduce((total, amount) => total + toCents(amount), 0) / 100;
}

/** El presupuesto general (sin categoría) considera todos los gastos del mes. */
export function spentForBudget(budget: Presupuesto, totalsByCategory: Map<string, number>): number {
  if (budget.categoria_id === null) return sumAmounts([...totalsByCategory.values()]);
  return totalsByCategory.get(budget.categoria_id) ?? 0;
}

export function monthIso(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}-01`;
}

export function shiftMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const date = new Date(year, monthNumber - 1 + delta, 1);
  return monthIso(date.getFullYear(), date.getMonth() + 1);
}

/** "2026-11-01" -> "Noviembre de 2026" (solo la primera letra en mayúscula). */
export function getMonthLabel(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const label = new Date(year, monthNumber - 1, 1).toLocaleDateString('es-MX', {
    month: 'long',
    year: 'numeric',
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function buildBudgetOverview(budget: Presupuesto, spent: number): BudgetOverview {
  return {
    budget,
    spent,
    remaining: (toCents(budget.monto_limite) - toCents(spent)) / 100,
    percentage: budget.monto_limite > 0 ? (spent / budget.monto_limite) * 100 : 0,
  };
}
