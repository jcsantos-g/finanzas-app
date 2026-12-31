
import { ThemedText } from '@/components/themed-text';
import {
  Button,
  Card,
  CategoryPicker,
  DatePickerField,
  EmptyState,
  ErrorState,
  LoadingState,
  MoneyInput,
  OptionSelector,
  TextField,
} from '@/components/ui';
import { useCategories } from '@/features/categories/useCategories';
import { todayIso } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatters';
import { isPositiveAmount } from '@/lib/validators';
import type { Cuenta, Movimiento, TipoMovimiento } from '@/types/database';

export type TransactionFormState = {
  transaction: Movimiento | null;
  type: TipoMovimiento;
  amount: number | null;
  categoryId: string | null;
  accountId: string;
  date: string;
  description: string;
};

type Props = {
  form: TransactionFormState;
  accounts: Pick<Cuenta, 'id' | 'nombre'>[];
  /** Lo que queda en el plan (T-05), en centavos. */
  limits: { from: string; leftover: number; byCategory: Map<string, number> } | null;
  onChange: (form: TransactionFormState) => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete?: () => void;
  /** Solo al registrar: cambia a pasar dinero entre cuentas. */
  onTransfer: () => void;
  saving: boolean;
  error: string | null;
};

export function TransactionForm({
  form,
  accounts,
  limits,
  onChange,
  onSave,
  onCancel,
  onDelete,
  onTransfer,
  saving,
  error,
}: Props) {
  const { categories, loading, error: categoriesError, reload } =
    useCategories(form.type);

  const options = categories.filter(
    (category) => category.tipo === form.type,
  );

  const categoriesReady = !loading && !categoriesError;
  const isNew = form.transaction === null;
  const futureDate = form.date > todayIso();

  function limitText(): { text: string; over: boolean } | null {
    if (!limits || form.type !== 'gasto' || !form.categoryId || form.date < limits.from) return null;
    const planned = limits.byCategory.get(form.categoryId);
    const left = planned ?? limits.leftover;
    const over = Math.round((form.amount ?? 0) * 100) - left;
    if (over > 0) {
      return { text: `Te pasas por ${formatCurrency(over / 100)} de lo planeado. Tu plan se recalculará.`, over: true };
    }
    return {
      text:
        planned === undefined
          ? `No está en tu dinero para vivir: saldrá de tu sobrante (${formatCurrency(left / 100)}).`
          : `Te quedan ${formatCurrency(left / 100)} para esta categoría.`,
      over: false,
    };
  }
  const limit = limitText();

  return (
    <Card style={{ gap: 16 }}>
      {isNew ? (
        <OptionSelector
          label="¿Qué quieres registrar?"
          options={[
            { value: 'gasto', label: 'Gasto' },
            { value: 'ingreso', label: 'Ingreso extra' },
            { value: 'traspaso', label: 'Traspaso' },
          ]}
          value={form.type as TipoMovimiento | 'traspaso'}
          onChange={(value) => {
            if (value === 'traspaso') onTransfer();
            else if (value !== form.type) onChange({ ...form, type: value, categoryId: null });
          }}
        />
      ) : (
        <ThemedText type="subtitle">
          {form.type === 'ingreso' ? 'Editar ingreso' : 'Editar gasto'}
        </ThemedText>
      )}

      <MoneyInput
        label="Monto"
        value={form.amount}
        onChange={(amount) => onChange({ ...form, amount })}
        error={
          form.amount !== null && !isPositiveAmount(form.amount)
            ? 'El monto debe ser mayor que cero.'
            : undefined
        }
      />

      {categoriesError ? (
        <ErrorState
          message={categoriesError}
          onRetry={() => void reload()}
        />
      ) : null}

      {loading ? (
        <LoadingState message="Cargando categorías" />
      ) : null}

      {categoriesReady && options.length === 0 ? (
        <EmptyState message="No hay categorías disponibles para este tipo de movimiento." />
      ) : null}

      {categoriesReady && options.length > 0 ? (
        <CategoryPicker
          label="Categoría"
          categories={options}
          value={form.categoryId}
          onChange={(categoryId) =>
            onChange({ ...form, categoryId })
          }
        />
      ) : null}

      {limit ? (
        <ThemedText type="small" themeColor={limit.over ? 'warning' : 'textSecondary'}>
          {limit.text}
        </ThemedText>
      ) : null}

      {accounts.length > 1 ? (
        <OptionSelector
          label="Cuenta"
          options={accounts.map(({ id, nombre }) => ({ value: id, label: nombre }))}
          value={form.accountId}
          onChange={(accountId) => onChange({ ...form, accountId })}
        />
      ) : null}

      <DatePickerField
        label="Fecha"
        value={form.date}
        onChange={(date) => onChange({ ...form, date })}
      />

      {futureDate ? (
        <ErrorState message="La fecha del movimiento no puede ser futura. Selecciona hoy o una fecha anterior." />
      ) : null}

      <TextField
        label="Descripción (opcional)"
        value={form.description}
        onChangeText={(description) =>
          onChange({ ...form, description })
        }
        placeholder={
          form.type === 'ingreso'
            ? 'Ej. Sueldo'
            : 'Ej. Compra de alimentos'
        }
        maxLength={200}
      />

      {error ? <ErrorState message={error} /> : null}

      <Button
        label={isNew ? 'Guardar movimiento' : 'Guardar cambios'}
        onPress={onSave}
        loading={saving}
        disabled={
          saving ||
          loading ||
          !form.categoryId ||
          !isPositiveAmount(form.amount) ||
          futureDate
        }
      />

      {!isNew && onDelete ? (
        <Button
          label="Eliminar movimiento"
          variant="secondary"
          onPress={onDelete}
          disabled={saving}
        />
      ) : null}

      <Button
        label="Cancelar"
        variant="secondary"
        onPress={onCancel}
        disabled={saving}
      />
    </Card>
  );
}
