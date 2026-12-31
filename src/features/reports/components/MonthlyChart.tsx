import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import type { Month } from '@/lib/dates';
import { formatCurrency, formatMonth } from '@/lib/formatters';

type Props = {
  months: (Month & { total: number })[];
  selected: Month;
  onSelect: (month: Month) => void;
};

const HEIGHT = 120;

/** Gasto de cada mes en columnas. Resalta el mes elegido y permite cambiarlo con un toque. */
export function MonthlyChart({ months, selected, onSelect }: Props) {
  const theme = useTheme();
  const max = Math.max(...months.map(({ total }) => total));

  return (
    <View style={styles.chart}>
      {months.map(({ year, month, total }) => {
        const active = year === selected.year && month === selected.month;
        return (
          <Pressable
            key={`${year}-${month}`}
            accessibilityRole="button"
            accessibilityLabel={`${formatMonth({ year, month })}: ${formatCurrency(total)}`}
            accessibilityState={{ selected: active }}
            onPress={() => onSelect({ year, month })}
            style={styles.column}>
            <View style={[styles.plot, { borderBottomColor: theme.border }]}>
              <View
                style={[
                  styles.bar,
                  {
                    height: max > 0 ? Math.max((total / max) * HEIGHT, total > 0 ? 3 : 0) : 0,
                    backgroundColor: active ? theme.primary : theme.textSecondary,
                    opacity: active ? 1 : 0.45,
                  },
                ]}
              />
            </View>
            <ThemedText type={active ? 'smallBold' : 'small'} themeColor={active ? 'text' : 'textSecondary'}>
              {formatMonth({ year, month }, 'short')}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { flexDirection: 'row', marginTop: 12 },
  column: { flex: 1, alignItems: 'center', gap: 6 },
  plot: {
    height: HEIGHT + 1,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'flex-end',
    borderBottomWidth: 1,
  },
  bar: { width: 24, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
});
