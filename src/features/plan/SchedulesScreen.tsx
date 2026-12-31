import { useRouter } from 'expo-router';
import { useCallback } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Button, EmptyState, ErrorState, LoadingState, ScreenContainer, UndoCard } from '@/components/ui';
import { useFocusLoad } from '@/hooks/use-focus-load';
import type { TipoMovimiento } from '@/types/database';

import { AutomaticList } from './components/AutomaticList';
import { ScheduleCard } from './components/ScheduleCard';
import { useScheduleActions } from './hooks';
import type { Schedule } from './schedule';
import { listRecentAutomatic, listSchedules } from './service';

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
    const [schedules, automatic] = await Promise.all([listSchedules(tipo), listRecentAutomatic(tipo)]);
    return { schedules, automatic };
  }, [tipo]);
  const { data, loading, error, reload } = useFocusLoad(load, 'No se pudo cargar la lista.');
  const actions = useScheduleActions(reload);

  const schedules = data?.schedules ?? [];
  const active = schedules.filter(({ activo }) => activo);
  const inactive = schedules.filter(({ activo }) => !activo);
  // Al avanzar la fecha se reinicia el monto que se estaba escribiendo.
  const renderSchedule = (schedule: Schedule) => (
    <ScheduleCard key={`${schedule.id}:${schedule.proxima_fecha}`} {...actions.cardProps(schedule)} />
  );

  return (
    <ScreenContainer scroll>
      <Button
        label={texts.add}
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
      {active.map(renderSchedule)}
      {inactive.length > 0 ? <ThemedText type="heading">Pausados o terminados</ThemedText> : null}
      {inactive.map(renderSchedule)}
    </ScreenContainer>
  );
}
