import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, ConfirmModal, EmptyState, ErrorState, LoadingState, ScreenContainer } from '@/components/ui';
import { useCategories } from '@/features/categories/useCategories';
import { todayIso } from '@/lib/dates';
import { getErrorMessage } from '@/lib/errors';
import { isPositiveAmount } from '@/lib/validators';
import type { Presupuesto } from '@/types/database';

import { getMonthLabel, monthIso, shiftMonth } from './calculations';
import { BudgetCard } from './components/BudgetCard';
import { BudgetForm, type BudgetFormState } from './components/BudgetForm';
import { MonthSelector } from './components/MonthSelector';
import { useBudgets } from './hooks/useBudgets';
import { deleteBudget, saveBudget } from './service';

function currentMonthIso(): string {
  const [year, month] = todayIso().split('-').map(Number);
  return monthIso(year, month);
}

export function BudgetsScreen() {
  const [month, setMonth] = useState(currentMonthIso);
  const [form, setForm] = useState<BudgetFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [budgetToDelete, setBudgetToDelete] = useState<Presupuesto | null>(null);

  const { overviews, loading, error, reload } = useBudgets(month);
  const {
    categories,
    loading: categoriesLoading,
    error: categoriesError,
    reload: reloadCategories,
  } = useCategories('gasto');

  const categoriesById = new Map(categories.map((category) => [category.id, category]));
  const budgetedCategoryIds = new Set(overviews.map((overview) => overview.budget.categoria_id));
  const hasGeneralBudget = overviews.some((overview) => overview.budget.categoria_id === null);
  const availableCategories = categories.filter((category) => !budgetedCategoryIds.has(category.id));
  const pickerCategories = categories.filter(
    (category) => !budgetedCategoryIds.has(category.id) || category.id === form?.budget?.categoria_id,
  );

  function closeForm() {
    setForm(null);
    setActionError(null);
  }

  function openForm(next: BudgetFormState) {
    setActionError(null);
    setForm(next);
  }

  function changeMonth(delta: number) {
    // El formulario pertenece al mes que se está viendo.
    closeForm();
    setMonth((current) => shiftMonth(current, delta));
  }

  async function saveForm() {
    if (!form || !isPositiveAmount(form.amount)) return;

    setSaving(true);
    setActionError(null);
    try {
      await saveBudget({ monto_limite: form.amount, mes: month, categoria_id: form.categoryId }, form.budget?.id);
      setForm(null);
      await reload();
    } catch (saveError) {
      setActionError(getErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function confirmDeletion() {
    if (!budgetToDelete) return;

    setSaving(true);
    setActionError(null);
    try {
      await deleteBudget(budgetToDelete.id);
      setForm(null);
      await reload();
    } catch (deleteError) {
      setActionError(getErrorMessage(deleteError));
    } finally {
      setBudgetToDelete(null);
      setSaving(false);
    }
  }

  return (
    <ScreenContainer scroll>
      <ThemedText type="title">Presupuestos</ThemedText>
      <MonthSelector
        label={getMonthLabel(month)}
        onPrevious={() => changeMonth(-1)}
        onNext={() => changeMonth(1)}
        disabled={saving}
      />

      {loading ? (
        <LoadingState message="Cargando presupuestos..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void reload()} />
      ) : (
        <>
          {categoriesError ? (
            <ErrorState
              message={`No se pudieron cargar las categorías: ${categoriesError}`}
              onRetry={() => void reloadCategories()}
            />
          ) : null}

          {form ? (
            <BudgetForm
              // Reinicia el campo de monto al pasar de un presupuesto a otro.
              key={form.budget?.id ?? 'new'}
              form={form}
              onChange={setForm}
              availableCategories={availableCategories}
              pickerCategories={pickerCategories}
              categoriesLoading={categoriesLoading}
              hasGeneralBudget={hasGeneralBudget}
              saving={saving}
              error={actionError}
              onSave={() => void saveForm()}
              onDelete={() => setBudgetToDelete(form.budget)}
              onCancel={closeForm}
            />
          ) : (
            <View style={styles.actions}>
              {!hasGeneralBudget ? (
                <Button
                  label="Agregar presupuesto general"
                  onPress={() => openForm({ budget: null, categoryId: null, amount: null })}
                />
              ) : null}
              {availableCategories.length > 0 ? (
                <Button
                  label="Agregar por categoría"
                  variant="secondary"
                  onPress={() => openForm({ budget: null, categoryId: availableCategories[0].id, amount: null })}
                />
              ) : null}
            </View>
          )}

          {overviews.length === 0 && !form ? (
            <EmptyState message="No hay presupuestos para este mes. Agrega un límite general o por categoría." />
          ) : (
            overviews.map((overview) => (
              <BudgetCard
                key={overview.budget.id}
                overview={overview}
                category={
                  overview.budget.categoria_id ? categoriesById.get(overview.budget.categoria_id) : undefined
                }
                onPress={() => {
                  if (saving) return;
                  openForm({
                    budget: overview.budget,
                    categoryId: overview.budget.categoria_id,
                    amount: overview.budget.monto_limite,
                  });
                }}
              />
            ))
          )}
        </>
      )}

      <ConfirmModal
        visible={budgetToDelete !== null}
        title="¿Eliminar este presupuesto?"
        message="Esta acción no se puede deshacer. Tus movimientos no se modifican."
        confirmLabel="Eliminar"
        destructive
        loading={saving}
        onConfirm={() => void confirmDeletion()}
        onCancel={() => setBudgetToDelete(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  actions: { gap: 8 },
});
