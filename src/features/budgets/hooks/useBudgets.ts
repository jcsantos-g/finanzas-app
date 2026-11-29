import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import type { Presupuesto } from '@/types/database';

import { buildBudgetOverview, type BudgetOverview } from '../calculations';
import { listBudgets, listExpenseTotalsByCategory } from '../service';

type State = {
  budgets: Presupuesto[];
  overviews: BudgetOverview[];
  totalSpent: number;
  loading: boolean;
  error: string | null;
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'No se pudieron cargar los presupuestos.';
}

export function useBudgets(month: string) {
  const [state, setState] = useState<State>({
    budgets: [],
    overviews: [],
    totalSpent: 0,
    loading: true,
    error: null,
  });

  const reload = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: null }));

    try {
      const [budgets, totals] = await Promise.all([
        listBudgets(month),
        listExpenseTotalsByCategory(month),
      ]);

      const overviews = budgets.map((budget) => {
        const spent = budget.categoria_id
          ? totals.get(budget.categoria_id) ?? 0
          : Array.from(totals.values()).reduce((sum, value) => sum + value, 0);
        return buildBudgetOverview(budget, spent);
      });

      const totalSpent = Array.from(totals.values()).reduce(
        (sum, value) => sum + value,
        0,
      );

      setState({
        budgets,
        overviews,
        totalSpent,
        loading: false,
        error: null,
      });
    } catch (error) {
      setState((current) => ({
        ...current,
        loading: false,
        error: getErrorMessage(error),
      }));
    }
  }, [month]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { ...state, reload };
}
