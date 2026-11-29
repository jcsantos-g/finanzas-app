
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import type { Movimiento, TipoMovimiento } from '@/types/database';

import { listTransactions } from '../service';

type State = {
  transactions: Movimiento[];
  loading: boolean;
  error: string | null;
};

function getErrorMessage(error: unknown): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message;
  }

  return 'No se pudieron cargar los movimientos.';
}

export function useTransactions(tipo: TipoMovimiento) {
  const [state, setState] = useState<State>({
    transactions: [],
    loading: true,
    error: null,
  });

  const reload = useCallback(async () => {
    setState((current) => ({
      ...current,
      loading: true,
      error: null,
    }));

    try {
      const transactions = await listTransactions({ tipo });

      setState({
        transactions,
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
  }, [tipo]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return {
    ...state,
    reload,
  };
}
