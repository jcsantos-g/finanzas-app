import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, EmptyState, ErrorState, LoadingState, ScreenContainer } from '@/components/ui';
import { MovementList } from '@/features/transactions/components/MovementList';
import { loadMovementRows, WINDOW_DAYS } from '@/features/transactions/service';
import { useFocusLoad } from '@/hooks/use-focus-load';
import { addDays, todayIso } from '@/lib/dates';
import { formatCurrency, formatDate } from '@/lib/formatters';

import { ACCOUNT_TYPE_LABELS } from './labels';

/** Saldo y movimientos de una cuenta. */
export function AccountScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [windows, setWindows] = useState(1);
  const load = useCallback(async () => {
    const from = addDays(todayIso(), -WINDOW_DAYS * windows);
    const { accounts, rows } = await loadMovementRows(from, id);
    const account = accounts.find((item) => item.id === id);
    if (!account) throw new Error('No se encontró la cuenta.');
    return { account, from, rows };
  }, [id, windows]);
  const { data, loading, error, reload } = useFocusLoad(load, 'No se pudo cargar la cuenta.');

  const owes = data?.account.tipo === 'tarjeta' && data.account.saldo < 0;
  return (
    <ScreenContainer scroll>
      {error ? <ErrorState message={error} onRetry={() => void reload()} /> : null}
      {loading && !data ? <LoadingState message="Cargando cuenta..." /> : null}
      {data ? (
        <>
          <Card hero>
            <ThemedText type="small" themeColor="onHeroMuted">
              {`${data.account.nombre} · ${ACCOUNT_TYPE_LABELS[data.account.tipo]}`}
            </ThemedText>
            <ThemedText type="amount" themeColor="onHero" numberOfLines={1} adjustsFontSizeToFit>
              {formatCurrency(owes ? -data.account.saldo : data.account.saldo)}
            </ThemedText>
            {owes ? (
              <ThemedText type="small" themeColor="onHeroMuted">
                Lo que debes hoy
              </ThemedText>
            ) : null}
          </Card>
          <Button
            label="Editar cuenta"
            icon="pencil"
            variant="secondary"
            onPress={() => router.push({ pathname: '/account-form', params: { id } })}
          />
          <ThemedText type="heading">Movimientos</ThemedText>
          <MovementList rows={data.rows} onChanged={reload} />
          {data.rows.length === 0 ? <EmptyState message="No hay movimientos en estas fechas." /> : null}
          <ThemedText type="small" themeColor="textSecondary">
            Mostrando desde el {formatDate(data.from)}.
          </ThemedText>
          <Button
            label="Ver anteriores"
            variant="secondary"
            loading={loading}
            onPress={() => setWindows((current) => current * 2)}
          />
        </>
      ) : null}
    </ScreenContainer>
  );
}
