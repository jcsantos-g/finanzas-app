import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { toggleMonthDay } from '@/lib/dates';
import { formatMonthDays } from '@/lib/formatters';

import { DayGrid } from './DayGrid';
import { Icon } from './Icon';

type Props = {
  label: string;
  /** Días del 1 al 31, en orden. */
  value: number[];
  onChange: (days: number[]) => void;
};

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

/** Uno o varios días del mes. Empieza abierto si falta elegir. */
export function MonthDayPicker({ label, value, onChange }: Props) {
  const theme = useTheme();
  const [open, setOpen] = useState(value.length === 0);
  return (
    <View style={styles.wrapper}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <View style={[styles.box, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen(!open)}
          style={styles.header}>
          <ThemedText themeColor={value.length > 0 ? 'text' : 'textSecondary'} style={styles.value}>
            {value.length > 0 ? formatMonthDays(value) : 'Toca uno o varios días'}
          </ThemedText>
          <Icon name={open ? 'chevron-up' : 'chevron-down'} size={22} color={theme.textSecondary} />
        </Pressable>
        {open ? (
          <DayGrid
            cells={DAYS.map((day) => ({
              day,
              label: `Día ${day}`,
              selected: value.includes(day),
              onPress: () => onChange(toggleMonthDay(value, day)),
            }))}
          />
        ) : null}
      </View>
      {value.some((day) => day > 28) ? (
        <ThemedText type="small" themeColor="textSecondary">
          Si el mes no tiene ese día, se usa el último.
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 8 },
  box: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 8 },
  header: { minHeight: 48, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6 },
  value: { flex: 1, fontWeight: '600' },
});
