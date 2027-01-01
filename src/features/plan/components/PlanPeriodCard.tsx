import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AmountRow, Button, Card, Collapsible, ListItem } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency, formatDate } from '@/lib/formatters';

import { hasDueDate, type PlanLine, type PlanPeriod } from '../allocation';
import { describeIncomes } from '../funding';

type Props = {
  period: PlanPeriod;
  disabled?: boolean;
  onPressLine: (line: PlanLine) => void;
  /** Solo en el periodo actual. Monto en centavos. */
  onConfirmSaving?: (line: PlanLine) => void;
};

const money = (cents: number) => formatCurrency(cents / 100);

/** Hay algo que el usuario debe ver aunque el periodo esté plegado. */
export const needsAttention = ({ atRisk, pinnedProblem }: PlanPeriod) => atRisk.length > 0 || pinnedProblem;

function describeLine(line: PlanLine): string {
  const { kind, due, amount, total, isTreat, pinned } = line;
  if (hasDueDate(line) && due) {
    // Lo más importante va primero: en el teléfono el texto largo se corta.
    const parts = [amount < total ? `Parte de ${money(total)} · ${formatDate(due)}` : `Pago del ${formatDate(due)}`];
    if (line.earlier > 0 && line.earlier < amount) parts.push(`${money(line.earlier)} de antes`);
    if (pinned) parts.push('ajustado');
    return parts.join(' · ');
  }
  if (due) return `Para vivir desde el ${formatDate(due)}`;
  const name = kind === 'ahorro' ? 'Ahorro' : isTreat ? 'Gusto' : 'Para vivir';
  return amount < total ? `${name} · recortado de ${money(total)}` : name;
}

/** Ingresos por llegar y avisos del periodo. */
function PeriodNotes({ period }: { period: PlanPeriod }) {
  return (
    <>
      {period.atRisk.map(({ name, due, missing }) => (
        <ThemedText key={`${name}:${due}`} type="smallBold" themeColor="danger">
          {`${name} (${formatDate(due)}) en riesgo: faltan ${money(missing)}`}
        </ThemedText>
      ))}
      {period.pinnedProblem ? (
        <ThemedText type="small" themeColor="danger">
          Un reparto que ajustaste ya no alcanza. Toca el pago para cambiarlo.
        </ThemedText>
      ) : null}
      {period.incomes.map((income) => (
        <AmountRow
          key={`${income.id}:${income.date}`}
          label={`Llega ${income.name} · ${formatDate(income.date)}`}
          value={money(income.amount)}
        />
      ))}
    </>
  );
}

function PeriodTotals({ period }: { period: PlanPeriod }) {
  const { isCurrent, lines, leftover, cushion } = period;
  // Lo que se puede ir gastando en este periodo; lo demás tiene un destino.
  const isLiving = ({ kind, due }: PlanLine) => kind === 'vivir' && due === null;
  const sum = (items: PlanLine[]) => items.reduce((total, { amount }) => total + amount, 0);
  return (
    <View>
      <AmountRow label="Apartado" value={money(sum(lines.filter((line) => !isLiving(line))))} />
      <AmountRow label="Para vivir" value={money(sum(lines.filter(isLiving)))} />
      <AmountRow label="Sobrante" value={money(leftover)} strong />
      {isCurrent && cushion > 0 ? <AmountRow label="Colchón" value={money(cushion)} strong /> : null}
    </View>
  );
}

function PeriodLines({ period, disabled, onPressLine, onConfirmSaving }: Props) {
  const theme = useTheme();
  return (
    <View style={[styles.lines, { borderTopColor: theme.border }]}>
      {period.lines.map((line) => (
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
              icon="check"
              small
              variant="secondary"
              disabled={disabled}
              onPress={() => onConfirmSaving(line)}
            />
          ) : null}
        </View>
      ))}
    </View>
  );
}

/** Periodo actual: los totales a la vista y el detalle al pedirlo. */
export function CurrentPeriodCard(props: Props) {
  const { period } = props;
  const [open, setOpen] = useState(false);
  // Los que faltan por llegar se listan aparte.
  const received = period.sources.filter(({ date }) => !period.incomes.some((income) => income.date === date));
  return (
    <Card>
      <ThemedText type="heading">
        {`Ahora · ${received.length > 0 ? describeIncomes(received) : 'lo que ya tienes'}`}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {`Alcanza hasta el ${formatDate(period.end)}`}
      </ThemedText>
      <PeriodNotes period={period} />
      <PeriodTotals period={period} />
      {period.lines.length > 0 ? (
        <>
          {open ? <PeriodLines {...props} /> : null}
          <View style={styles.toggle}>
            <Button
              label={open ? 'Ocultar detalle' : 'Ver qué se aparta'}
              icon={open ? 'chevron-up' : 'chevron-down'}
              small
              variant="secondary"
              onPress={() => setOpen(!open)}
            />
          </View>
        </>
      ) : null}
    </Card>
  );
}

/** Periodo futuro en una línea; se abre al tocarlo. */
export function LaterPeriodCard(props: Props) {
  const { period } = props;
  const attention = needsAttention(period);
  const [risk] = period.atRisk;
  return (
    <Collapsible
      title={describeIncomes(period.sources)}
      summary={
        risk
          ? `${risk.name} en riesgo: faltan ${money(risk.missing)}`
          : attention
            ? 'Un reparto que ajustaste ya no alcanza'
            : `Hasta el ${formatDate(period.end)} · Sobrante: ${money(period.leftover)}`
      }
      summaryColor={attention ? 'danger' : undefined}>
      <View>
        <PeriodNotes period={period} />
        <PeriodTotals period={period} />
        {period.lines.length > 0 ? <PeriodLines {...props} /> : null}
      </View>
    </Collapsible>
  );
}

const styles = StyleSheet.create({
  lines: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 8, paddingTop: 4 },
  toggle: { marginTop: 8 },
});
