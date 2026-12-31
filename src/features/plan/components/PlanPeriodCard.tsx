import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AmountRow, Button, Card, ListItem } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency, formatDate } from '@/lib/formatters';

import { hasDueDate, type PlanLine, type PlanPeriod } from '../allocation';

type Props = {
  period: PlanPeriod;
  disabled?: boolean;
  onPressLine: (line: PlanLine) => void;
  /** Solo en el periodo actual. Monto en centavos. */
  onConfirmSaving?: (line: PlanLine) => void;
};

const money = (cents: number) => formatCurrency(cents / 100);

function describeLine(line: PlanLine): string {
  const { kind, due, amount, total, isTreat, pinned } = line;
  if (hasDueDate(line) && due) {
    // Lo más importante va primero: en el teléfono el texto largo se corta.
    const parts = [amount < total ? `Parte de ${money(total)} · ${formatDate(due)}` : `Pago del ${formatDate(due)}`];
    if (pinned) parts.push('ajustado');
    return parts.join(' · ');
  }
  if (due) return `Para vivir desde el ${formatDate(due)}`;
  const name = kind === 'ahorro' ? 'Ahorro' : isTreat ? 'Gusto' : 'Para vivir';
  return amount < total ? `${name} · recortado de ${money(total)}` : name;
}

export function PlanPeriodCard({ period, disabled, onPressLine, onConfirmSaving }: Props) {
  const theme = useTheme();
  const { isCurrent, incomes, lines, leftover, cushion, atRisk } = period;
  // Lo que se puede ir gastando en este periodo; lo demás tiene un destino.
  const isLiving = ({ kind, due }: PlanLine) => kind === 'vivir' && due === null;
  const sum = (items: PlanLine[]) => items.reduce((total, { amount }) => total + amount, 0);
  const living = sum(lines.filter(isLiving));
  const setAside = sum(lines.filter((line) => !isLiving(line)));

  return (
    <Card>
      <ThemedText type="heading">
        {isCurrent ? 'Ahora' : 'Después'} · {formatDate(period.start)} al {formatDate(period.end)}
      </ThemedText>
      {incomes.map((income) => (
        <AmountRow
          key={`${income.id}:${income.date}`}
          label={`Llega ${income.name} · ${formatDate(income.date)}`}
          value={money(income.amount)}
        />
      ))}

      {atRisk.map(({ name, due, missing }) => (
        <ThemedText key={`${name}:${due}`} type="smallBold" themeColor="danger">
          {`${name} (${formatDate(due)}) en riesgo: faltan ${money(missing)}`}
        </ThemedText>
      ))}
      {period.pinnedProblem ? (
        <ThemedText type="small" themeColor="danger">
          Un reparto que ajustaste ya no alcanza. Toca el pago para cambiarlo.
        </ThemedText>
      ) : null}

      {lines.map((line) => (
        <View key={`${line.kind}:${line.id}:${line.due}`}>
          <ListItem
            title={line.name}
            subtitle={describeLine(line)}
            rightText={money(line.amount)}
            onPress={() => onPressLine(line)}
          />
          {line.kind === 'ahorro' && line.amount > 0 && onConfirmSaving ? (
            <Button
              label={`Ya pasé ${money(line.amount)}`}
              variant="secondary"
              disabled={disabled}
              onPress={() => onConfirmSaving(line)}
            />
          ) : null}
        </View>
      ))}

      <View style={[styles.totals, { borderTopColor: theme.border }]}>
        <AmountRow label="Apartado" value={money(setAside)} />
        <AmountRow label="Para vivir" value={money(living)} />
        <AmountRow label="Sobrante" value={money(leftover)} strong />
        {isCurrent ? <AmountRow label="Colchón" value={money(cushion)} strong /> : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  totals: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 8, paddingTop: 8 },
});
