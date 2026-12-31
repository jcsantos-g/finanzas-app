import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { addDays, todayIso } from '@/lib/dates';
import { formatDate } from '@/lib/formatters';

import { Chip } from './Chip';
import { IconButton } from './IconButton';

type Props = {
  label?: string;
  /** Fecha en formato "YYYY-MM-DD". */
  value: string;
  onChange: (isoDate: string) => void;
};

/**
 * Selector de fecha sin dependencias nativas: flechas para avanzar o retroceder un día
 * y atajos "Hoy" / "Ayer", pensado para registrar movimientos en pocos pasos.
 */
export function DatePickerField({ label = 'Fecha', value, onChange }: Props) {
  const theme = useTheme();
  const today = todayIso();
  const yesterday = addDays(today, -1);

  return (
    <View style={styles.wrapper}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <View style={[styles.row, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
        <IconButton icon="chevron-left" label="Día anterior" onPress={() => onChange(addDays(value, -1))} />
        <ThemedText style={styles.date}>{formatDate(value)}</ThemedText>
        <IconButton icon="chevron-right" label="Día siguiente" onPress={() => onChange(addDays(value, 1))} />
      </View>
      <View style={styles.chips}>
        <Chip label="Hoy" selected={value === today} onPress={() => onChange(today)} />
        <Chip label="Ayer" selected={value === yesterday} onPress={() => onChange(yesterday)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 14 },
  date: { flex: 1, textAlign: 'center', fontWeight: '600' },
  chips: { flexDirection: 'row', gap: 8 },
});
