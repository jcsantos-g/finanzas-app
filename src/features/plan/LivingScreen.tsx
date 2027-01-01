import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Button, EmptyState, ErrorState, ListGroup, ListItem, LoadingState, ScreenContainer } from '@/components/ui';
import { useFocusLoad } from '@/hooks/use-focus-load';
import { formatCurrency } from '@/lib/formatters';

import { listLiving } from './service';

/** Dinero para vivir, por categoría. */
export function LivingScreen() {
  const router = useRouter();
  const { data, loading, error, reload } = useFocusLoad(listLiving, 'No se pudo cargar la lista.');
  return (
    <ScreenContainer scroll>
      <Button label="Agregar dinero para vivir" icon="plus" onPress={() => router.push('/living-form')} />
      {error ? <ErrorState message={error} onRetry={() => void reload()} /> : null}
      {loading && !data ? <LoadingState message="Cargando..." /> : null}
      {data?.length === 0 ? (
        <EmptyState message="Define cuánto gastas al mes en comida, transporte o gustos." />
      ) : null}
      {data && data.length > 0 ? <ThemedText type="heading">Al mes</ThemedText> : null}
      <ListGroup>
        {(data ?? []).map((item) => (
          <ListItem
            key={item.id}
            title={item.nombre}
            subtitle={item.es_gusto ? 'Gusto' : 'Esencial'}
            rightText={formatCurrency(item.monto_mensual)}
            onPress={() => router.push({ pathname: '/living-form', params: { id: item.id } })}
          />
        ))}
      </ListGroup>
    </ScreenContainer>
  );
}
