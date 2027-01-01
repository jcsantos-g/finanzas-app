import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Card } from './Card';
import { Icon } from './Icon';

type Props = {
  title: string;
  /** Lo más importante de lo que está plegado. */
  summary?: string;
  summaryColor?: ThemeColor;
  children: ReactNode;
};

/** Tarjeta que empieza plegada y se abre al tocar su título. */
export function Collapsible({ title, summary, summaryColor = 'textSecondary', children }: Props) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => [styles.header, { opacity: pressed ? 0.6 : 1 }]}>
        <View style={styles.texts}>
          <ThemedText style={styles.title}>{title}</ThemedText>
          {summary ? (
            <ThemedText type="small" themeColor={summaryColor}>
              {summary}
            </ThemedText>
          ) : null}
        </View>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={22} color={theme.textSecondary} />
      </Pressable>
      {open ? <View style={styles.content}>{children}</View> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  texts: { flex: 1 },
  title: { fontWeight: '600' },
  content: { gap: 14, paddingTop: 10 },
});
