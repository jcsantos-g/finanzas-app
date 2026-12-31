import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { useDataVersion } from '@/features/settings/AppDataProvider';
import { getErrorMessage } from '@/lib/errors';

/**
 * Carga datos al mostrar la pantalla y cuando la app registra movimientos sola.
 * `loader` debe ser estable: una función de módulo o un useCallback.
 */
export function useFocusLoad<T>(loader: () => Promise<T>, errorMessage: string) {
  const [state, setState] = useState<{ data: T | null; loading: boolean; error: string | null }>({
    data: null,
    loading: true,
    error: null,
  });
  const version = useDataVersion();
  const lastRequest = useRef(0);

  const reload = useCallback(async () => {
    // Si se pide otra cosa antes de terminar, solo cuenta la última respuesta.
    const request = ++lastRequest.current;
    setState((current) => ({ ...current, loading: true, error: null }));
    try {
      const data = await loader();
      if (request === lastRequest.current) setState({ data, loading: false, error: null });
    } catch (error) {
      if (request !== lastRequest.current) return;
      setState((current) => ({ ...current, loading: false, error: getErrorMessage(error, errorMessage) }));
    }
  }, [loader, errorMessage]);

  useFocusEffect(
    useCallback(() => {
      void reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps -- `version` obliga a recargar
    }, [reload, version]),
  );

  return { ...state, reload };
}
