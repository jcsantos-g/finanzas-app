import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ListGroup, ListItem } from '@/components/ui';
import { formatCurrency, formatDate } from '@/lib/formatters';
import type { Movimiento } from '@/types/database';

/** Lo que la app registró sola esta semana, para corregirlo si cambió (I-02 y P-10). */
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
