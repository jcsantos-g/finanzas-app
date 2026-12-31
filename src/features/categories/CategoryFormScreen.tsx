import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import {
  Button,
  CategoryPicker,
  ConfirmModal,
  ErrorState,
  LoadingState,
  ScreenContainer,
  TextField,
} from '@/components/ui';
import { useFocusLoad } from '@/hooks/use-focus-load';
import { getErrorMessage } from '@/lib/errors';

import { ICON_OPTIONS } from './labels';
import { deleteCategory, listCategories, saveCategory } from './service';

export function CategoryFormScreen() {
  const router = useRouter();
  const { id, type } = useLocalSearchParams<{ id?: string; type?: string }>();
  const tipo = type === 'ingreso' ? 'ingreso' : 'gasto';
  const load = useCallback(async () => {
    if (!id) return { category: null };
    const category = (await listCategories(tipo)).find((item) => item.id === id);
    if (!category) throw new Error('No se encontró la categoría.');
    return { category };
  }, [id, tipo]);
  const { data, error: loadError, reload } = useFocusLoad(load, 'No se pudo cargar la categoría.');
  const [changes, setChanges] = useState<{ nombre?: string; icono?: string }>({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!data) {
    return (
      <ScreenContainer>
        {loadError ? (
          <ErrorState message={loadError} onRetry={() => void reload()} />
        ) : (
          <LoadingState message="Cargando categoría..." />
        )}
      </ScreenContainer>
    );
  }

  const { category } = data;
  const nombre = changes.nombre ?? category?.nombre ?? '';
  const icono = changes.icono ?? category?.icono ?? null;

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

  return (
    <ScreenContainer scroll>
      <TextField
        label="Nombre"
        value={nombre}
        onChangeText={(value) => setChanges({ ...changes, nombre: value })}
        placeholder={tipo === 'ingreso' ? 'Ej. Freelance' : 'Ej. Gimnasio'}
        maxLength={60}
        autoCapitalize="sentences"
      />
      <CategoryPicker
        label="Ícono"
        categories={ICON_OPTIONS[tipo].map((option) => ({ ...option, icono: option.id }))}
        value={icono}
        onChange={(value) => setChanges({ ...changes, icono: value })}
      />
      {error ? <ErrorState message={error} /> : null}
      <Button
        label="Guardar"
        loading={saving}
        disabled={nombre.trim() === ''}
        onPress={() => void run(() => saveCategory(category?.id ?? null, { nombre, icono, tipo }))}
      />
      {category ? (
        <Button label="Eliminar" variant="danger" disabled={saving} onPress={() => setConfirmDelete(true)} />
      ) : null}
      <ConfirmModal
        visible={confirmDelete}
        title="¿Eliminar esta categoría?"
        message="Solo se puede eliminar si nunca se usó."
        confirmLabel="Eliminar"
        destructive
        loading={saving}
        onConfirm={() => {
          if (category) void run(() => deleteCategory(category.id));
        }}
        onCancel={() => setConfirmDelete(false)}
      />
    </ScreenContainer>
  );
}
