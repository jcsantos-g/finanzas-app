import type { Presupuesto } from '@/types/database';

export type BudgetOverview = {
  budget: Presupuesto;
  spent: number;
  remaining: number;
  percentage: number;
};

export function monthIso(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}-01`;
}

export function shiftMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const date = new Date(year, monthNumber - 1 + delta, 1);
  return monthIso(date.getFullYear(), date.getMonth() + 1);
}

export function getMonthLabel(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(year, monthNumber - 1, 1).toLocaleDateString('es-MX', {
    month: 'long',
    year: 'numeric',
  });
}

export function buildBudgetOverview(
  budget: Presupuesto,
  spent: number,
): BudgetOverview {
  const remaining = budget.monto_limite - spent;
  const percentage = budget.monto_limite > 0
    ? (spent / budget.monto_limite) * 100
    : 0;

  return {
    budget,
    spent,
    remaining,
    percentage,
  };
}
