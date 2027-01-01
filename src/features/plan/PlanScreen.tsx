import { useRouter } from 'expo-router';
import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, ConfirmModal, EmptyState, ErrorState, ListGroup, ListItem, LoadingState, ScreenContainer } from '@/components/ui';
import { useFocusLoad } from '@/hooks/use-focus-load';
import { getErrorMessage } from '@/lib/errors';
import { formatCurrency } from '@/lib/formatters';

import type { PlanLine } from './allocation';
import { PlanPeriodCard } from './components/PlanPeriodCard';
import { confirmSaving, loadPlan } from './service';

export function PlanScreen() {
  const router = useRouter();
  const { data, loading, error, reload } = useFocusLoad(loadPlan, 'No se pudo calcular tu plan.');
  const [toConfirm, setToConfirm] = useState<PlanLine | null>(null);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  function openLine({ kind, id }: PlanLine) {
    if (kind === 'tarjeta') router.push({ pathname: '/account-form', params: { id } });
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
          {data.periods.map((period) => (
            <PlanPeriodCard
              key={period.start}
              period={period}
              disabled={saving}
              onPressLine={openLine}
              onConfirmSaving={period.isCurrent ? setToConfirm : undefined}
            />
          ))}
          {data.outside.length > 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              Fuera del plan, por la cuenta que usan: {data.outside.join(', ')}.
            </ThemedText>
          ) : null}

          <ThemedText type="heading">Dinero para vivir, al mes</ThemedText>
          <ListGroup>
            {data.living.map((item) => (
              <ListItem
                key={item.id}
                title={item.nombre}
                subtitle={item.es_gusto ? 'Gusto' : 'Esencial'}
                rightText={formatCurrency(item.monto_mensual)}
                onPress={() => router.push({ pathname: '/living-form', params: { id: item.id } })}
              />
            ))}
          </ListGroup>
          <Button label="Agregar dinero para vivir" variant="secondary" onPress={() => router.push('/living-form')} />

          <ThemedText type="heading">Ahorro, al mes</ThemedText>
          <ListGroup>
            {data.savings.map((item) => (
              <ListItem
                key={item.id}
                title={item.nombre}
                rightText={formatCurrency(item.monto_mensual)}
                onPress={() => router.push({ pathname: '/saving-form', params: { id: item.id } })}
              />
            ))}
          </ListGroup>
          <Button label="Agregar ahorro" variant="secondary" onPress={() => router.push('/saving-form')} />

          <ThemedText type="heading">Ingresos y pagos</ThemedText>
          <ListGroup>
            <ListItem icon="cash-plus" title="Ingresos fijos" onPress={() => router.push('/fixed-incomes')} />
            <ListItem icon="calendar-check" title="Pagos" onPress={() => router.push('/payments')} />
          </ListGroup>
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
