import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

export type DayCell = {
  day: number;
  /** Lo lee el lector de pantalla. */
  label: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
};

/** Días en filas de 7. Base de DatePickerField y MonthDayPicker; null deja el espacio vacío. */
export function DayGrid({ cells }: { cells: (DayCell | null)[] }) {
  const theme = useTheme();
  const rows = Array.from({ length: Math.ceil(cells.length / 7) }, (_, row) =>
    Array.from({ length: 7 }, (_, column) => cells[row * 7 + column] ?? null),
  );
  return (
    <View>
      {rows.map((row, i) => (
        <View key={i} style={styles.row}>
          {row.map((cell, j) =>
            cell ? (
              <Pressable
                key={j}
                accessibilityRole="button"
                accessibilityLabel={cell.label}
                accessibilityState={{ selected: cell.selected, disabled: cell.disabled }}
                disabled={cell.disabled}
                onPress={cell.onPress}
                style={({ pressed }) => [styles.cell, { opacity: cell.disabled ? 0.35 : pressed ? 0.6 : 1 }]}>
                <View style={[styles.day, cell.selected && { backgroundColor: theme.primary }]}>
                  <ThemedText themeColor={cell.selected ? 'onAccent' : 'text'}>{cell.day}</ThemedText>
                </View>
              </Pressable>
            ) : (
              <View key={j} style={styles.cell} />
            ),
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  cell: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  day: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
});
