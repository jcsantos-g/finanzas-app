import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';

import { Chip } from './Chip';

type Props<T extends string> = {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** Elige una entre pocas opciones, mostradas como etiquetas. */
export function OptionSelector<T extends string>({ label, options, value, onChange }: Props<T>) {
  return (
    <View style={styles.wrapper}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <View style={styles.options}>
        {options.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            selected={value === option.value}
            onPress={() => onChange(option.value)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 8 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
