import { useRouter } from 'expo-router';
import { useCallback } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Button, EmptyState, ErrorState, ListGroup, LoadingState, ScreenContainer, UndoCard } from '@/components/ui';
import { useFocusLoad } from '@/hooks/use-focus-load';
import type { TipoMovimiento } from '@/types/database';

import { AutomaticList } from './components/AutomaticList';
import { ScheduleRow } from './components/ScheduleRow';
import { scheduleFunding } from './funding';
import { useScheduleActions } from './hooks';
import type { Schedule } from './schedule';
import { listRecentAutomatic, listSchedules, loadPlan } from './service';

const TEXTS = {
  ingreso: {
    add: 'Agregar ingreso fijo',
    empty: 'Agrega tu sueldo u otro ingreso que recibas en fechas conocidas.',
  },
  gasto: {
    add: 'Agregar pago',
    empty: 'Agrega tus suscripciones, servicios, alquiler o deudas con su fecha.',
  },
} as const;

/** Lista de ingresos fijos o de pagos, según `tipo`. */
export function SchedulesScreen({ tipo }: { tipo: TipoMovimiento }) {
  const router = useRouter();
  const texts = TEXTS[tipo];
  const load = useCallback(async () => {
    const [schedules, automatic, plan] = await Promise.all([
      listSchedules(tipo),
      listRecentAutomatic(tipo),
      // Sin el plan se muestran igual los pagos; solo falta de qué ingreso salen.
      tipo === 'gasto' ? loadPlan().catch(() => null) : null,
    ]);
    return { schedules, automatic, plan };
  }, [tipo]);
  const { data, loading, error, reload } = useFocusLoad(load, 'No se pudo cargar la lista.');
  const actions = useScheduleActions(reload);

  const schedules = data?.schedules ?? [];
  const active = schedules.filter(({ activo }) => activo);
  const inactive = schedules.filter(({ activo }) => !activo);
  // Al avanzar la fecha se reinicia el monto que se estaba escribiendo.
  const renderSchedule = (schedule: Schedule) => (
    <ScheduleRow
      key={`${schedule.id}:${schedule.proxima_fecha}`}
      {...actions.rowProps(schedule)}
      funding={scheduleFunding(data?.plan ?? null, schedule)}
    />
  );

  return (
    <ScreenContainer scroll>
      <Button
        label={texts.add}
        icon="plus"
        onPress={() => router.push({ pathname: '/schedule-form', params: { type: tipo } })}
      />
      {actions.last ? (
        <UndoCard label={actions.last.label} onUndo={actions.last.undo} disabled={actions.saving} />
      ) : null}
      {actions.error ? <ErrorState message={actions.error} /> : null}
      {error ? <ErrorState message={error} onRetry={() => void reload()} /> : null}
      {loading && !data ? <LoadingState message="Cargando..." /> : null}

      <AutomaticList movements={data?.automatic ?? []} />
      {data && schedules.length === 0 ? <EmptyState message={texts.empty} /> : null}
      {active.length > 0 ? <ThemedText type="heading">Próximas fechas</ThemedText> : null}
      <ListGroup>{active.map(renderSchedule)}</ListGroup>
      {inactive.length > 0 ? <ThemedText type="heading">Pausados o terminados</ThemedText> : null}
      <ListGroup>{inactive.map(renderSchedule)}</ListGroup>
    </ScreenContainer>
  );
}
