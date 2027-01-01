import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, ListItem, MoneyInput } from '@/components/ui';
import { addDays } from '@/lib/dates';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { isPositiveAmount } from '@/lib/validators';

import { describeFrequency, type Schedule } from '../schedule';

type Props = {
  schedule: Schedule;
  today: string;
  disabled: boolean;
  onEdit: () => void;
  /** null = usar el monto esperado. */
  onPay: (amount: number | null) => void;
  onSkip: () => void;
};

function statusLabel({ activo, cobro_automatico, proxima_fecha, restante }: Schedule, today: string): string {
  if (!activo) return restante === 0 ? 'Terminada' : 'Pausado';
  if (proxima_fecha > today) return formatDate(proxima_fecha);
  if (proxima_fecha === today) return 'Hoy';
  // Un ingreso o un cobro automático no vence: solo falta confirmarlo.
  return `${cobro_automatico ? 'Por confirmar' : 'Vencido'} · ${formatDate(proxima_fecha)}`;
}

export function ScheduleCard({ schedule, today, disabled, onEdit, onPay, onSkip }: Props) {
  const [askAmount, setAskAmount] = useState(false);
  const [amount, setAmount] = useState<number | null>(schedule.monto_esperado);

  const isIncome = schedule.tipo === 'ingreso';
  // Se puede adelantar desde una semana antes: un sueldo que llega el viernes, por ejemplo.
  const canResolve = schedule.activo && schedule.proxima_fecha <= addDays(today, 7);
  const details = [
    schedule.restante !== null && schedule.restante > 0 ? `Falta ${formatCurrency(schedule.restante)}` : null,
    schedule.monto_variable ? 'Monto estimado' : null,
    schedule.cobro_automatico && !isIncome ? 'Se cobra solo' : null,
  ].filter(Boolean);

  return (
    <Card>
      <ListItem
        title={schedule.nombre ?? schedule.descripcion ?? 'Sin nombre'}
        subtitle={`${statusLabel(schedule, today)} · ${describeFrequency(schedule)}`}
        rightText={formatCurrency(schedule.monto_esperado)}
        onPress={disabled ? undefined : onEdit}
      />
      {details.length > 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {details.join(' · ')}
        </ThemedText>
      ) : null}
      {canResolve && !askAmount ? (
        <View style={styles.actions}>
          <Button
            label={isIncome ? 'Recibido' : 'Pagado'}
            disabled={disabled}
            onPress={() => (schedule.monto_variable ? setAskAmount(true) : onPay(null))}
          />
          {schedule.monto_variable ? null : (
            <Button label="Otro monto" variant="secondary" disabled={disabled} onPress={() => setAskAmount(true)} />
          )}
          <Button label="Omitir" variant="secondary" disabled={disabled} onPress={onSkip} />
        </View>
      ) : null}
      {canResolve && askAmount ? (
        <>
          <MoneyInput label="Monto real" value={amount} onChange={setAmount} />
          <View style={styles.actions}>
            <Button
              label="Guardar"
              disabled={disabled || !isPositiveAmount(amount)}
              onPress={() => {
                setAskAmount(false);
                onPay(amount);
              }}
            />
            <Button label="Cancelar" variant="secondary" disabled={disabled} onPress={() => setAskAmount(false)} />
          </View>
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
});
