import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, ListItem, MoneyInput } from '@/components/ui';
import type { CardStatus } from '@/features/plan/cards';
import { todayIso } from '@/lib/dates';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { isPositiveAmount } from '@/lib/validators';

type Props = { card: CardStatus; disabled: boolean; onPay: (amount: number) => void };

/** Estado de cuenta por pagar. Pagarlo es un traspaso a la tarjeta, no otro gasto (T-03). */
export function CardPayment({ card, disabled, onPay }: Props) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [amount, setAmount] = useState<number | null>((card.statement?.amount ?? 0) / 100);
  if (!card.statement) return null;

  const { due, amount: owed } = card.statement;
  return (
    <Card>
      <ListItem
        title={card.name}
        subtitle={`${due < todayIso() ? 'Vencida' : 'Vence'} · ${formatDate(due)}`}
        rightText={formatCurrency(owed / 100)}
        onPress={() => router.push({ pathname: '/account-form', params: { id: card.id } })}
      />
      {card.owed > owed ? (
        <ThemedText type="small" themeColor="textSecondary">
          {`Con las compras nuevas debes ${formatCurrency(card.owed / 100)}.`}
        </ThemedText>
      ) : null}
      {asking ? <MoneyInput label="¿Cuánto pagaste?" value={amount} onChange={setAmount} /> : null}
      <View style={styles.actions}>
        <Button
          label={asking ? 'Guardar' : 'Ya la pagué'}
          disabled={disabled || (asking && !isPositiveAmount(amount))}
          onPress={() => {
            if (!asking) setAsking(true);
            else if (amount !== null) onPay(amount);
          }}
        />
        {asking ? <Button label="Cancelar" variant="secondary" onPress={() => setAsking(false)} /> : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
});
