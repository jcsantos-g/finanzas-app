import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** Ícono opcional; recibe el color que debe usar. */
  icon?: (color: string) => ReactNode;
};

/** Etiqueta que se puede elegir. La usan OptionSelector, CategoryPicker y DatePickerField. */
export function Chip({ label, selected, onPress, icon }: Props) {
  const theme = useTheme();
  const color = selected ? theme.onAccent : theme.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: selected ? theme.primary : theme.backgroundSelected, opacity: pressed ? 0.85 : 1 },
      ]}>
      {icon?.(color)}
      <Text style={[styles.label, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    borderRadius: 999,
  },
  label: { fontSize: 15, fontWeight: '600' },
});
