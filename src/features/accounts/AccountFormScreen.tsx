import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import {
  Button,
  ConfirmModal,
  ErrorState,
  LoadingState,
  MoneyInput,
  OptionSelector,
  ScreenContainer,
  TextField,
} from '@/components/ui';
import { getErrorMessage } from '@/lib/errors';
import type { TipoCuenta } from '@/types/database';

import { ACCOUNT_TYPE_LABELS, ACCOUNT_TYPE_OPTIONS } from './labels';
import {
  createAccount,
  deleteAccount,
  listAccounts,
  setAccountActive,
  updateAccount,
  type Account,
  type CardFields,
} from './service';

type Form = {
  account: Account | null;
  name: string;
  type: TipoCuenta;
  amount: number | null;
  /** Solo tarjetas. */
  cutDay: string;
  payDay: string;
  payFrom: string | null;
  logsPurchases: boolean;
};

const EMPTY: Form = {
  account: null,
  name: '',
  type: 'diaria',
  amount: null,
  cutDay: '',
  payDay: '',
  payFrom: null,
  logsPurchases: true,
};

function parseDay(text: string, label: string): number {
  const day = Number(text);
  if (!/^\d{1,2}$/.test(text.trim()) || day < 1 || day > 31) throw new Error(`${label}: escribe un día del 1 al 31.`);
  return day;
}

