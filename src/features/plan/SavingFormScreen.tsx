import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import {
  Button,
  ConfirmModal,
  EmptyState,
  ErrorState,
  LoadingState,
  MoneyInput,
  OptionSelector,
  ScreenContainer,
  TextField,
} from '@/components/ui';
import { listAccounts } from '@/features/accounts/service';
import { useFocusLoad } from '@/hooks/use-focus-load';
import { getErrorMessage } from '@/lib/errors';
import { isPositiveAmount } from '@/lib/validators';

import { deleteSaving, listSavings, saveSaving, type SavingFields } from './service';

type Form = Omit<SavingFields, 'monto_mensual'> & { monto_mensual: number | null };

export function SavingFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = useCallback(async () => {
    const [savings, accounts] = await Promise.all([listSavings(), listAccounts()]);
    const item = savings.find((other) => other.id === id) ?? null;
    if (id && !item) throw new Error('No se encontró. Es posible que se haya eliminado.');
    const active = accounts.filter(({ activa }) => activa);
    return {
      item,
      origins: active.filter(({ tipo }) => tipo === 'diaria' || tipo === 'efectivo'),
      destinations: active.filter(({ tipo }) => tipo === 'ahorro'),
    };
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

  const { item, origins, destinations } = data;
  if (origins.length === 0 || destinations.length === 0) {
    return (
      <ScreenContainer>
        <EmptyState
          message={
            destinations.length === 0
              ? 'Primero crea la cuenta de ahorro donde guardas el dinero.'
              : 'Primero crea una cuenta diaria o de efectivo.'
          }
          actionLabel="Crear cuenta"
          onAction={() => router.push('/account-form')}
        />
      </ScreenContainer>
    );
  }

  const form: Form = {
    nombre: item?.nombre ?? '',
    monto_mensual: item?.monto_mensual ?? null,
    cuenta_origen_id: item?.cuenta_origen_id ?? origins[0].id,
    cuenta_destino_id: item?.cuenta_destino_id ?? destinations[0].id,
    partes_iguales: item?.partes_iguales ?? false,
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
    const { nombre, monto_mensual, ...rest } = form;
    if (nombre.trim() === '') throw new Error('Escribe un nombre.');
    if (!isPositiveAmount(monto_mensual)) throw new Error('El monto debe ser mayor que cero.');
    await saveSaving(item, { ...rest, nombre: nombre.trim(), monto_mensual });
  }

  return (
    <ScreenContainer scroll>
      <TextField
        label="Nombre"
        value={form.nombre}
        onChangeText={(nombre) => update({ nombre })}
        placeholder="Ej. Viaje"
        maxLength={60}
        autoCapitalize="sentences"
      />
      <MoneyInput
        label="¿Cuánto al mes?"
        value={form.monto_mensual}
        onChange={(monto_mensual) => update({ monto_mensual })}
      />
      <OptionSelector
        label="¿Dónde lo guardas?"
        options={destinations.map((account) => ({ value: account.id, label: account.nombre }))}
        value={form.cuenta_destino_id}
        onChange={(cuenta_destino_id) => update({ cuenta_destino_id })}
      />
      {origins.length > 1 ? (
        <OptionSelector
          label="¿De qué cuenta sale?"
          options={origins.map((account) => ({ value: account.id, label: account.nombre }))}
          value={form.cuenta_origen_id}
          onChange={(cuenta_origen_id) => update({ cuenta_origen_id })}
        />
      ) : null}
      <OptionSelector
        label="¿De qué ingreso se aparta?"
        options={[
          { value: 'auto', label: 'Del más holgado' },
          { value: 'iguales', label: 'Partes iguales' },
        ]}
        value={form.partes_iguales ? 'iguales' : 'auto'}
        onChange={(value) => update({ partes_iguales: value === 'iguales' })}
      />
      {error ? <ErrorState message={error} /> : null}
      <Button label="Guardar" loading={saving} onPress={() => void run(save)} />
      {item ? (
        <Button label="Eliminar" variant="danger" disabled={saving} onPress={() => setConfirmDelete(true)} />
      ) : null}
      <ConfirmModal
        visible={confirmDelete}
        title="¿Quitar este ahorro del plan?"
        message="El dinero ya guardado sigue en su cuenta."
        confirmLabel="Eliminar"
        destructive
        loading={saving}
        onConfirm={() => {
          if (item) void run(() => deleteSaving(item.id));
        }}
        onCancel={() => setConfirmDelete(false)}
      />
    </ScreenContainer>
  );
}
