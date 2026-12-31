import { useRouter } from 'expo-router';
import { useState } from 'react';

import {
  Button,
  DatePickerField,
  EmptyState,
  ErrorState,
  LoadingState,
  MoneyInput,
  OptionSelector,
  ScreenContainer,
} from '@/components/ui';
import { useFocusLoad } from '@/hooks/use-focus-load';
import { todayIso } from '@/lib/dates';
import { getErrorMessage } from '@/lib/errors';
import { formatCurrency } from '@/lib/formatters';
import { isPositiveAmount } from '@/lib/validators';

import { createTransfer, isUsable, listAccounts } from './service';

export function TransferFormScreen() {
  const router = useRouter();
  const { data, error: loadError, reload } = useFocusLoad(listAccounts, 'No se pudieron cargar las cuentas.');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [amount, setAmount] = useState<number | null>(null);
  const [date, setDate] = useState(todayIso);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loadError) {
    return (
      <ScreenContainer>
        <ErrorState message={loadError} onRetry={() => void reload()} />
      </ScreenContainer>
    );
  }
  if (!data) {
    return (
      <ScreenContainer>
        <LoadingState message="Cargando cuentas..." />
      </ScreenContainer>
    );
  }

  const accounts = data.filter(isUsable);
  if (accounts.length < 2) {
    return (
      <ScreenContainer>
        <EmptyState message="Necesitas al menos dos cuentas para pasar dinero entre ellas." />
      </ScreenContainer>
    );
  }

  async function save() {
    if (!isPositiveAmount(amount)) return;
    setSaving(true);
    setError(null);
    try {
      await createTransfer({ cuenta_origen_id: from, cuenta_destino_id: to, monto: amount, fecha: date });
      router.back();
    } catch (e) {
      setError(getErrorMessage(e));
    }
    setSaving(false);
  }

  return (
    <ScreenContainer scroll>
      <OptionSelector
        label="Desde"
        options={accounts.map(({ id, nombre, saldo }) => ({ value: id, label: `${nombre} (${formatCurrency(saldo)})` }))}
        value={from}
        onChange={(value) => {
          setFrom(value);
          if (value === to) setTo('');
        }}
      />
      <OptionSelector
        label="Hacia"
        options={accounts.filter(({ id }) => id !== from).map(({ id, nombre }) => ({ value: id, label: nombre }))}
        value={to}
        onChange={setTo}
      />
      <MoneyInput
        value={amount}
        onChange={setAmount}
        error={amount !== null && !isPositiveAmount(amount) ? 'El monto debe ser mayor que cero.' : undefined}
      />
      <DatePickerField value={date} onChange={setDate} />
      {error ? <ErrorState message={error} /> : null}
      <Button
        label="Pasar dinero"
        loading={saving}
        disabled={!from || !to || !isPositiveAmount(amount)}
        onPress={() => void save()}
      />
    </ScreenContainer>
  );
}
