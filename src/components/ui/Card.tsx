import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

type Props = ViewProps & {
  onPress?: () => void;
  /** Fondo destacado para el monto principal. Usar una sola por pantalla, con texto onHero. */
  hero?: boolean;
};

export function Card({ onPress, hero, style, children, ...rest }: Props) {
  const theme = useTheme();
  const colors = hero
    ? { backgroundColor: theme.hero, borderColor: theme.hero }
    : { backgroundColor: theme.backgroundElement, borderColor: theme.border };
  const base = [styles.card, colors, style];

  if (onPress) {
    return (
      <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [base, pressed && styles.pressed]}>
        {children}
      </Pressable>
    );
  }
  return (
    <View style={base} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 4 },
  pressed: { opacity: 0.85 },
});
