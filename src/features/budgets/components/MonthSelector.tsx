import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  label: string;
  onPrevious: () => void;
  onNext: () => void;
  disabled: boolean;
};

export function MonthSelector({ label, onPrevious, onNext, disabled }: Props) {
  const theme = useTheme();
  const buttonStyle = [styles.button, { backgroundColor: theme.backgroundElement, opacity: disabled ? 0.45 : 1 }];

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Mes anterior"
        onPress={onPrevious}
        disabled={disabled}
        style={buttonStyle}>
        <Icon name="chevron-left" />
      </Pressable>
      <ThemedText type="smallBold" style={styles.label}>
        {label}
      </ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Mes siguiente"
        onPress={onNext}
        disabled={disabled}
        style={buttonStyle}>
        <Icon name="chevron-right" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  button: { minWidth: 48, minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1, textAlign: 'center' },
});
