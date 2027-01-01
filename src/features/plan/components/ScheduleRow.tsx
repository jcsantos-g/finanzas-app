import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AmountRow, Button, ListItem, MoneyInput } from '@/components/ui';
import { addDays } from '@/lib/dates';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { isPositiveAmount } from '@/lib/validators';

import { describeFunding, type Funding } from '../funding';
import { scheduleName } from '../plan-data';
import { describeFrequency, type Schedule } from '../schedule';

type Props = {
  schedule: Schedule;
  /** De qué ingresos se aparta un pago. */
  funding?: Funding | null;
  today: string;
  disabled: boolean;
  onEdit: () => void;
  /** null = usar el monto esperado. */
  onPay: (amount: number | null) => void;
  onSkip: () => void;
};

const money = (cents: number) => formatCurrency(cents / 100);

function statusLabel({ activo, cobro_automatico, proxima_fecha, restante }: Schedule, today: string): string {
  if (!activo) return restante === 0 ? 'Terminada' : 'Pausado';
  if (proxima_fecha > today) return formatDate(proxima_fecha);
  if (proxima_fecha === today) return 'Hoy';
  // Un ingreso o un cobro automático no vence: solo falta confirmarlo.
  return `${cobro_automatico ? 'Por confirmar' : 'Vencido'} · ${formatDate(proxima_fecha)}`;
}

/** Ingreso o pago como fila de un ListGroup. Al tocarla se ven el detalle y las demás acciones. */
export function ScheduleRow({ schedule, funding, today, disabled, onEdit, onPay, onSkip }: Props) {
  const [open, setOpen] = useState(false);
  const [askAmount, setAskAmount] = useState(false);
  const [amount, setAmount] = useState<number | null>(schedule.monto_esperado);

  const { activo, tipo, proxima_fecha, monto_variable, restante } = schedule;
  // Se puede adelantar desde una semana antes: un sueldo que llega el viernes, por ejemplo.
  const canResolve = activo && proxima_fecha <= addDays(today, 7);
  const details = [
    describeFrequency(schedule),
    restante !== null && restante > 0 ? `Falta ${formatCurrency(restante)}` : null,
    monto_variable ? 'Monto estimado' : null,
    schedule.cobro_automatico && tipo === 'gasto' ? 'Se cobra solo' : null,
  ].filter(Boolean);

  return (
    <View>
      <ListItem
        title={scheduleName(schedule)}
        subtitle={statusLabel(schedule, today)}
        note={funding ? describeFunding(funding) : undefined}
        rightText={formatCurrency(schedule.monto_esperado)}
        expanded={open}
        onPress={() => setOpen(!open)}
      />
      {funding && funding.missing > 0 ? (
        <ThemedText type="smallBold" themeColor="danger" style={styles.missing}>
          {`En riesgo: faltan ${money(funding.missing)}`}
        </ThemedText>
      ) : null}
      {open ? (
        <View style={styles.details}>
          <ThemedText type="small" themeColor="textSecondary">
            {details.join(' · ')}
          </ThemedText>
          {funding && funding.parts.length > 1
            ? funding.parts.map(({ label, amount: part }) => (
                <AmountRow key={label} label={`De ${label}`} value={money(part)} />
              ))
            : null}
        </View>
      ) : null}
      {askAmount ? (
        <View style={styles.ask}>
          <MoneyInput label="Monto real" value={amount} onChange={setAmount} />
          <View style={styles.actions}>
            <Button
              label="Guardar"
              small
              disabled={disabled || !isPositiveAmount(amount)}
              onPress={() => {
                setAskAmount(false);
                onPay(amount);
              }}
            />
            <Button label="Cancelar" small variant="secondary" disabled={disabled} onPress={() => setAskAmount(false)} />
          </View>
        </View>
      ) : canResolve || open ? (
        <View style={styles.actions}>
          {canResolve ? (
            <Button
              label={tipo === 'ingreso' ? 'Marcar recibido' : 'Marcar pagado'}
              icon="check"
              small
              // Destaca lo que ya toca confirmar.
              variant={proxima_fecha <= today ? 'primary' : 'secondary'}
              disabled={disabled}
              onPress={() => (monto_variable ? setAskAmount(true) : onPay(null))}
            />
          ) : null}
          {open && canResolve && !monto_variable ? (
            <Button
              label="Con otro monto"
              small
              variant="secondary"
              disabled={disabled}
              onPress={() => setAskAmount(true)}
            />
          ) : null}
          {open && canResolve ? (
            <Button label="Omitir esta vez" small variant="secondary" disabled={disabled} onPress={onSkip} />
          ) : null}
          {open ? (
            <Button label="Editar" icon="pencil" small variant="secondary" disabled={disabled} onPress={onEdit} />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  missing: { paddingBottom: 8 },
  details: { paddingBottom: 8 },
  ask: { gap: 8 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 12 },
});
