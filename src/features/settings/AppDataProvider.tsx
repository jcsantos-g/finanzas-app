import { createContext, Fragment, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { LoadingState, ScreenContainer } from '@/components/ui';
import { cancelAlerts, refreshAlerts } from '@/features/alerts/service';
import { closePeriods } from '@/features/plan/service';
import { DEFAULT_CURRENCY, setCurrency, type CurrencyCode } from '@/lib/formatters';

import { getCurrency, saveCurrency } from './service';

type AppData = {
  currency: CurrencyCode;
  changeCurrency: (code: CurrencyCode) => Promise<void>;
  /** Aumenta cuando la app registra movimientos por su cuenta. */
  version: number;
};

const AppDataContext = createContext<AppData>({
  currency: DEFAULT_CURRENCY,
  changeCurrency: async () => {},
  version: 0,
});

/**
 * Prepara la app con sesión iniciada: carga la moneda y cierra los periodos terminados (V-02), al
 * abrir y al volver a primer plano. Los ingresos y pagos los confirma el usuario (I-02, P-03).
 */
export function AppDataProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [currency, setCurrencyState] = useState<CurrencyCode>(DEFAULT_CURRENCY);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;

    // Si algo falla (por ejemplo, sin conexión) se continúa: cada pantalla muestra su propio
    // error y los periodos terminados se cierran la próxima vez, con su fecha correcta.
    void Promise.allSettled([getCurrency(), closePeriods()]).then(([savedCurrency]) => {
      if (!active) return;
      const code = savedCurrency.status === 'fulfilled' ? savedCurrency.value : DEFAULT_CURRENCY;
      setCurrency(code);
      setCurrencyState(code);
      setReady(true);
    });

    const subscription = AppState.addEventListener('change', (state) => {
      // Al salir se reprograman los avisos con lo último que cambió el usuario.
      if (state === 'background') void refreshAlerts().catch(() => {});
      if (state !== 'active') return;
      closePeriods()
        .then((count) => {
          if (active && count > 0) setVersion((current) => current + 1);
        })
        .catch(() => {});
    });

    return () => {
      active = false;
      subscription.remove();
      // Al cerrar sesión, este teléfono deja de avisar sobre esa cuenta.
      void cancelAlerts().catch(() => {});
    };
  }, []);

  const changeCurrency = useCallback(async (code: CurrencyCode) => {
    await saveCurrency(code);
    setCurrency(code);
    setCurrencyState(code);
  }, []);

  if (!ready) {
    return (
      <ScreenContainer>
        <LoadingState message="Preparando tus finanzas..." />
      </ScreenContainer>
    );
  }

  return (
    <AppDataContext.Provider value={{ currency, changeCurrency, version }}>
      {/* Al cambiar la moneda se vuelven a dibujar todas las pantallas con el formato nuevo. */}
      <Fragment key={currency}>{children}</Fragment>
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  return useContext(AppDataContext);
}

export function useDataVersion(): number {
  return useContext(AppDataContext).version;
}
