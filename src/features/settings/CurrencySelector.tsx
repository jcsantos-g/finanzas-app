import { useState } from 'react';

import { ErrorState, OptionSelector } from '@/components/ui';
import { getErrorMessage } from '@/lib/errors';
import { CURRENCIES, type CurrencyCode } from '@/lib/formatters';

import { useAppData } from './AppDataProvider';

const OPTIONS = (Object.keys(CURRENCIES) as CurrencyCode[]).map((value) => ({
  value,
  label: CURRENCIES[value].label,
}));

/** Cambia el símbolo y el formato; no convierte los montos. */
export function CurrencySelector() {
  const { currency, changeCurrency } = useAppData();
  const [error, setError] = useState<string | null>(null);

  async function onChange(code: CurrencyCode) {
    setError(null);
    try {
      await changeCurrency(code);
    } catch (e) {
      setError(getErrorMessage(e, 'No se pudo guardar la moneda.'));
    }
  }

  return (
    <>
      <OptionSelector label="Moneda" options={OPTIONS} value={currency} onChange={(code) => void onChange(code)} />
      {error ? <ErrorState message={error} /> : null}
    </>
  );
}
