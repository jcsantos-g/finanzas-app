import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AmountRow, Collapsible } from '@/components/ui';
import { formatCurrency, formatMonth } from '@/lib/formatters';

import type { MonthSummary } from '../month';

const money = (cents: number) => formatCurrency(cents / 100);

/** Aclara cuando el total del mes y el reparto por ingresos no dicen lo mismo. */
function describePlan({ left, atRisk }: MonthSummary): string | null {
  if (left < 0 && atRisk === false) {
    return 'Tus pagos no están en riesgo: se usa lo que ya tienes o se recortan gustos y ahorro.';
  }
  if (left >= 0 && atRisk) return 'El total alcanza, pero hay algo en riesgo en el plan. Revísalo abajo.';
  return null;
}

/** Si lo que entra en el mes alcanza para lo planeado (R-11). */
export function MonthCard({ summary }: { summary: MonthSummary }) {
  const { month, income, payments, living, savings, left, atRisk } = summary;
  const note = describePlan(summary);
  const color = left < 0 ? (atRisk === false ? 'warning' : 'danger') : atRisk ? 'warning' : 'success';
  const result = left < 0 ? `Faltan ${money(-left)}` : left === 0 ? 'Alcanza justo' : `Alcanza y sobran ${money(left)}`;
  return (
    <Collapsible
      title={`¿Alcanza ${formatMonth(month)}?`}
      summary={note ? `${result}. ${note}` : result}
      summaryColor={color}>
      <View>
        <AmountRow label="Ingresos fijos" value={money(income)} />
        <AmountRow label="Pagos" value={money(payments)} />
        <AmountRow label="Para vivir" value={money(living)} />
        <AmountRow label="Ahorro" value={money(savings)} />
        <AmountRow label={left < 0 ? 'Falta' : 'Sobra'} value={money(Math.abs(left))} strong />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        No incluye tu saldo ni gastos o ingresos extra. De los pagos trimestrales, semestrales y anuales cuenta solo la
        parte del mes.
      </ThemedText>
    </Collapsible>
  );
}
