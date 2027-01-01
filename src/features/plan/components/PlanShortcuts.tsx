import { useRouter, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card, Icon, type IconName } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/lib/formatters';

import type { Plan } from '../service';

const monthly = (items: { monto_mensual: number }[]) =>
  items.length === 0
    ? 'Agregar'
    : `${formatCurrency(items.reduce((total, { monto_mensual }) => total + Number(monto_mensual), 0))}/mes`;

const count = (amount: number) => (amount === 0 ? 'Agregar' : amount === 1 ? '1 activo' : `${amount} activos`);

/** Accesos a lo que forma el plan. */
export function PlanShortcuts({ plan }: { plan: Pick<Plan, 'schedules' | 'living' | 'savings'> }) {
  const router = useRouter();
  const theme = useTheme();
  const active = (tipo: 'ingreso' | 'gasto') =>
    plan.schedules.filter((schedule) => schedule.activo && schedule.tipo === tipo).length;
  const items: { icon: IconName; title: string; detail: string; href: Href }[] = [
    { icon: 'cash-plus', title: 'Ingresos', detail: count(active('ingreso')), href: '/fixed-incomes' },
    { icon: 'calendar-check', title: 'Pagos', detail: count(active('gasto')), href: '/payments' },
    { icon: 'cart-outline', title: 'Para vivir', detail: monthly(plan.living), href: '/living' },
    { icon: 'piggy-bank', title: 'Ahorro', detail: monthly(plan.savings), href: '/savings' },
  ];
  return (
    <View style={styles.grid}>
      {items.map(({ icon, title, detail, href }) => (
        <Card key={title} style={styles.item} onPress={() => router.push(href)}>
          <Icon name={icon} size={22} color={theme.primary} />
          <View style={styles.texts}>
            <ThemedText style={styles.title}>{title}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} adjustsFontSizeToFit>
              {detail}
            </ThemedText>
          </View>
        </Card>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  item: { flexGrow: 1, flexBasis: '45%', flexDirection: 'row', alignItems: 'center', padding: 10, gap: 8 },
  texts: { flex: 1 },
  title: { fontWeight: '600' },
});
