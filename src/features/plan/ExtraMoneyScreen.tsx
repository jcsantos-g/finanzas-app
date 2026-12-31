import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Button, ErrorState, LoadingState, MoneyInput, ScreenContainer } from '@/components/ui';
import { createTransfer } from '@/features/accounts/service';
import { useFocusLoad } from '@/hooks/use-focus-load';
import { todayIso } from '@/lib/dates';
import { getErrorMessage } from '@/lib/errors';
import { formatCurrency } from '@/lib/formatters';
import { isPositiveAmount } from '@/lib/validators';

import { loadExtraMoney, payDebtExtra } from './service';

/** Pregunta qué hacer con el dinero extra que queda libre (E-09). */
export function ExtraMoneyScreen() {
  const router = useRouter();
  const { amount: received } = useLocalSearchParams<{ amount?: string }>();
  const { data, error: loadError, reload } = useFocusLoad(loadExtraMoney, 'No se pudo calcular tu dinero libre.');
  const [edited, setEdited] = useState<number | null | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!data) {
    return (
      <ScreenContainer>
        {loadError ? (
          <ErrorState message={loadError} onRetry={() => void reload()} />
        ) : (
          <LoadingState message="Calculando..." />
        )}
      </ScreenContainer>
    );
  }

  const free = Math.min(Math.round(Number(received ?? 0) * 100), data.free) / 100;
  const amount = edited === undefined ? free : edited;

  async function run(operation: (value: number) => Promise<unknown>) {
    setError(null);
    if (!isPositiveAmount(amount)) return setError('El monto debe ser mayor que cero.');
    if (amount > free) return setError(`Solo tienes libres ${formatCurrency(free)} de este ingreso.`);
    setSaving(true);
    try {
      await operation(amount);
      router.back();
    } catch (e) {
      setError(getErrorMessage(e));
    }
    setSaving(false);
  }

  return (
    <ScreenContainer scroll>
      <ThemedText type="subtitle">Te quedan libres {formatCurrency(free)}</ThemedText>
      <ThemedText themeColor="textSecondary">Tu plan ya está cubierto. ¿Qué quieres hacer con ese dinero?</ThemedText>
      <MoneyInput label="Monto" value={amount} onChange={setEdited} />
      {data.savings.map((goal) => (
        <Button
          key={goal.id}
          label={`Ahorrar en ${goal.nombre}`}
          disabled={saving}
          onPress={() =>
            // Sin vincularlo al ahorro mensual: es un aporte además del planeado.
            void run((monto) =>
              createTransfer({
                cuenta_origen_id: goal.cuenta_origen_id,
                cuenta_destino_id: goal.cuenta_destino_id,
                monto,
                fecha: todayIso(),
              }),
            )
          }
        />
      ))}
      {data.debts.map((debt) => (
        <Button
          key={debt.id}
          label={`Abonar a ${debt.nombre ?? debt.descripcion ?? 'deuda'}`}
          disabled={saving}
          onPress={() => void run((monto) => payDebtExtra(debt, monto))}
        />
      ))}
      <ThemedText type="small" themeColor="textSecondary">
        La app solo lo registra: el dinero lo pasas o lo pagas tú.
      </ThemedText>
      {error ? <ErrorState message={error} /> : null}
      <Button label="Dejarlo libre" variant="secondary" disabled={saving} onPress={() => router.back()} />
    </ScreenContainer>
  );
}
