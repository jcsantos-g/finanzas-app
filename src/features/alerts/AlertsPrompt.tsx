import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorState } from '@/components/ui';
import { useFocusLoad } from '@/hooks/use-focus-load';
import { getErrorMessage } from '@/lib/errors';

import { getAlertsState, setAlertsEnabled } from './service';

/** Pregunta una sola vez si se quieren avisos. Después se cambia en Perfil. */
export function AlertsPrompt() {
  const { data, reload } = useFocusLoad(getAlertsState, 'No se pudo leer el estado de los avisos.');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function choose(enabled: boolean) {
    setSaving(true);
    setError(null);
    try {
      await setAlertsEnabled(enabled);
    } catch (e) {
      setError(getErrorMessage(e, 'No se pudieron activar los avisos.'));
    }
    await reload();
    setSaving(false);
  }

  if (error) return <ErrorState message={error} />;
  if (data !== 'new') return null;
  return (
    <Card>
      <ThemedText type="heading">¿Quieres avisos en este teléfono?</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Cuando llegue un ingreso, un día antes de cada pago y si algo está en riesgo.
      </ThemedText>
      <View style={styles.actions}>
        <Button label="Activar avisos" loading={saving} onPress={() => void choose(true)} />
        <Button label="Ahora no" variant="secondary" disabled={saving} onPress={() => void choose(false)} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
});
