import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import {
  Button,
  Card,
  CategoryIcon,
  CategoryPicker,
  ConfirmModal,
  EmptyState,
  ErrorState,
  LoadingState,
  MoneyInput,
  ProgressBar,
  ScreenContainer,
} from '@/components/ui';
import { Palette } from '@/constants/theme';
import { useCategories } from '@/features/categories/useCategories';
import { useTheme } from '@/hooks/use-theme';
import { todayIso } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatters';
import { isPositiveAmount } from '@/lib/validators';
import type { Presupuesto } from '@/types/database';

import { getMonthLabel, monthIso, shiftMonth } from './calculations';
import { useBudgets } from './hooks/useBudgets';
import { deleteBudget, saveBudget } from './service';

type FormState = {
  budget: Presupuesto | null;
  categoryId: string | null;
  amount: number | null;
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Ocurrió un error inesperado.';
}

export function BudgetsScreen() {
  const theme = useTheme();
  const currentMonth = monthIso(
    Number(todayIso().slice(0, 4)),
    Number(todayIso().slice(5, 7)),
  );
  const [month, setMonth] = useState(currentMonth);
  const [form, setForm] = useState<FormState | null>(null);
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

  const categoryNames = new Map(
    categories.map((category) => [category.id, category]),
  );
  const existingCategoryIds = new Set(
    overviews
      .map((overview) => overview.budget.categoria_id)
      .filter((id): id is string => id !== null),
  );
  const hasGeneralBudget = overviews.some(
    (overview) => overview.budget.categoria_id === null,
  );
  const availableCategories = categories.filter(
    (category) => !existingCategoryIds.has(category.id),
  );
  const pickerCategories = form?.budget?.categoria_id
    ? categories.filter(
        (category) =>
          category.id === form.budget?.categoria_id ||
          !existingCategoryIds.has(category.id),
      )
    : availableCategories;

  function openForm(budget?: Presupuesto) {
    setActionError(null);
    setForm({
      budget: budget ?? null,
      categoryId: budget?.categoria_id ?? null,
      amount: budget?.monto_limite ?? null,
    });
  }

  async function saveForm() {
    if (!form || !isPositiveAmount(form.amount)) return;

    setSaving(true);
    setActionError(null);

    try {
      await saveBudget(
        {
          monto_limite: form.amount,
          mes: month,
          categoria_id: form.categoryId,
        },
        form.budget?.id,
      );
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
      setBudgetToDelete(null);
      if (form?.budget?.id === budgetToDelete.id) setForm(null);
      await reload();
    } catch (deleteError) {
      setBudgetToDelete(null);
      setActionError(getErrorMessage(deleteError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScreenContainer scroll>
      <ThemedText type="subtitle">Presupuestos</ThemedText>

      <View style={styles.monthRow}>
        <Pressable
          accessibilityRole="button"
          onPress={() => setMonth((current) => shiftMonth(current, -1))}
          style={[styles.monthArrow, { backgroundColor: theme.backgroundElement }]}>
          <Text style={[styles.arrowText, { color: theme.text }]}>‹</Text>
        </Pressable>
        <Text style={[styles.monthTitle, { color: theme.text }]}>
          {getMonthLabel(month)}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => setMonth((current) => shiftMonth(current, 1))}
          style={[styles.monthArrow, { backgroundColor: theme.backgroundElement }]}>
          <Text style={[styles.arrowText, { color: theme.text }]}>›</Text>
        </Pressable>
      </View>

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
            <Card>
              <ThemedText type="subtitle">
                {form.budget ? 'Editar presupuesto' : 'Nuevo presupuesto'}
              </ThemedText>

              {!form.budget ? (
                <View style={styles.choiceRow}>
                  <Button
                    label="General"
                    variant={form.categoryId === null ? 'primary' : 'secondary'}
                    onPress={() => setForm({ ...form, categoryId: null })}
                    disabled={hasGeneralBudget}
                  />
                  <Button
                    label="Por categoría"
                    variant={form.categoryId !== null ? 'primary' : 'secondary'}
                    onPress={() =>
                      setForm({
                        ...form,
                        categoryId: availableCategories[0]?.id ?? null,
                      })
                    }
                    disabled={availableCategories.length === 0}
                  />
                </View>
              ) : null}

              {form.categoryId !== null ? (
                categoriesLoading ? (
                  <LoadingState message="Cargando categorías..." />
                ) : (
                  <CategoryPicker
                    label="Categoría"
                    categories={pickerCategories}
                    value={form.categoryId}
                    onChange={(categoryId) =>
                      setForm({ ...form, categoryId })
                    }
                  />
                )
              ) : null}

              <MoneyInput
                label="Monto límite"
                value={form.amount}
                onChange={(amount) => setForm({ ...form, amount })}
                error={
                  form.amount !== null && !isPositiveAmount(form.amount)
                    ? 'El monto debe ser mayor que cero.'
                    : undefined
                }
              />

              {actionError ? <ErrorState message={actionError} /> : null}

              <Button
                label={form.budget ? 'Guardar cambios' : 'Crear presupuesto'}
                onPress={() => void saveForm()}
                loading={saving}
                disabled={
                  saving ||
                  categoriesLoading ||
                  !isPositiveAmount(form.amount) ||
                  (form.categoryId !== null && form.categoryId === '')
                }
              />

              {form.budget ? (
                <Button
                  label="Eliminar presupuesto"
                  variant="danger"
                  onPress={() => setBudgetToDelete(form.budget)}
                  disabled={saving}
                />
              ) : null}

              <Button
                label="Cancelar"
                variant="secondary"
                onPress={() => {
                  setForm(null);
                  setActionError(null);
                }}
                disabled={saving}
              />
            </Card>
          ) : (
            <View style={styles.actions}>
              {!hasGeneralBudget ? (
                <Button
                  label="Agregar presupuesto general"
                  onPress={() => openForm()}
                />
              ) : null}
              {availableCategories.length > 0 ? (
                <Button
                  label="Agregar por categoría"
                  variant="secondary"
                  onPress={() => {
                    openForm();
                    setForm({
                      budget: null,
                      categoryId: availableCategories[0].id,
                      amount: null,
                    });
                  }}
                />
              ) : null}
            </View>
          )}

          {overviews.length === 0 && !form ? (
            <EmptyState
              message="No hay presupuestos para este mes. Agrega un límite general o por categoría."
            />
          ) : (
            overviews.map((overview) => {
              const category = overview.budget.categoria_id
                ? categoryNames.get(overview.budget.categoria_id)
                : null;
              const exceeded = overview.remaining < 0;
              const remainingText = exceeded
                ? `Excedido ${formatCurrency(Math.abs(overview.remaining))}`
                : `Restante ${formatCurrency(overview.remaining)}`;

              return (
                <Card
                  key={overview.budget.id}
                  onPress={() => openForm(overview.budget)}>
                  <View style={styles.cardHeader}>
                    <View style={styles.categoryTitle}>
                      {category ? (
                        <CategoryIcon
                          clave={category.icono}
                          size={22}
                          color={theme.text}
                        />
                      ) : null}
                      <ThemedText type="smallBold">
                        {category?.nombre ?? 'Presupuesto general'}
                      </ThemedText>
                    </View>
                    <Text style={[styles.limitText, { color: theme.text }]}>
                      {formatCurrency(overview.budget.monto_limite)}
                    </Text>
                  </View>
                  <ProgressBar
                    value={overview.spent}
                    max={overview.budget.monto_limite}
                  />
                  <View style={styles.cardFooter}>
                    <Text style={{ color: theme.textSecondary }}>
                      Usado {formatCurrency(overview.spent)}
                    </Text>
                    <Text
                      style={{
                        color: exceeded ? Palette.danger : theme.textSecondary,
                        fontWeight: '600',
                      }}>
                      {remainingText}
                    </Text>
                  </View>
                </Card>
              );
            })
          )}
        </>
      )}

      <ConfirmModal
        visible={budgetToDelete !== null}
        title="¿Eliminar este presupuesto?"
        message="Esta acción no se puede deshacer."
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
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthArrow: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowText: {
    fontSize: 32,
    lineHeight: 36,
  },
  monthTitle: {
    fontSize: 18,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  actions: {
    gap: 8,
  },
  choiceRow: {
    flexDirection: 'row',
    gap: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  categoryTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  limitText: {
    fontWeight: '700',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
});
