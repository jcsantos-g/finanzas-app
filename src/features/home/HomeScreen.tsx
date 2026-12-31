import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AmountRow, Button, Card, ErrorState, LoadingState, ScreenContainer, UndoCard } from '@/components/ui';
import { createTransfer, deleteTransfer } from '@/features/accounts/service';
import { AlertsPrompt } from '@/features/alerts/AlertsPrompt';
import type { PlanPeriod } from '@/features/plan/allocation';
import { AutomaticList } from '@/features/plan/components/AutomaticList';
import { ScheduleCard } from '@/features/plan/components/ScheduleCard';
import { useScheduleActions } from '@/features/plan/hooks';
import { confirmSaving } from '@/features/plan/service';
import { useFocusLoad } from '@/hooks/use-focus-load';
import { useTheme } from '@/hooks/use-theme';
import { todayIso } from '@/lib/dates';
import { getErrorMessage } from '@/lib/errors';
import { formatCurrency, formatDate } from '@/lib/formatters';

import { CardPayment } from './components/CardPayment';
import { SetupSteps } from './components/SetupSteps';
import { loadHome } from './service';

const money = (cents: number) => formatCurrency(cents / 100);

function HeroCard({ label, cents }: { label: string; cents: number }) {
  return (
    <Card hero>
      <ThemedText type="small" themeColor="onHeroMuted">
        {label}
      </ThemedText>
      <ThemedText type="amount" themeColor="onHero" numberOfLines={1} adjustsFontSizeToFit>
        {money(cents)}
      </ThemedText>
    </Card>
  );
}

function SpendCard({ period, balance }: { period: PlanPeriod; balance: number }) {
  const theme = useTheme();
  const living = period.lines.filter(({ kind, due }) => kind === 'vivir' && due === null);
  const livingTotal = living.reduce((sum, { amount }) => sum + amount, 0);
  const setAside = period.lines.reduce((sum, { amount }) => sum + amount, 0) - livingTotal;
  return (
    <>
      <HeroCard label={`Puedes gastar hasta el ${formatDate(period.end)}`} cents={livingTotal + period.leftover} />
      <Card>
        {living.map(({ id, name, amount }) => (
          <AmountRow key={id} label={name} value={money(amount)} />
        ))}
        <AmountRow label="Sobrante" value={money(period.leftover)} />
        <View style={[styles.separator, { borderTopColor: theme.border }]} />
        <AmountRow label="Apartado para pagos y ahorro" value={money(setAside)} />
        <AmountRow label="Colchón, para imprevistos" value={money(period.cushion)} />
        <AmountRow label="En tus cuentas de uso diario" value={money(balance)} strong />
      </Card>
    </>
  );
}

export function HomeScreen() {
  const router = useRouter();
  const { data, loading, error, reload } = useFocusLoad(loadHome, 'No se pudo cargar tu resumen.');
  const actions = useScheduleActions(reload);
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
      {error ? <ErrorState message={error} onRetry={() => void reload()} /> : null}
      {loading && !data ? <LoadingState message="Calculando tu dinero..." /> : null}

      {data ? (
        <>
          {current ? (
            <SpendCard period={current} balance={data.plan.balance} />
          ) : (
            <HeroCard label="En tus cuentas de uso diario" cents={data.plan.balance} />
          )}

          {current?.atRisk.map(({ name, due, missing }) => (
            <Card key={`${name}:${due}`} onPress={() => router.push('/plan')}>
              <ThemedText type="smallBold" themeColor="danger">
                {`${name} (${formatDate(due)}) en riesgo: faltan ${money(missing)}`}
              </ThemedText>
            </Card>
          ))}
          <SetupSteps setup={data.setup} />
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

          {actions.last ? (
            <UndoCard label={actions.last.label} onUndo={actions.last.undo} disabled={actions.saving} />
          ) : null}
          {actions.error ? <ErrorState message={actions.error} /> : null}
          {data.payments.length + data.cards.length > 0 ? <ThemedText type="heading">Pagos de este periodo</ThemedText> : null}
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
            <ScheduleCard key={`${payment.id}:${payment.proxima_fecha}`} {...actions.cardProps(payment)} />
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
  separator: { borderTopWidth: StyleSheet.hairlineWidth, marginVertical: 8 },
  transfer: { gap: 6, marginTop: 8 },
});
