import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import {
  Button,
  CategoryPicker,
  ConfirmModal,
  ErrorState,
  LoadingState,
  MoneyInput,
  OptionSelector,
  ScreenContainer,
} from '@/components/ui';
import { listAccounts } from '@/features/accounts/service';
import { listCategories } from '@/features/categories/service';
import { useFocusLoad } from '@/hooks/use-focus-load';
import { getErrorMessage } from '@/lib/errors';
import { isPositiveAmount } from '@/lib/validators';

import { deleteLiving, listLiving, saveLiving, type LivingFields } from './service';

type Form = Omit<LivingFields, 'categoria_id' | 'monto_mensual'> & {
  categoria_id: string | null;
  monto_mensual: number | null;
};

export function LivingFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = useCallback(async () => {
    const [living, categories, accounts] = await Promise.all([listLiving(), listCategories('gasto'), listAccounts()]);
    const item = living.find((other) => other.id === id) ?? null;
    if (id && !item) throw new Error('No se encontró. Es posible que se haya eliminado.');
    const used = new Set(living.filter((other) => other.id !== id).map(({ categoria_id }) => categoria_id));
    const spendable = accounts.filter(({ activa, tipo }) => activa && (tipo === 'diaria' || tipo === 'efectivo'));
    if (spendable.length === 0) throw new Error('Crea primero una cuenta diaria o de efectivo.');
    return { item, accounts: spendable, categories: categories.filter((category) => !used.has(category.id)) };
  }, [id]);
  const { data, error: loadError, reload } = useFocusLoad(load, 'No se pudo cargar.');
  const [changes, setChanges] = useState<Partial<Form>>({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!data) {
    return (
      <ScreenContainer>
        {loadError ? (
          <ErrorState message={loadError} onRetry={() => void reload()} />
        ) : (
          <LoadingState message="Cargando..." />
        )}
      </ScreenContainer>
    );
  }

  const { item, accounts, categories } = data;
  const form: Form = {
    categoria_id: item?.categoria_id ?? null,
    cuenta_id: item?.cuenta_id ?? accounts[0].id,
    monto_mensual: item?.monto_mensual ?? null,
    es_gusto: item?.es_gusto ?? false,
    anota_todo: item?.anota_todo ?? false,
    ...changes,
  };
  const update = (next: Partial<Form>) => setChanges({ ...changes, ...next });

  async function run(operation: () => Promise<void>) {
    setSaving(true);
    setError(null);
    try {
      await operation();
      router.back();
    } catch (e) {
      setError(getErrorMessage(e));
    }
    setConfirmDelete(false);
    setSaving(false);
  }

  async function save() {
    const { categoria_id, monto_mensual, ...rest } = form;
    if (!categoria_id) throw new Error('Elige una categoría.');
    if (!isPositiveAmount(monto_mensual)) throw new Error('El monto debe ser mayor que cero.');
    await saveLiving(item?.id ?? null, { ...rest, categoria_id, monto_mensual });
  }

  return (
    <ScreenContainer scroll>
      <CategoryPicker
        categories={categories}
        value={form.categoria_id}
        onChange={(categoria_id) => update({ categoria_id })}
      />
      <MoneyInput
        label="¿Cuánto al mes?"
        value={form.monto_mensual}
        onChange={(monto_mensual) => update({ monto_mensual })}
      />
      <OptionSelector
        label="¿Qué tan necesario es?"
        options={[
          { value: 'esencial', label: 'Esencial' },
          { value: 'gusto', label: 'Es un gusto' },
        ]}
        value={form.es_gusto ? 'gusto' : 'esencial'}
        onChange={(value) => update({ es_gusto: value === 'gusto' })}
      />
      <OptionSelector
        label="¿Vas a anotar todas tus compras?"
        options={[
          { value: 'no', label: 'No' },
          { value: 'si', label: 'Sí' },
        ]}
        value={form.anota_todo ? 'si' : 'no'}
        onChange={(value) => update({ anota_todo: value === 'si' })}
      />
      <ThemedText type="small" themeColor="textSecondary">
        {form.anota_todo
          ? 'Lo que no gastes pasará a tu colchón.'
          : 'Al terminar cada periodo, lo que no anotes se registrará como gastado.'}
      </ThemedText>
      {accounts.length > 1 ? (
        <OptionSelector
          label="¿De qué cuenta sale?"
          options={accounts.map((account) => ({ value: account.id, label: account.nombre }))}
          value={form.cuenta_id}
          onChange={(cuenta_id) => update({ cuenta_id })}
        />
      ) : null}
      {error ? <ErrorState message={error} /> : null}
      <Button label="Guardar" loading={saving} onPress={() => void run(save)} />
      {item ? (
        <Button label="Eliminar" variant="danger" disabled={saving} onPress={() => setConfirmDelete(true)} />
      ) : null}
      <ConfirmModal
        visible={confirmDelete}
        title="¿Quitar de tu plan?"
        message="Los gastos ya registrados se conservan."
        confirmLabel="Eliminar"
        destructive
        loading={saving}
        onConfirm={() => {
          if (item) void run(() => deleteLiving(item.id));
        }}
        onCancel={() => setConfirmDelete(false)}
      />
    </ScreenContainer>
  );
}
