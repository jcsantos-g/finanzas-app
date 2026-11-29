import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, CategoryPicker, ErrorState, LoadingState, MoneyInput } from '@/components/ui';
import { isPositiveAmount } from '@/lib/validators';
import type { Categoria, Presupuesto } from '@/types/database';

export type BudgetFormState = {
  /** null al crear uno nuevo. */
  budget: Presupuesto | null;
  categoryId: string | null;
  amount: number | null;
};

type Props = {
  form: BudgetFormState;
  onChange: (form: BudgetFormState) => void;
  /** Categorías de gasto que todavía no tienen presupuesto en el mes. */
  availableCategories: Categoria[];
  /** Categorías que se pueden elegir: las disponibles y la del presupuesto que se edita. */
  pickerCategories: Categoria[];
  categoriesLoading: boolean;
  hasGeneralBudget: boolean;
  saving: boolean;
  error: string | null;
  onSave: () => void;
  onDelete: () => void;
  onCancel: () => void;
};

export function BudgetForm({
  form,
  onChange,
  availableCategories,
  pickerCategories,
  categoriesLoading,
  hasGeneralBudget,
  saving,
  error,
  onSave,
  onDelete,
  onCancel,
}: Props) {
  const isNew = form.budget === null;

  return (
    <Card>
      <ThemedText type="subtitle">{isNew ? 'Nuevo presupuesto' : 'Editar presupuesto'}</ThemedText>

      {isNew ? (
        <View style={styles.choices}>
          <Button
            label="General"
            variant={form.categoryId === null ? 'primary' : 'secondary'}
            onPress={() => onChange({ ...form, categoryId: null })}
            disabled={hasGeneralBudget}
          />
          <Button
            label="Por categoría"
            variant={form.categoryId !== null ? 'primary' : 'secondary'}
            onPress={() => onChange({ ...form, categoryId: availableCategories[0]?.id ?? null })}
            disabled={availableCategories.length === 0}
          />
        </View>
      ) : null}

      {form.categoryId !== null ? (
        categoriesLoading ? (
          <LoadingState message="Cargando categorías..." />
        ) : (
          <CategoryPicker
            categories={pickerCategories}
            value={form.categoryId}
            onChange={(categoryId) => onChange({ ...form, categoryId })}
          />
        )
      ) : null}

      <MoneyInput
        label="Monto límite"
        value={form.amount}
        onChange={(amount) => onChange({ ...form, amount })}
        error={form.amount !== null && !isPositiveAmount(form.amount) ? 'El monto debe ser mayor que cero.' : undefined}
      />

      {error ? <ErrorState message={error} /> : null}

      <Button
        label={isNew ? 'Crear presupuesto' : 'Guardar cambios'}
        onPress={onSave}
        loading={saving}
        disabled={categoriesLoading || !isPositiveAmount(form.amount)}
      />
      {!isNew ? <Button label="Eliminar presupuesto" variant="danger" onPress={onDelete} disabled={saving} /> : null}
      <Button label="Cancelar" variant="secondary" onPress={onCancel} disabled={saving} />
    </Card>
  );
}

const styles = StyleSheet.create({
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
