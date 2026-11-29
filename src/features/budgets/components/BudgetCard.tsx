import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card, CategoryIcon, ProgressBar } from '@/components/ui';
import { Palette } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/lib/formatters';
import type { Categoria } from '@/types/database';

import type { BudgetOverview } from '../calculations';

type Props = {
  overview: BudgetOverview;
  category: Categoria | undefined;
  onPress: () => void;
};

export function BudgetCard({ overview, category, onPress }: Props) {
  const theme = useTheme();
  const { budget, spent, remaining } = overview;
  const exceeded = remaining < 0;
  const title = budget.categoria_id === null ? 'Presupuesto general' : (category?.nombre ?? 'Categoría no disponible');

  return (
    <Card onPress={onPress}>
      <View style={styles.header}>
        <View style={styles.title}>
          {category ? <CategoryIcon clave={category.icono} size={22} color={theme.text} /> : null}
          <ThemedText type="smallBold">{title}</ThemedText>
        </View>
        <ThemedText type="smallBold">{formatCurrency(budget.monto_limite)}</ThemedText>
      </View>
      <ProgressBar value={spent} max={budget.monto_limite} />
      <View style={styles.footer}>
        <ThemedText type="small" themeColor="textSecondary">
          Usado {formatCurrency(spent)}
        </ThemedText>
        <ThemedText type="smallBold" style={exceeded ? { color: Palette.danger } : undefined}>
          {exceeded ? `Excedido ${formatCurrency(-remaining)}` : `Restante ${formatCurrency(remaining)}`}
        </ThemedText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  footer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
});
