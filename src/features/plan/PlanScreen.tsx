import { useRouter } from 'expo-router';
import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, ConfirmModal, EmptyState, ErrorState, LoadingState, ScreenContainer } from '@/components/ui';
import { useFocusLoad } from '@/hooks/use-focus-load';
import { getErrorMessage } from '@/lib/errors';
import { formatCurrency } from '@/lib/formatters';

import type { PlanLine } from './allocation';
import { MonthCard } from './components/MonthCard';
import { CurrentPeriodCard, LaterPeriodCard, needsAttention } from './components/PlanPeriodCard';
import { PlanShortcuts } from './components/PlanShortcuts';
import { confirmSaving, loadPlan } from './service';

export function PlanScreen() {
  const router = useRouter();
  const { data, loading, error, reload } = useFocusLoad(loadPlan, 'No se pudo calcular tu plan.');
  const [toConfirm, setToConfirm] = useState<PlanLine | null>(null);
  const [showLater, setShowLater] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [current, ...later] = data?.periods ?? [];
  // Un problema más adelante se muestra siempre.
  const visibleLater = later.filter((period, i) => i === 0 || showLater || needsAttention(period));

  function openLine({ kind, id }: PlanLine) {
    if (kind === 'tarjeta') router.push({ pathname: '/account', params: { id } });
    else if (kind === 'pago') router.push({ pathname: '/schedule-form', params: { type: 'gasto', id } });
    else router.push({ pathname: kind === 'vivir' ? '/living-form' : '/saving-form', params: { id } });
  }

  async function confirm(line: PlanLine) {
    const item = data?.savings.find(({ id }) => id === line.id);
    if (!item) return;
    setSaving(true);
    setActionError(null);
    try {
      await confirmSaving(item, line.amount / 100);
    } catch (e) {
      setActionError(getErrorMessage(e));
    }
    setToConfirm(null);
    await reload();
    setSaving(false);
  }

  return (
    <ScreenContainer scroll>
      {actionError ? <ErrorState message={actionError} /> : null}
      {error ? <ErrorState message={error} onRetry={() => void reload()} /> : null}
      {loading && !data ? <LoadingState message="Calculando tu plan..." /> : null}

      {data ? (
        <>
          <PlanShortcuts plan={data} />
          {data.awaitsIncome ? (
            <Card onPress={() => router.push('/')}>
              <ThemedText type="smallBold">Tienes un ingreso por confirmar</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Tu plan no cuenta ese dinero todavía. Confírmalo en Inicio.
              </ThemedText>
            </Card>
          ) : null}
          {data.periods.length === 0 ? (
            <EmptyState
              message="Agrega tus ingresos fijos y la app calculará cuánto apartar de cada uno."
              actionLabel="Agregar ingreso fijo"
              onAction={() => router.push({ pathname: '/schedule-form', params: { type: 'ingreso' } })}
            />
          ) : null}
          {data.months.map((summary) => (
            <MonthCard key={summary.month.month} summary={summary} />
          ))}
          {current ? (
            <CurrentPeriodCard
              period={current}
              disabled={saving}
              onPressLine={openLine}
              onConfirmSaving={setToConfirm}
            />
          ) : null}
          {visibleLater.length > 0 ? <ThemedText type="heading">Próximos ingresos</ThemedText> : null}
          {visibleLater.map((period) => (
            <LaterPeriodCard key={period.start} period={period} onPressLine={openLine} />
          ))}
          {showLater || visibleLater.length < later.length ? (
            <Button
              label={showLater ? 'Ver menos' : 'Ver los siguientes'}
              icon={showLater ? 'chevron-up' : 'chevron-down'}
              small
              variant="secondary"
              onPress={() => setShowLater(!showLater)}
            />
          ) : null}
          {data.outside.length > 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              Fuera del plan, por la cuenta que usan: {data.outside.join(', ')}.
            </ThemedText>
          ) : null}
        </>
      ) : null}

      <ConfirmModal
        visible={toConfirm !== null}
        title="¿Ya pasaste el dinero?"
        message={
          toConfirm
            ? `Se registrará un traspaso de ${formatCurrency(toConfirm.amount / 100)} a tu cuenta de ahorro. La app no mueve dinero del banco.`
            : undefined
        }
        confirmLabel="Sí, ya lo pasé"
        loading={saving}
        onConfirm={() => {
          if (toConfirm) void confirm(toConfirm);
        }}
        onCancel={() => setToConfirm(null)}
      />
    </ScreenContainer>
  );
}
