import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui';
import { formatCurrency } from '@/lib/formatters';

import { accountTotals, type Account } from '../service';

const money = (cents: number) => formatCurrency(cents / 100);

/** Cuánto dinero hay en total, igual en Inicio y en Cuentas. */
export function TotalCard({ accounts, onPress }: { accounts: Account[]; onPress?: () => void }) {
  const { total, daily, savings, owed } = accountTotals(accounts);
  return (
    <Card hero onPress={onPress}>
      <ThemedText type="small" themeColor="onHeroMuted">
        Total en tus cuentas
      </ThemedText>
      <ThemedText type="amount" themeColor="onHero" numberOfLines={1} adjustsFontSizeToFit>
        {money(total)}
      </ThemedText>
      {savings !== 0 ? (
        <ThemedText type="small" themeColor="onHeroMuted">
          {`Diario y efectivo: ${money(daily)} · Ahorro: ${money(savings)}`}
        </ThemedText>
      ) : null}
      {owed > 0 ? (
        <ThemedText type="small" themeColor="onHeroMuted">
          {`Aparte, debes en tarjetas: ${money(owed)}`}
        </ThemedText>
      ) : null}
    </Card>
  );
}
