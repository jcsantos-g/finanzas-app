import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { getErrorMessage } from '@/lib/errors';

import { buildBudgetOverview, spentForBudget, type BudgetOverview } from '../calculations';
import { listBudgets, listExpenseTotalsByCategory } from '../service';

type State = {
  /** Mes al que pertenecen los datos cargados. */
  month: string;
  overviews: BudgetOverview[];
  loading: boolean;
  error: string | null;
};

export function useBudgets(month: string) {
  const [state, setState] = useState<State>({ month, overviews: [], loading: true, error: null });
  // Descarta respuestas atrasadas al cambiar de mes rápidamente.
  const requestIdRef = useRef(0);

  const reload = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setState((current) => ({ ...current, loading: true, error: null }));

    try {
      const [budgets, totals] = await Promise.all([listBudgets(month), listExpenseTotalsByCategory(month)]);
      if (requestId !== requestIdRef.current) return;

      const overviews = budgets.map((budget) => buildBudgetOverview(budget, spentForBudget(budget, totals)));
      setState({ month, overviews, loading: false, error: null });
    } catch (error) {
      if (requestId !== requestIdRef.current) return;
      setState({
        month,
        overviews: [],
        loading: false,
        error: getErrorMessage(error, 'No se pudieron cargar los presupuestos.'),
      });
    }
  }, [month]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const stale = state.month !== month;
  return {
    overviews: stale ? [] : state.overviews,
    loading: state.loading || stale,
    error: stale ? null : state.error,
    reload,
  };
}
