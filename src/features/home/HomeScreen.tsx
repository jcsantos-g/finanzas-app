import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AmountRow, Button, Card, ErrorState, LoadingState, ScreenContainer, UndoCard } from '@/components/ui';
import { TotalCard } from '@/features/accounts/components/TotalCard';
import { createTransfer, deleteTransfer } from '@/features/accounts/service';
import { AlertsPrompt } from '@/features/alerts/AlertsPrompt';
import type { PlanLine, PlanPeriod } from '@/features/plan/allocation';
import { AutomaticList } from '@/features/plan/components/AutomaticList';
import { PendingList } from '@/features/plan/components/PendingList';
import { ScheduleCard } from '@/features/plan/components/ScheduleCard';
import { useScheduleActions } from '@/features/plan/hooks';
import { confirmSaving } from '@/features/plan/service';
import { UpdateCard } from '@/features/updates/UpdateCard';
import { useFocusLoad } from '@/hooks/use-focus-load';
import { todayIso } from '@/lib/dates';
import { getErrorMessage } from '@/lib/errors';
import { formatCurrency, formatDate } from '@/lib/formatters';

import { CardPayment } from './components/CardPayment';
import { SetupSteps } from './components/SetupSteps';
import { loadHome } from './service';

const money = (cents: number) => formatCurrency(cents / 100);

/** Resumen del plan. El detalle está en Mi plan. */
function PlanCard({ period, onPress }: { period: PlanPeriod; onPress: () => void }) {
  const sum = (lines: PlanLine[]) => lines.reduce((total, { amount }) => total + amount, 0);
  const living = sum(period.lines.filter(({ kind, due }) => kind === 'vivir' && due === null));
  return (
    <Card onPress={onPress}>
      <ThemedText type="heading">{`Tu plan hasta el ${formatDate(period.end)}`}</ThemedText>
      <AmountRow label="Apartado para pagos y ahorro" value={money(sum(period.lines) - living)} />
      <AmountRow label="Para vivir" value={money(living)} />
      <AmountRow label="Sobrante" value={money(period.leftover)} />
      {period.cushion > 0 ? <AmountRow label="Colchón, para imprevistos" value={money(period.cushion)} /> : null}
    </Card>
  );
}

