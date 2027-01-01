import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ListGroup, ListItem } from '@/components/ui';
import { formatCurrency, formatDate } from '@/lib/formatters';
import type { Movimiento } from '@/types/database';

/** Gastos sin anotar que la app cerró esta semana (V-02), para corregirlos. */
export function AutomaticList({ movements }: { movements: Movimiento[] }) {
  const router = useRouter();
  if (movements.length === 0) return null;
  return (
    <>
      <ThemedText type="heading">Registrados solos esta semana</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Toca uno para corregirlo.
      </ThemedText>
      <ListGroup>
        {movements.map((movement) => (
          <ListItem
            key={movement.id}
            title={movement.descripcion ?? 'Movimiento'}
            subtitle={`${movement.tipo === 'ingreso' ? 'Ingreso' : 'Gasto'} · ${formatDate(movement.fecha)}`}
            rightText={formatCurrency(movement.monto)}
            onPress={() =>
              router.push({ pathname: '/transaction-form', params: { type: movement.tipo, id: movement.id } })
            }
          />
        ))}
      </ListGroup>
    </>
  );
}
