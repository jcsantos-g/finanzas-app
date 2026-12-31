import { useState } from 'react';

import { ErrorState, OptionSelector } from '@/components/ui';
import { useFocusLoad } from '@/hooks/use-focus-load';
import { getErrorMessage } from '@/lib/errors';

import { getCutOrder, saveCutOrder, type CutOrder } from './service';

const OPTIONS: { value: CutOrder; label: string }[] = [
  { value: 'gustos', label: 'Gustos' },
  { value: 'ahorro', label: 'Ahorro' },
];

/** Qué se recorta primero cuando no alcanza (E-06). */
export function CutOrderSelector() {
  const { data, error: loadError, reload } = useFocusLoad(getCutOrder, 'No se pudo cargar el orden de recorte.');
  const [error, setError] = useState<string | null>(null);

  async function onChange(order: CutOrder) {
    setError(null);
    try {
      await saveCutOrder(order);
      await reload();
    } catch (e) {
      setError(getErrorMessage(e, 'No se pudo guardar el orden de recorte.'));
    }
  }

  if (loadError) return <ErrorState message={loadError} onRetry={() => void reload()} />;
  if (!data) return null;
  return (
    <>
      <OptionSelector
        label="Si falta dinero, recortar primero"
        options={OPTIONS}
        value={data}
        onChange={(order) => void onChange(order)}
      />
      {error ? <ErrorState message={error} /> : null}
    </>
  );
}