export function HomeScreen() {
  const router = useRouter();
  const { data, loading, error, reload } = useFocusLoad(loadHome, 'No se pudo cargar tu resumen.');
  const pendingActions = useScheduleActions(reload);
  // Aparte, para que el resultado se vea junto a la lista donde se tocó.
  const upcomingActions = useScheduleActions(reload);
  const [saving, setSaving] = useState(false);
  const [transferError, setTransferError] = useState<string | null>(null);
  const [lastTransfer, setLastTransfer] = useState<{ id: string; label: string } | null>(null);

  useFocusEffect(useCallback(() => () => setLastTransfer(null), []));

  async function run(operation: () => Promise<typeof lastTransfer>) {
    setSaving(true);
    setTransferError(null);
    setLastTransfer(null);
    try {
      setLastTransfer(await operation());
    } catch (e) {
      setTransferError(getErrorMessage(e));
    }
    await reload();
    setSaving(false);
  }

  const current = data?.current;
  const savings = current?.lines.filter(({ kind, amount }) => kind === 'ahorro' && amount > 0) ?? [];
  const suggested = data?.plan.transfers ?? [];
  const busy = saving || loading;

  return (
    <ScreenContainer scroll>
      <UpdateCard />
      {error ? <ErrorState message={error} onRetry={() => void reload()} /> : null}
      {loading && !data ? <LoadingState message="Calculando tu dinero..." /> : null}

      {data ? (
        <>
          <TotalCard accounts={data.accounts} onPress={() => router.push('/accounts')} />
          <SetupSteps setup={data.setup} onChanged={() => void reload()} />
          <PendingList schedules={data.pending} actions={pendingActions} />
          {/* Sin nada que apartar todavía no hay un plan que mostrar. */}
          {current && current.lines.length > 0 ? (
            <PlanCard period={current} onPress={() => router.push('/plan')} />
          ) : null}

          {/* Con un ingreso por confirmar, el riesgo sería una falsa alarma. */}
          {(data.plan.awaitsIncome ? [] : (current?.atRisk ?? [])).map(({ name, due, missing }) => (
            <Card key={`${name}:${due}`} onPress={() => router.push('/plan')}>
              <ThemedText type="smallBold" themeColor="danger">
                {`${name} (${formatDate(due)}) en riesgo: faltan ${money(missing)}`}
              </ThemedText>
            </Card>
          ))}
          {data.current ? <AlertsPrompt /> : null}

          {lastTransfer ? (
            <UndoCard
              label={lastTransfer.label}
              disabled={busy}
              onUndo={() =>
                void run(async () => {
                  await deleteTransfer(lastTransfer.id);
                  return null;
                })
              }
            />
          ) : null}
          {transferError ? <ErrorState message={transferError} /> : null}
          {savings.length + suggested.length > 0 ? (
            <Card>
              <ThemedText type="heading">Pasa este dinero</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Hazlo en tu banco y márcalo aquí.
              </ThemedText>
              {suggested.map(({ from, to, fromName, toName, amount }) => (
                <View key={`${from}:${to}`} style={styles.transfer}>
                  <AmountRow label={`${fromName} → ${toName}`} value={money(amount)} />
                  <Button
                    label="Ya lo pasé"
                    variant="secondary"
                    disabled={busy}
                    onPress={() =>
                      void run(async () => ({
                        id: await createTransfer({
                          cuenta_origen_id: from,
                          cuenta_destino_id: to,
                          monto: amount / 100,
                          fecha: todayIso(),
                        }),
                        label: `Pasaste ${money(amount)} a ${toName}.`,
                      }))
                    }
                  />
                </View>
              ))}
              {savings.map(({ id, name, amount }) => (
                <View key={id} style={styles.transfer}>
                  <AmountRow label={`Ahorro: ${name}`} value={money(amount)} />
                  <Button
                    label="Ya lo ahorré"
                    variant="secondary"
                    disabled={busy}
                    onPress={() => {
                      const saved = data.plan.savings.find((item) => item.id === id);
                      if (!saved) return;
                      void run(async () => ({
                        id: await confirmSaving(saved, amount / 100),
                        label: `Ahorraste ${money(amount)} en ${name}.`,
                      }));
                    }}
                  />
                </View>
              ))}
            </Card>
          ) : null}

          {upcomingActions.last ? (
            <UndoCard
              label={upcomingActions.last.label}
              onUndo={upcomingActions.last.undo}
              disabled={upcomingActions.saving}
            />
          ) : null}
          {upcomingActions.error ? <ErrorState message={upcomingActions.error} /> : null}
          {data.payments.length + data.cards.length > 0 ? <ThemedText type="heading">Próximos pagos</ThemedText> : null}
          {data.cards.map((card) => (
            <CardPayment
              key={`${card.id}:${card.statement?.due}:${card.statement?.amount}`}
              card={card}
              disabled={busy}
              onPay={(amount) =>
                void run(async () => {
                  if (!card.payFrom) throw new Error('Elige en la tarjeta con qué cuenta la pagas.');
                  const id = await createTransfer({
                    cuenta_origen_id: card.payFrom,
                    cuenta_destino_id: card.id,
                    monto: amount,
                    fecha: todayIso(),
                  });
                  return { id, label: `Pagaste ${formatCurrency(amount)} de ${card.name}.` };
                })
              }
            />
          ))}
          {data.payments.map((payment) => (
            <ScheduleCard key={`${payment.id}:${payment.proxima_fecha}`} {...upcomingActions.cardProps(payment)} />
          ))}

          {data.nextIncome ? (
            <ThemedText type="small" themeColor="textSecondary">
              {`Próximo ingreso: ${data.nextIncome.name}, ${money(data.nextIncome.amount)}, el ${formatDate(data.nextIncome.date)}`}
            </ThemedText>
          ) : null}
          <AutomaticList movements={data.automatic} />
        </>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  transfer: { gap: 6, marginTop: 8 },
});
