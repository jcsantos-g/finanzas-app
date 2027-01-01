import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { addDays, addMonths, calendarDays, monthOf, todayIso } from '@/lib/dates';
import { formatDate, formatMonth } from '@/lib/formatters';

import { Chip } from './Chip';
import { DayGrid } from './DayGrid';
import { IconButton } from './IconButton';

type Props = {
  label?: string;
  /** Fecha en formato "YYYY-MM-DD". */
  value: string;
  onChange: (isoDate: string) => void;
  /** Primera fecha que se puede elegir. Si se indica, no muestra los atajos Hoy y Ayer. */
  minDate?: string;
};

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/**
 * Selector de fecha sin dependencias nativas: flechas para cambiar un día, atajos "Hoy" y "Ayer",
 * y un calendario que se abre al tocar la fecha.
 */
export function DatePickerField({ label = 'Fecha', value, onChange, minDate }: Props) {
  const theme = useTheme();
  const today = todayIso();
  const yesterday = addDays(today, -1);
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(monthOf(value));

  function choose(date: string) {
    setOpen(false);
    onChange(date);
  }

  return (
    <View style={styles.wrapper}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <View style={[styles.box, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
        <View style={styles.row}>
          <IconButton
            icon="chevron-left"
            label="Día anterior"
            disabled={minDate !== undefined && value <= minDate}
            onPress={() => choose(addDays(value, -1))}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${formatDate(value)}. ${open ? 'Cerrar' : 'Abrir'} calendario`}
            accessibilityState={{ expanded: open }}
            onPress={() => {
              setMonth(monthOf(value));
              setOpen(!open);
            }}
            style={styles.date}>
            <ThemedText style={styles.dateText}>{formatDate(value)}</ThemedText>
          </Pressable>
          <IconButton icon="chevron-right" label="Día siguiente" onPress={() => choose(addDays(value, 1))} />
        </View>
        {open ? (
          <View style={[styles.calendar, { borderTopColor: theme.border }]}>
            <View style={styles.row}>
              <IconButton icon="chevron-left" label="Mes anterior" onPress={() => setMonth(addMonths(month, -1))} />
              <ThemedText type="smallBold" style={styles.month}>
                {formatMonth(month)}
              </ThemedText>
              <IconButton icon="chevron-right" label="Mes siguiente" onPress={() => setMonth(addMonths(month, 1))} />
            </View>
            <View style={styles.row}>
              {WEEKDAYS.map((name, i) => (
                <ThemedText key={i} type="small" themeColor="textSecondary" style={styles.month}>
                  {name}
                </ThemedText>
              ))}
            </View>
            <DayGrid
              cells={calendarDays(month).map((date) =>
                date
                  ? {
                      day: Number(date.slice(-2)),
                      label: formatDate(date),
                      selected: date === value,
                      disabled: minDate !== undefined && date < minDate,
                      onPress: () => choose(date),
                    }
                  : null,
              )}
            />
          </View>
        ) : null}
      </View>
      {minDate === undefined ? (
        <View style={styles.chips}>
          <Chip label="Hoy" selected={value === today} onPress={() => choose(today)} />
          <Chip label="Ayer" selected={value === yesterday} onPress={() => choose(yesterday)} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 8 },
  box: { borderWidth: 1, borderRadius: 14 },
  row: { flexDirection: 'row', alignItems: 'center' },
  date: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  dateText: { fontWeight: '600' },
  calendar: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 8, paddingBottom: 8 },
  month: { flex: 1, textAlign: 'center' },
  chips: { flexDirection: 'row', gap: 8 },
});
