import { useCallback, useEffect, useRef, useState } from 'react';

import { getErrorMessage } from '@/lib/errors';

import { getMonthlyReport, type MonthlyReport } from './service';

type State = {
  report: MonthlyReport | null;
  loading: boolean;
  error: string | null;
};

export function useReports(year: number, month: number) {
  const [state, setState] = useState<State>({
    report: null,
    loading: true,
    error: null,
  });
  const requestIdRef = useRef(0);

  const reload = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setState({ report: null, loading: true, error: null });

    try {
      const report = await getMonthlyReport(year, month);
      if (requestId === requestIdRef.current) {
        setState({ report, loading: false, error: null });
      }
    } catch (error: unknown) {
      if (requestId === requestIdRef.current) {
        setState({ report: null, loading: false, error: getErrorMessage(error, 'No se pudo cargar el reporte.') });
      }
    }
  }, [year, month]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial y al cambiar el período
    void reload();
    return () => {
      requestIdRef.current += 1;
    };
  }, [reload]);

  return { ...state, reload };
}
