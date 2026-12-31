
import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  Button,
  ConfirmModal,
  ErrorState,
  LoadingState,
  ScreenContainer,
} from '@/components/ui';
import { isUsable, listAccounts, type Account } from '@/features/accounts/service';
import { hasExtraMoneyOptions, loadSpendingLimits } from '@/features/plan/service';
import { todayIso } from '@/lib/dates';
import { getErrorMessage } from '@/lib/errors';
import { isPositiveAmount } from '@/lib/validators';

import {
  createTransaction,
  deleteTransaction,
  getTransaction,
  isEditableTransaction,
  updateTransaction,
} from './service';
import {
  TransactionForm,
  type TransactionFormState,
} from './components/TransactionForm';

export function TransactionFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    id?: string;
    type?: string;
  }>();

  const transactionId = params.id;
  const typeParam = params.type;

  const [form, setForm] = useState<TransactionFormState | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [limits, setLimits] = useState<Awaited<ReturnType<typeof loadSpendingLimits>>>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadForm() {
      setLoading(true);
      setError(null);
      setForm(null);

      if (typeParam !== 'ingreso' && typeParam !== 'gasto') {
        if (active) {
          setError('El tipo de movimiento no es válido.');
          setLoading(false);
        }
        return;
      }

      try {
        const allAccounts = await listAccounts();
        if (transactionId) {
          const transaction = await getTransaction(transactionId);

          if (transaction.tipo !== typeParam) {
            throw new Error('El movimiento no corresponde a esta sección.');
          }

          if (!isEditableTransaction(transaction)) {
            throw new Error(
              'Este movimiento automático no se puede editar.',
            );
          }

          if (active) {
            // Se incluye la cuenta del movimiento aunque esté archivada.
            setAccounts(
              allAccounts.filter((account) => isUsable(account) || account.id === transaction.cuenta_id),
            );
            setForm({
              transaction,
              type: transaction.tipo,
              amount: transaction.monto,
              categoryId: transaction.categoria_id,
              accountId: transaction.cuenta_id,
              date: transaction.fecha,
              description: transaction.descripcion ?? '',
            });
          }
        } else if (active) {
          const available = allAccounts.filter(isUsable);
          if (available.length === 0) {
            throw new Error('Crea una cuenta antes de registrar movimientos.');
          }
          setAccounts(available);
          setForm({
            transaction: null,
            type: typeParam,
            amount: null,
            categoryId: null,
            accountId: available[0].id,
            date: todayIso(),
            description: '',
          });
        }
      } catch (loadError) {
        if (active) {
          setError(getErrorMessage(loadError));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadForm();

    return () => {
      active = false;
    };
  }, [transactionId, typeParam]);

  // El límite sugerido es solo una guía: si no se puede calcular, no se muestra.
  useEffect(() => {
    if (transactionId) return;
    let active = true;
    loadSpendingLimits()
      .then((result) => {
        if (active) setLimits(result);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [transactionId]);

  async function saveForm() {
    if (!form || !form.categoryId || !isPositiveAmount(form.amount)) {
      return;
    }

    if (form.date > todayIso()) {
      setError('La fecha del movimiento no puede ser futura.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const input = {
        tipo: form.type,
        categoria_id: form.categoryId,
        cuenta_id: form.accountId,
        monto: form.amount,
        fecha: form.date,
        descripcion: form.description.trim() || null,
      };

      if (form.transaction) {
        await updateTransaction(form.transaction.id, input);
      } else {
        await createTransaction(input);
        // E-09: si el ingreso extra deja dinero libre, se pregunta qué hacer con él.
        if (input.tipo === 'ingreso' && (await hasExtraMoneyOptions().catch(() => false))) {
          router.replace({ pathname: '/extra-money', params: { amount: String(input.monto) } });
          return;
        }
      }

      router.back();
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function confirmDeletion() {
    if (!form?.transaction) return;

    setSaving(true);
    setError(null);

    try {
      await deleteTransaction(form.transaction.id);
      setConfirmDelete(false);
      router.back();
    } catch (deleteError) {
      setConfirmDelete(false);
      setError(getErrorMessage(deleteError));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <ScreenContainer>
        <LoadingState message="Cargando movimiento..." />
      </ScreenContainer>
    );
  }

  if (error && !form) {
    return (
      <ScreenContainer>
        <ErrorState message={error} />
        <Button
          label="Volver"
          variant="secondary"
          onPress={() => router.back()}
        />
      </ScreenContainer>
    );
  }

  if (!form) return null;

  return (
    <ScreenContainer scroll>
      <TransactionForm
        form={form}
        accounts={accounts}
        limits={limits}
        onChange={setForm}
        onSave={() => void saveForm()}
        onCancel={() => router.back()}
        onTransfer={() => router.replace('/transfer-form')}
        onDelete={
          form.transaction
            ? () => setConfirmDelete(true)
            : undefined
        }
        saving={saving}
        error={error}
      />

      <ConfirmModal
        visible={confirmDelete}
        title="¿Eliminar este movimiento?"
        message="Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        destructive
        loading={saving}
        onConfirm={() => void confirmDeletion()}
        onCancel={() => setConfirmDelete(false)}
      />
    </ScreenContainer>
  );
}
