import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Button, EmptyState, ErrorState, ListGroup, ListItem, LoadingState, ScreenContainer } from '@/components/ui';
import { listAccounts } from '@/features/accounts/service';
import { useFocusLoad } from '@/hooks/use-focus-load';
import { formatCurrency } from '@/lib/formatters';

import { listSavings } from './service';

async function loadSavings() {
  const [savings, accounts] = await Promise.all([listSavings(), listAccounts()]);
  return { savings, accountNames: new Map(accounts.map(({ id, nombre }) => [id, nombre])) };
}

/** Ahorros del plan y la cuenta donde se guarda cada uno. */
export function SavingsScreen() {
  const router = useRouter();
  const { data, loading, error, reload } = useFocusLoad(loadSavings, 'No se pudo cargar la lista.');
  return (
    <ScreenContainer scroll>
      <Button label="Agregar ahorro" icon="plus" onPress={() => router.push('/saving-form')} />
      {error ? <ErrorState message={error} onRetry={() => void reload()} /> : null}
      {loading && !data ? <LoadingState message="Cargando..." /> : null}
      {data?.savings.length === 0 ? (
        <EmptyState message="Define cuánto quieres ahorrar al mes y en qué cuenta lo guardas." />
      ) : null}
      {data && data.savings.length > 0 ? <ThemedText type="heading">Al mes</ThemedText> : null}
      <ListGroup>
        {(data?.savings ?? []).map((item) => (
          <ListItem
            key={item.id}
            title={item.nombre}
            subtitle={`Se guarda en ${data?.accountNames.get(item.cuenta_destino_id) ?? 'tu cuenta de ahorro'}`}
            rightText={formatCurrency(item.monto_mensual)}
            onPress={() => router.push({ pathname: '/saving-form', params: { id: item.id } })}
          />
        ))}
      </ListGroup>
    </ScreenContainer>
  );
}
