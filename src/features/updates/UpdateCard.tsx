import { useUpdates } from 'expo-updates';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorState } from '@/components/ui';
import { getErrorMessage } from '@/lib/errors';

import { applyUpdate, downloadUpdate } from './service';

/** Avisa cuando ya se descargó una versión nueva. Si no se toca, se aplica al volver a abrir la app. */
export function UpdateCard() {
  const { isUpdatePending } = useUpdates();
  const [restarting, setRestarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Al abrir la app ya se busca sola; esto cubre a quien la deja abierta en segundo plano.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      // Sin conexión no pasa nada: se intenta la próxima vez.
      if (state === 'active') void downloadUpdate().catch(() => {});
    });
    return () => subscription.remove();
  }, []);

  async function restart() {
    setRestarting(true);
    setError(null);
    try {
      await applyUpdate();
    } catch (e) {
      setError(getErrorMessage(e, 'No se pudo reiniciar. Cierra la app y vuelve a abrirla.'));
      setRestarting(false);
    }
  }

  if (!isUpdatePending) return null;
  return (
    <Card>
      <ThemedText type="heading">Hay una versión nueva</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Ya se descargó. Tus datos no cambian.
      </ThemedText>
      {error ? <ErrorState message={error} /> : null}
      <Button label="Actualizar ahora" loading={restarting} onPress={() => void restart()} />
    </Card>
  );
}
