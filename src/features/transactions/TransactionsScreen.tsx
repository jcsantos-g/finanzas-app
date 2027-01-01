import { useCallback, useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  OptionSelector,
  ScreenContainer,
  TextField,
} from '@/components/ui';
import { PendingList } from '@/features/plan/components/PendingList';
import { useScheduleActions } from '@/features/plan/hooks';
import { listPending } from '@/features/plan/service';
import { useFocusLoad } from '@/hooks/use-focus-load';
import { addDays, todayIso } from '@/lib/dates';
import { formatDate } from '@/lib/formatters';

import { MovementList } from './components/MovementList';
import { filterMovementRows, type MovementFilter } from './movement-list';
import { loadMovementRows, WINDOW_DAYS } from './service';

const FILTERS: { value: MovementFilter; label: string }[] = [
  { value: 'todo', label: 'Todo' },
  { value: 'gasto', label: 'Gastos' },
  { value: 'ingreso', label: 'Ingresos' },
  { value: 'traspaso', label: 'Traspasos' },
];

/** Gastos, ingresos y traspasos en una sola lista, con búsqueda y filtros. */
export function TransactionsScreen() {
  const [windows, setWindows] = useState(1);
  const [filter, setFilter] = useState<MovementFilter>('todo');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    const from = addDays(todayIso(), -WINDOW_DAYS * windows);
    const [{ rows }, pending] = await Promise.all([loadMovementRows(from), listPending()]);
    return { from, pending, rows };
  }, [windows]);
  const { data, loading, error, reload } = useFocusLoad(load, 'No se pudieron cargar los movimientos.');
  const actions = useScheduleActions(reload);
  const rows = filterMovementRows(data?.rows ?? [], filter, search);

  return (
    <ScreenContainer scroll>
      <PendingList schedules={data?.pending ?? []} actions={actions} />
      {data && data.pending.length > 0 ? <ThemedText type="heading">Registrados</ThemedText> : null}
      <TextField label="Buscar" value={search} onChangeText={setSearch} placeholder="Ej. supermercado" />
      <OptionSelector label="Mostrar" options={FILTERS} value={filter} onChange={setFilter} />
      {error ? <ErrorState message={error} onRetry={() => void reload()} /> : null}
      {loading && !data ? <LoadingState message="Cargando movimientos..." /> : null}

      <MovementList rows={rows} onChanged={reload} />

      {data ? (
        <>
          {rows.length === 0 ? (
            <EmptyState
              message={
                data.rows.length === 0
                  ? 'Aún no hay movimientos. Usa el botón + para registrar uno.'
                  : 'Ningún movimiento coincide con tu búsqueda.'
              }
            />
          ) : null}
          <ThemedText type="small" themeColor="textSecondary">
            Mostrando desde el {formatDate(data.from)}.
          </ThemedText>
          <Button
            label="Ver anteriores"
            variant="secondary"
            loading={loading}
            onPress={() => setWindows((current) => current * 2)}
          />
        </>
      ) : null}
    </ScreenContainer>
  );
}
