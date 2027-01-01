import { useRouter } from 'expo-router';
import { Fragment, useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { ConfirmModal, ErrorState, iconNameForCategory, ListGroup, ListItem } from '@/components/ui';
import { deleteTransfer } from '@/features/accounts/service';
import { getErrorMessage } from '@/lib/errors';
import { formatCurrency, formatDay } from '@/lib/formatters';

import { groupByDay, type MovementRow } from '../movement-list';

type Props = {
  rows: MovementRow[];
  /** Se llama después de eliminar un traspaso. */
  onChanged: () => Promise<void>;
};

/** Movimientos agrupados por día. Tocar uno lo abre; un traspaso solo se puede eliminar. */
export function MovementList({ rows, onChanged }: Props) {
  const router = useRouter();
  const [toDelete, setToDelete] = useState<MovementRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirmDelete(row: MovementRow) {
    setSaving(true);
    setError(null);
    try {
      await deleteTransfer(row.id);
    } catch (e) {
      setError(getErrorMessage(e));
    }
    setToDelete(null);
    await onChanged();
    setSaving(false);
  }

  function pressHandler(row: MovementRow) {
    const { kind, id, editable } = row;
    if (kind === 'traspaso') return () => setToDelete(row);
    if (!editable) return undefined;
    return () => router.push({ pathname: '/transaction-form', params: { type: kind, id } });
  }

  return (
    <>
      {error ? <ErrorState message={error} /> : null}
      {groupByDay(rows).map((day) => (
        <Fragment key={day.date}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            {formatDay(day.date)}
          </ThemedText>
          <ListGroup>
            {day.rows.map((row) => (
              <ListItem
                key={row.id}
                icon={row.kind === 'traspaso' ? 'swap-horizontal' : iconNameForCategory(row.categoryIcon)}
                title={row.title}
                subtitle={row.details || undefined}
                rightText={`${row.sign}${formatCurrency(row.amount)}`}
                rightColor={row.kind === 'ingreso' ? 'success' : undefined}
                onPress={pressHandler(row)}
              />
            ))}
          </ListGroup>
        </Fragment>
      ))}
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
    </>
  );
}
