import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  loading?: boolean;
  disabled?: boolean;
};

const COLORS = {
  primary: { bg: 'primary', fg: 'onAccent' },
  secondary: { bg: 'backgroundSelected', fg: 'text' },
  danger: { bg: 'danger', fg: 'onAccent' },
} as const satisfies Record<string, { bg: ThemeColor; fg: ThemeColor }>;

export function Button({ label, onPress, variant = 'primary', loading, disabled }: Props) {
  const theme = useTheme();
  const bg = theme[COLORS[variant].bg];
  const fg = theme[COLORS[variant].fg];
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: bg, opacity: inactive ? 0.5 : pressed ? 0.85 : 1 },
      ]}>
      {loading ? <ActivityIndicator color={fg} /> : <Text style={[styles.label, { color: fg }]}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  label: { fontSize: 16, fontWeight: '600', textAlign: 'center' },
});
