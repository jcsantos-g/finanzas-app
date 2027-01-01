import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorState, ListItem } from '@/components/ui';
import { useAppData } from '@/features/settings/AppDataProvider';
import { CurrencySelector } from '@/features/settings/CurrencySelector';
import { getErrorMessage } from '@/lib/errors';
import { CURRENCIES } from '@/lib/formatters';

export type Setup = {
  currency: boolean;
  accounts: boolean;
  incomes: boolean;
  payments: boolean;
  living: boolean;
  /** La única cuenta del usuario, para abrirla directamente. */
  onlyAccountId: string | null;
};

/** Confirma la moneda sin salir de Inicio. Elegir otra también la confirma. */
function CurrencyStep({ onSaved }: { onSaved: () => void }) {
  const { currency, changeCurrency } = useAppData();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setSaving(true);
    setError(null);
    try {
      await changeCurrency(currency);
      onSaved();
    } catch (e) {
      setError(getErrorMessage(e, 'No se pudo guardar la moneda.'));
    }
    setSaving(false);
  }

  return (
    <View style={styles.currency}>
      <CurrencySelector />
      {error ? <ErrorState message={error} /> : null}
      <Button label={`Usar ${CURRENCIES[currency].label}`} loading={saving} onPress={() => void confirm()} />
    </View>
  );
}

/** Configuración inicial: marca cada paso hecho y señala el siguiente. Desaparece al completarla. */
export function SetupSteps({ setup, onChanged }: { setup: Setup; onChanged: () => void }) {
  const router = useRouter();
  const [showCurrency, setShowCurrency] = useState(false);

  const accountHref: Href = setup.onlyAccountId
    ? { pathname: '/account-form', params: { id: setup.onlyAccountId } }
    : '/accounts';
  const steps: { title: string; subtitle: string; done: boolean; onPress: () => void }[] = [
    {
      title: '1. Elige tu moneda',
      subtitle: 'Se usa en toda la app',
      done: setup.currency,
      onPress: () => (setup.currency ? router.push('/profile') : setShowCurrency((shown) => !shown)),
    },
    {
      title: '2. Pon el saldo de tus cuentas',
      subtitle: 'Lo que tienes hoy',
      done: setup.accounts,
      onPress: () => router.push(accountHref),
    },
    {
      title: '3. Agrega tus ingresos fijos',
      subtitle: 'Cuánto y en qué fechas',
      done: setup.incomes,
      onPress: () => router.push('/fixed-incomes'),
    },
    {
      title: '4. Agrega tus pagos',
      subtitle: 'Servicios, alquiler, deudas',
      done: setup.payments,
      onPress: () => router.push('/payments'),
    },
    {
      title: '5. Define tu dinero para vivir',
      subtitle: 'Comida, transporte, gustos',
      done: setup.living,
      onPress: () => router.push(setup.living ? '/living' : '/living-form'),
    },
  ];
  const next = steps.findIndex(({ done }) => !done);
  if (next < 0) return null;

  return (
    <Card>
      <ThemedText type="heading">Primeros pasos</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {`${steps.filter(({ done }) => done).length} de ${steps.length} listos. Con esto la app arma tu plan.`}
      </ThemedText>
      {steps.map(({ title, subtitle, done, onPress }, i) => (
        <View key={title}>
          <ListItem
            title={title}
            subtitle={subtitle}
            rightText={done ? 'Listo' : i === next ? 'Siguiente' : undefined}
            rightColor={done ? 'success' : 'primary'}
            onPress={onPress}
          />
          {i === 0 && showCurrency && !done ? <CurrencyStep onSaved={onChanged} /> : null}
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  currency: { gap: 12, paddingBottom: 12 },
});
