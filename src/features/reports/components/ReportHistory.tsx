import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ListItem } from '@/components/ui';
import { Palette } from '@/constants/theme';
import { formatCurrency, formatDate } from '@/lib/formatters';

import type { HistoryEntry } from '../service';

/** Historial de movimientos reales del período, del más reciente al más antiguo. */
export function ReportHistory({ entries }: { entries: HistoryEntry[] }) {
  if (entries.length === 0) return null;

  return (
    <View style={styles.section}>
      <ThemedText type="default" style={styles.title}>
        Historial del período
      </ThemedText>
      {entries.map(({ movimiento, nombreCategoria }) => {
        const isIncome = movimiento.tipo === 'ingreso';
        return (
          <ListItem
            key={movimiento.id}
            title={nombreCategoria}
            subtitle={[isIncome ? 'Ingreso' : 'Gasto', formatDate(movimiento.fecha), movimiento.descripcion]
              .filter(Boolean)
              .join(' · ')}
            rightText={formatCurrency(movimiento.monto)}
            rightColor={isIncome ? Palette.success : Palette.danger}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  title: { fontWeight: '700' },
});
