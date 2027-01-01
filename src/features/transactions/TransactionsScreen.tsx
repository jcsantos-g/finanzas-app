import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import {
  Button,
  ConfirmModal,
  EmptyState,
  ErrorState,
  iconNameForCategory,
  ListGroup,
  ListItem,
  LoadingState,
  OptionSelector,
  ScreenContainer,
  TextField,
} from '@/components/ui';
import { deleteTransfer, listAccounts, listTransfers } from '@/features/accounts/service';
import { listCategories } from '@/features/categories/service';
import { PendingList } from '@/features/plan/components/PendingList';
import { useScheduleActions } from '@/features/plan/hooks';
import { listPending } from '@/features/plan/service';
import { useFocusLoad } from '@/hooks/use-focus-load';
import { addDays, todayIso } from '@/lib/dates';
import { getErrorMessage } from '@/lib/errors';
import { formatCurrency, formatDate } from '@/lib/formatters';

import { buildMovementRows, filterMovementRows, type MovementFilter, type MovementRow } from './movement-list';
import { listTransactions } from './service';

const FILTERS: { value: MovementFilter; label: string }[] = [
  { value: 'todo', label: 'Todo' },
  { value: 'gasto', label: 'Gastos' },
  { value: 'ingreso', label: 'Ingresos' },
  { value: 'traspaso', label: 'Traspasos' },
];
const WINDOW_DAYS = 90;

/** Gastos, ingresos y traspasos en una sola lista, con búsqueda y filtros. */
export function TransactionsScreen() {
  const router = useRouter();
  const [windows, setWindows] = useState(1);
  const [filter, setFilter] = useState<MovementFilter>('todo');
  const [search, setSearch] = useState('');
  const [toDelete, setToDelete] = useState<MovementRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const from = addDays(todayIso(), -WINDOW_DAYS * windows);
    const [movements, transfers, expenses, incomes, accounts, pending] = await Promise.all([
      listTransactions({ desde: from }),
      listTransfers(from),
      listCategories('gasto'),
      listCategories('ingreso'),
      listAccounts(),
      listPending(),
    ]);
    return { from, pending, rows: buildMovementRows({ movements, transfers, categories: [...expenses, ...incomes], accounts }) };
  }, [windows]);
  const { data, loading, error, reload } = useFocusLoad(load, 'No se pudieron cargar los movimientos.');
  const actions = useScheduleActions(reload);
  const rows = filterMovementRows(data?.rows ?? [], filter, search);

  async function confirmDelete(row: MovementRow) {
    setSaving(true);
    setActionError(null);
    try {
      await deleteTransfer(row.id);
    } catch (e) {
      setActionError(getErrorMessage(e));
    }
    setToDelete(null);
    await reload();
    setSaving(false);
  }

  return (
    <ScreenContainer scroll>
      <PendingList schedules={data?.pending ?? []} actions={actions} />
      {data && data.pending.length > 0 ? <ThemedText type="heading">Registrados</ThemedText> : null}
      <TextField label="Buscar" value={search} onChangeText={setSearch} placeholder="Ej. supermercado" />
      <OptionSelector label="Mostrar" options={FILTERS} value={filter} onChange={setFilter} />
      {actionError ? <ErrorState message={actionError} /> : null}
      {error ? <ErrorState message={error} onRetry={() => void reload()} /> : null}
      {loading && !data ? <LoadingState message="Cargando movimientos..." /> : null}

      <ListGroup>
        {rows.map((row) => (
          <ListItem
            key={row.id}
            icon={row.kind === 'traspaso' ? 'swap-horizontal' : iconNameForCategory(row.categoryIcon)}
            title={row.title}
            subtitle={[formatDate(row.date), row.details].filter(Boolean).join(' · ')}
            rightText={`${row.kind === 'gasto' ? '−' : row.kind === 'ingreso' ? '+' : ''}${formatCurrency(row.amount)}`}
            rightColor={row.kind === 'ingreso' ? 'success' : undefined}
            onPress={
              row.kind === 'traspaso'
                ? () => setToDelete(row)
                : row.editable
                  ? () => router.push({ pathname: '/transaction-form', params: { type: row.kind, id: row.id } })
                  : undefined
            }
          />
        ))}
      </ListGroup>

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

      <ConfirmModal
        visible={toDelete !== null}
        title="¿Eliminar este traspaso?"
        message="El dinero volverá a la cuenta de origen."
        confirmLabel="Eliminar"
        destructive
        loading={saving}
        onConfirm={() => {
          if (toDelete) void confirmDelete(toDelete);
        }}
        onCancel={() => setToDelete(null)}
      />
    </ScreenContainer>
  );
}
