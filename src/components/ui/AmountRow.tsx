import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { ThemeColor } from '@/constants/theme';

type Props = {
  label: string;
  /** Monto ya formateado con formatCurrency. */
  value: string;
  strong?: boolean;
  color?: ThemeColor;
};

/** Concepto y monto en una línea, para resúmenes dentro de una tarjeta. */
export function AmountRow({ label, value, strong, color }: Props) {
  return (
    <View style={styles.row}>
      <ThemedText type={strong ? 'smallBold' : 'small'} themeColor={strong ? 'text' : 'textSecondary'} style={styles.label}>
        {label}
      </ThemedText>
      <ThemedText type="smallBold" themeColor={color} style={styles.value}>
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 3 },
  label: { flexShrink: 1 },
  value: { fontVariant: ['tabular-nums'] },
});
