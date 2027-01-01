import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AmountRow, Button, Card, ErrorState, ListGroup, LoadingState, ScreenContainer, UndoCard } from '@/components/ui';
import { TotalCard } from '@/features/accounts/components/TotalCard';
import { createTransfer, deleteTransfer } from '@/features/accounts/service';
import { AlertsPrompt } from '@/features/alerts/AlertsPrompt';
import type { PlanLine, PlanPeriod } from '@/features/plan/allocation';
import { AutomaticList } from '@/features/plan/components/AutomaticList';
import { PendingList } from '@/features/plan/components/PendingList';
import { ScheduleRow } from '@/features/plan/components/ScheduleRow';
import { fundingOf, scheduleFunding } from '@/features/plan/funding';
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

/** Indica que la tarjeta se puede tocar. */
const SeeMore = () => (
  <ThemedText type="smallBold" themeColor="primary">
    Ver ›
  </ThemedText>
);

/** Resumen del plan. El detalle está en Mi plan. */
function PlanCard({ period, onPress }: { period: PlanPeriod; onPress: () => void }) {
  const sum = (lines: PlanLine[]) => lines.reduce((total, { amount }) => total + amount, 0);
  const living = sum(period.lines.filter(({ kind, due }) => kind === 'vivir' && due === null));
  return (
    <Card onPress={onPress}>
      <View style={styles.header}>
        <ThemedText type="heading">{`Tu plan hasta el ${formatDate(period.end)}`}</ThemedText>
        <SeeMore />
      </View>
      <AmountRow label="Apartado para pagos y ahorro" value={money(sum(period.lines) - living)} />
      <AmountRow label="Para vivir" value={money(living)} />
      <AmountRow label="Sobrante" value={money(period.leftover)} />
      {period.cushion > 0 ? <AmountRow label="Colchón, para imprevistos" value={money(period.cushion)} /> : null}
    </Card>
  );
}

const TransferLabel = ({ label, amount }: { label: string; amount: number }) => (
  <View style={styles.transferLabel}>
    <ThemedText type="small" themeColor="textSecondary">
      {label}
    </ThemedText>
    <ThemedText type="smallBold">{money(amount)}</ThemedText>
  </View>
);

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
  // Con un ingreso por confirmar, el riesgo sería una falsa alarma.
  const atRisk = data?.plan.awaitsIncome ? [] : (current?.atRisk ?? []);
  const busy = saving || loading;

  return (
    <ScreenContainer scroll>
      <UpdateCard />
      {error ? <ErrorState message={error} onRetry={() => void reload()} /> : null}
      {loading && !data ? <LoadingState message="Calculando tu dinero..." /> : null}

      {data ? (
        <>
          {atRisk.length > 0 ? (
            <Card onPress={() => router.push('/plan')}>
              {atRisk.map(({ name, due, missing }) => (
                <ThemedText key={`${name}:${due}`} type="smallBold" themeColor="danger">
                  {`${name} (${formatDate(due)}) en riesgo: faltan ${money(missing)}`}
                </ThemedText>
              ))}
              <SeeMore />
            </Card>
          ) : null}
          <TotalCard accounts={data.accounts} onPress={() => router.push('/accounts')} />
          <SetupSteps setup={data.setup} onChanged={() => void reload()} />
          <PendingList schedules={data.pending} actions={pendingActions} plan={data.plan} />
          {/* Sin nada que apartar todavía no hay un plan que mostrar. */}
          {current && current.lines.length > 0 ? (
            <PlanCard period={current} onPress={() => router.push('/plan')} />
          ) : null}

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
                  <TransferLabel label={`${fromName} → ${toName}`} amount={amount} />
                  <Button
                    label="Ya lo pasé"
                    icon="check"
                    small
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
                  <TransferLabel label={`Ahorro: ${name}`} amount={amount} />
                  <Button
                    label="Ya lo ahorré"
                    icon="check"
                    small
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
          {data.payments.length + data.cards.length > 0 ? (
            <>
              <ThemedText type="heading">Próximos pagos</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Toca uno para ver el detalle y más opciones.
              </ThemedText>
            </>
          ) : null}
          <ListGroup>
            {data.cards.map((card) => (
              <CardPayment
                key={`${card.id}:${card.statement?.due}:${card.statement?.amount}`}
                card={card}
                funding={card.statement ? fundingOf(data.plan.periods, { kind: 'tarjeta', id: card.id, due: card.statement.due }) : null}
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
              <ScheduleRow
                key={`${payment.id}:${payment.proxima_fecha}`}
                {...upcomingActions.rowProps(payment)}
                funding={scheduleFunding(data.plan, payment)}
              />
            ))}
          </ListGroup>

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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  transfer: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
  transferLabel: { flex: 1 },
});
