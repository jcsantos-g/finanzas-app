import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { iconNameForCategory, ListGroup, ListItem, ProgressBar } from '@/components/ui';
import { isEditableTransaction } from '@/features/transactions/service';
import { formatCurrency, formatDate } from '@/lib/formatters';

import type { CategoryReport } from '../service';

type Props = {
  title: string;
  items: CategoryReport[];
  /** Total de todas las categorías, para el porcentaje. */
  total: number;
  /** Categorías del periodo con que se compara, o null si no hay. */
  previous: CategoryReport[] | null;
};

const keyOf = ({ categoria }: CategoryReport) => categoria?.id ?? 'sin-categoria';

function describe(item: CategoryReport, total: number, previous: CategoryReport[] | null): string {
  const share = Math.round((item.total / total) * 100);
  const text = share === 0 ? 'Menos del 1 %' : `${share} %`;
  if (!previous) return text;
  const before = previous.find((other) => keyOf(other) === keyOf(item))?.total ?? 0;
  const change = Math.round((item.total - before) * 100) / 100;
  if (change === 0) return `${text} · igual que antes`;
  return `${text} · ${formatCurrency(Math.abs(change))} ${change > 0 ? 'más' : 'menos'}`;
}

/** Categorías de mayor a menor. Al tocar una se ven sus movimientos. */
export function CategorySection({ title, items, total, previous }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  if (items.length === 0) return null;

  return (
    <>
      <ThemedText type="heading">{title}</ThemedText>
      <ListGroup>
        {items.map((item) => {
          const key = keyOf(item);
          const isOpen = open === key;
          return (
            <View key={key} style={styles.category}>
              <ListItem
                icon={iconNameForCategory(item.categoria?.icono)}
                title={item.nombreCategoria}
                subtitle={describe(item, total, previous)}
                rightText={formatCurrency(item.total)}
                onPress={() => setOpen(isOpen ? null : key)}
              />
              <ProgressBar value={item.total} max={total} color="primary" />
              {isOpen
                ? item.movimientos.map((movement) => (
                    <ListItem
                      key={movement.id}
                      title={movement.descripcion ?? item.nombreCategoria}
                      subtitle={formatDate(movement.fecha)}
                      rightText={formatCurrency(movement.monto)}
                      onPress={
                        isEditableTransaction(movement)
                          ? () =>
                              router.push({
                                pathname: '/transaction-form',
                                params: { type: movement.tipo, id: movement.id },
                              })
                          : undefined
                      }
                    />
                  ))
                : null}
            </View>
          );
        })}
      </ListGroup>
    </>
  );
}

const styles = StyleSheet.create({
  category: { paddingBottom: 14 },
});
