import { useState } from 'react';
import { Linking } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, ErrorState, OptionSelector } from '@/components/ui';
import { useFocusLoad } from '@/hooks/use-focus-load';
import { getErrorMessage } from '@/lib/errors';

import { getAlertsState, setAlertsEnabled } from './service';

/** Activa o desactiva los avisos en este teléfono. */
export function AlertsSelector() {
  const { data, reload } = useFocusLoad(getAlertsState, 'No se pudo leer el estado de los avisos.');
  const [error, setError] = useState<string | null>(null);

  async function onChange(enabled: boolean) {
    setError(null);
    try {
      await setAlertsEnabled(enabled);
    } catch (e) {
      setError(getErrorMessage(e, 'No se pudieron cambiar los avisos.'));
    }
    await reload();
  }

  if (!data || data === 'unsupported') return null;
  return (
    <>
      <OptionSelector
        label="Avisos en este teléfono"
        options={[
          { value: 'si', label: 'Activados' },
          { value: 'no', label: 'Desactivados' },
        ]}
        value={data === 'on' || data === 'blocked' ? 'si' : 'no'}
        onChange={(value) => void onChange(value === 'si')}
      />
      {data === 'blocked' ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            El teléfono no da permiso para mostrarlos.
          </ThemedText>
          <Button label="Abrir ajustes del teléfono" variant="secondary" onPress={() => void Linking.openSettings()} />
        </>
      ) : null}
      {error ? <ErrorState message={error} /> : null}
    </>
  );
}
