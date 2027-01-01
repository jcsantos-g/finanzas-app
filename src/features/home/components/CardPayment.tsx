import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, ListItem, MoneyInput } from '@/components/ui';
import type { CardStatus } from '@/features/plan/cards';
import { describeFunding, type Funding } from '@/features/plan/funding';
import { todayIso } from '@/lib/dates';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { isPositiveAmount } from '@/lib/validators';

type Props = { card: CardStatus; funding: Funding | null; disabled: boolean; onPay: (amount: number) => void };

/** Estado de cuenta por pagar, como fila de un ListGroup. Pagarlo es un traspaso a la tarjeta, no otro gasto (T-03). */
export function CardPayment({ card, funding, disabled, onPay }: Props) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [amount, setAmount] = useState<number | null>((card.statement?.amount ?? 0) / 100);
  const [open, setOpen] = useState(false);
  if (!card.statement) return null;

  const { due, amount: owed } = card.statement;
  return (
    <View>
      <ListItem
        title={card.name}
        subtitle={`${due < todayIso() ? 'Vencida' : 'Vence'} · ${formatDate(due)}`}
        note={funding ? describeFunding(funding) : undefined}
        rightText={formatCurrency(owed / 100)}
        expanded={open}
        onPress={() => setOpen(!open)}
      />
      {open && card.owed > owed ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.more}>
          {`Con las compras nuevas debes ${formatCurrency(card.owed / 100)}.`}
        </ThemedText>
      ) : null}
      {asking ? <MoneyInput label="¿Cuánto pagaste?" value={amount} onChange={setAmount} /> : null}
      <View style={[styles.actions, asking && styles.asking]}>
        {asking ? (
          <>
            <Button
              label="Guardar"
              small
              disabled={disabled || !isPositiveAmount(amount)}
              onPress={() => {
                if (amount !== null) onPay(amount);
              }}
            />
            <Button label="Cancelar" small variant="secondary" onPress={() => setAsking(false)} />
          </>
        ) : (
          <Button
            label="Marcar pagada"
            icon="check"
            small
            variant={due <= todayIso() ? 'primary' : 'secondary'}
            disabled={disabled}
            onPress={() => setAsking(true)}
          />
        )}
        {open && !asking ? (
          <Button
            label="Ver tarjeta"
            small
            variant="secondary"
            onPress={() => router.push({ pathname: '/account', params: { id: card.id } })}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  more: { paddingBottom: 8 },
  asking: { marginTop: 8 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 12 },
});
