import { Children, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Card } from './Card';
import { Icon } from './Icon';
import type { IconName } from './iconCatalog';

type Props = {
  title: string;
  subtitle?: string;
  /** Dato extra, en su propia línea. */
  note?: string;
  icon?: IconName;
  /** Texto a la derecha, normalmente un monto ya formateado con formatCurrency. */
  rightText?: string;
  rightColor?: ThemeColor;
  onPress?: () => void;
  /** Si la fila se abre ahí mismo: la flecha indica si está abierta. */
  expanded?: boolean;
};

/** Fila de lista. No tiene fondo: va dentro de una Card o de un ListGroup. */
export function ListItem({ title, subtitle, note, icon, rightText, rightColor, onPress, expanded }: Props) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={{ expanded }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}>
      {icon ? (
        <View style={[styles.icon, { backgroundColor: theme.backgroundSelected }]}>
          <Icon name={icon} size={20} color={theme.primary} />
        </View>
      ) : null}
      <View style={styles.texts}>
        <ThemedText style={styles.title} numberOfLines={1}>
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            {subtitle}
          </ThemedText>
        ) : null}
        {note ? (
          <ThemedText type="small" themeColor="primary" numberOfLines={2}>
            {note}
          </ThemedText>
        ) : null}
      </View>
      {rightText ? (
        <ThemedText themeColor={rightColor} style={styles.right}>
          {rightText}
        </ThemedText>
      ) : null}
      {onPress ? (
        <Icon
          name={expanded === undefined ? 'chevron-right' : expanded ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={theme.textSecondary} />
      ) : null}
    </Pressable>
  );
}

/** Tarjeta que agrupa filas y las separa con una línea. No muestra nada si no hay filas. */
export function ListGroup({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const rows = Children.toArray(children);
  if (rows.length === 0) return null;
  return (
    <Card style={styles.group}>
      {rows.map((row, index) => (
        <View key={index} style={index > 0 ? [styles.divided, { borderTopColor: theme.border }] : undefined}>
          {row}
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingVertical: 8 },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1 },
  title: { fontWeight: '600' },
  right: { fontWeight: '700', fontVariant: ['tabular-nums'] },
  group: { paddingVertical: 4, gap: 0 },
  divided: { borderTopWidth: StyleSheet.hairlineWidth },
});
