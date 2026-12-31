import { StyleSheet, Text, type TextProps } from 'react-native';

import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'subtitle' | 'heading' | 'amount' | 'small' | 'smallBold' | 'link';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();
  const color = theme[themeColor ?? (type === 'link' ? 'primary' : 'text')];

  return <Text style={[{ color }, styles[type], style]} {...rest} />;
}

const styles = StyleSheet.create({
  default: { fontSize: 16, lineHeight: 24 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: 700 },
  subtitle: { fontSize: 22, lineHeight: 28, fontWeight: 700 },
  /** Título de una sección dentro de la pantalla. */
  heading: { fontSize: 17, lineHeight: 24, fontWeight: 700 },
  /** Monto principal de una tarjeta. */
  amount: { fontSize: 34, lineHeight: 42, fontWeight: 700 },
  small: { fontSize: 14, lineHeight: 20 },
  smallBold: { fontSize: 14, lineHeight: 20, fontWeight: 700 },
  link: { fontSize: 15, lineHeight: 30, fontWeight: 600 },
});
