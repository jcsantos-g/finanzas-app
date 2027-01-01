import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Icon } from './Icon';
import type { IconName } from './iconCatalog';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  /** Para acciones dentro de una tarjeta o una fila. */
  small?: boolean;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
};

const COLORS = {
  primary: { bg: 'primary', fg: 'onAccent' },
  secondary: { bg: 'backgroundSelected', fg: 'text' },
  danger: { bg: 'danger', fg: 'onAccent' },
} as const satisfies Record<string, { bg: ThemeColor; fg: ThemeColor }>;

export function Button({ label, onPress, variant = 'primary', small, icon, loading, disabled }: Props) {
  const theme = useTheme();
  const bg = theme[COLORS[variant].bg];
  const fg = theme[COLORS[variant].fg];
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={inactive}
      // Se ve más bajo, pero se toca igual de fácil.
      hitSlop={small ? 4 : undefined}
      style={({ pressed }) => [
        styles.base,
        small && styles.small,
        { backgroundColor: bg, opacity: inactive ? 0.5 : pressed ? 0.85 : 1 },
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon ? <Icon name={icon} size={small ? 18 : 20} color={fg} /> : null}
          <Text style={[styles.label, small && styles.smallLabel, { color: fg }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    flexDirection: 'row',
    gap: 6,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  small: { minHeight: 38, borderRadius: 12, paddingHorizontal: 12 },
  label: { fontSize: 16, fontWeight: '600', textAlign: 'center', flexShrink: 1 },
  smallLabel: { fontSize: 14 },
});