export function AccountFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [form, setForm] = useState<Form | null>(id ? null : EMPTY);
  const [payers, setPayers] = useState<Account[]>([]);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listAccounts()
      .then((accounts) => {
        if (!active) return;
        setPayers(accounts.filter(({ activa, tipo }) => activa && (tipo === 'diaria' || tipo === 'efectivo')));
        if (!id) return;
        const account = accounts.find((item) => item.id === id);
        if (!account) throw new Error('No se encontró la cuenta.');
        // En una tarjeta se escribe lo que se debe, en positivo.
        const amount = account.tipo === 'tarjeta' ? 0 - account.saldo : account.saldo;
        setForm({
          account,
          name: account.nombre,
          type: account.tipo,
          amount,
          cutDay: account.dia_corte?.toString() ?? '',
          payDay: account.dia_pago?.toString() ?? '',
          payFrom: account.cuenta_pago_id,
          logsPurchases: account.anota_compras,
        });
      })
      .catch((e: unknown) => {
        if (active) setError(getErrorMessage(e));
      });
    return () => {
      active = false;
    };
  }, [id]);

  async function run(operation: () => Promise<void>, onDone = () => router.back()) {
    setSaving(true);
    setError(null);
    try {
      await operation();
      onDone();
    } catch (e) {
      setError(getErrorMessage(e));
    }
    setConfirmDelete(false);
    setSaving(false);
  }

  if (!form) {
    return (
      <ScreenContainer>{error ? <ErrorState message={error} /> : <LoadingState message="Cargando cuenta..." />}</ScreenContainer>
    );
  }

  const { account, name, type } = form;
  const isCard = type === 'tarjeta';
  // Si solo registra el total, lo que debe se maneja como un pago y no como saldo.
  const amount = isCard && !form.logsPurchases && !account ? 0 : (form.amount ?? 0);
  const saldo = isCard ? 0 - amount : amount;
  const payFrom = form.payFrom ?? payers.at(0)?.id ?? null;

  function cardFields(current: Form): CardFields | undefined {
    if (!isCard) return undefined;
    if (!current.logsPurchases) {
      return { dia_corte: null, dia_pago: null, cuenta_pago_id: null, anota_compras: false };
    }
    if (!payFrom) throw new Error('Crea primero una cuenta diaria o de efectivo para pagar la tarjeta.');
    return {
      dia_corte: parseDay(current.cutDay, 'Día de corte'),
      dia_pago: parseDay(current.payDay, 'Día de pago'),
      cuenta_pago_id: payFrom,
      anota_compras: true,
    };
  }

  function save(current: Form) {
    const card = isCard ? current : null;
    // Al pasar a registrar solo el total, el siguiente paso es crear ese pago.
    const needsPayment = card !== null && !card.logsPurchases && account?.anota_compras !== false;
    void run(
      async () => {
        const input = { nombre: name, saldo, card: cardFields(current) };
        if (account) await updateAccount(account, input);
        else await createAccount({ ...input, tipo: type });
      },
      needsPayment
        ? () =>
            router.replace({ pathname: '/schedule-form', params: { type: 'gasto', name: `Pago de ${name.trim()}`, variable: 'si' } })
        : undefined,
    );
  }

  return (
    <ScreenContainer scroll>
      <TextField
        label="Nombre"
        value={name}
        onChangeText={(value) => setForm({ ...form, name: value })}
        placeholder="Ej. Banco, billetera"
        maxLength={60}
        autoCapitalize="sentences"
      />
      {account ? (
        <ThemedText themeColor="textSecondary">Tipo: {ACCOUNT_TYPE_LABELS[type]}</ThemedText>
      ) : (
        <OptionSelector
          label="Tipo"
          options={ACCOUNT_TYPE_OPTIONS}
          value={type}
          onChange={(value) => setForm({ ...form, type: value })}
        />
      )}
      {isCard ? (
        <>
          <OptionSelector
            label="¿Cómo la vas a llevar?"
            options={[
              { value: 'si', label: 'Anoto cada compra' },
              { value: 'no', label: 'Solo el total del mes' },
            ]}
            value={form.logsPurchases ? 'si' : 'no'}
            onChange={(value) => setForm({ ...form, logsPurchases: value === 'si' })}
          />
          <ThemedText type="small" themeColor="textSecondary">
            {form.logsPurchases
              ? 'Cada compra aparta su dinero para el pago de la tarjeta. Si compras a cuotas, agrégalo en Pagos como deuda y no lo anotes aquí.'
              : 'Al guardar, crearás un pago con el monto estimado y pondrás el real cada mes.'}
          </ThemedText>
        </>
      ) : null}
      {isCard && !form.logsPurchases && !account ? null : (
        <>
          <MoneyInput
            label={isCard ? '¿Cuánto debes hoy?' : '¿Cuánto tienes hoy?'}
            value={form.amount}
            onChange={(value) => setForm({ ...form, amount: value })}
          />
          <ThemedText type="small" themeColor="textSecondary">
            {account
              ? 'Si no coincide con la realidad, corrígelo aquí. No se crea ningún movimiento.'
              : 'Escribe el saldo real de este momento. No registres de nuevo lo que ya entró o salió.'}
          </ThemedText>
        </>
      )}
      {isCard && form.logsPurchases ? (
        <>
          <TextField
            label="Día de corte"
            value={form.cutDay}
            onChangeText={(cutDay) => setForm({ ...form, cutDay })}
            placeholder="Ej. 20"
            keyboardType="number-pad"
            maxLength={2}
          />
          <TextField
            label="Último día para pagar"
            value={form.payDay}
            onChangeText={(payDay) => setForm({ ...form, payDay })}
            placeholder="Ej. 5"
            keyboardType="number-pad"
            maxLength={2}
          />
          {payers.length > 1 ? (
            <OptionSelector
              label="¿Con qué cuenta la pagas?"
              options={payers.map((item) => ({ value: item.id, label: item.nombre }))}
              value={payFrom ?? ''}
              onChange={(value) => setForm({ ...form, payFrom: value })}
            />
          ) : null}
        </>
      ) : null}

      {error ? <ErrorState message={error} /> : null}
      <Button
        label="Guardar"
        loading={saving}
        disabled={name.trim() === ''}
        onPress={() => save(form)}
      />
      {account ? (
        <>
          <Button
            label={account.activa ? 'Archivar cuenta' : 'Volver a usar'}
            variant="secondary"
            disabled={saving}
            onPress={() => void run(() => setAccountActive(account, !account.activa))}
          />
          <Button label="Eliminar cuenta" variant="danger" disabled={saving} onPress={() => setConfirmDelete(true)} />
        </>
      ) : null}

      <ConfirmModal
        visible={confirmDelete}
        title="¿Eliminar esta cuenta?"
        message="Solo se puede eliminar si nunca se usó. Si tiene historial, archívala."
        confirmLabel="Eliminar"
        destructive
        loading={saving}
        onConfirm={() => {
          if (account) {
            // La pantalla de la cuenta ya no existe: se vuelve a la lista.
            void run(() => deleteAccount(account.id), () => router.dismissTo('/accounts'));
          }
        }}
        onCancel={() => setConfirmDelete(false)}
      />
    </ScreenContainer>
  );
}
