import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorState, ListGroup, ListItem, LoadingState, ScreenContainer } from '@/components/ui';
import type { CardStatus } from '@/features/plan/cards';
import { loadPlan, spendableNow } from '@/features/plan/service';
import { useFocusLoad } from '@/hooks/use-focus-load';
import { formatCurrency, formatDate } from '@/lib/formatters';

import { ACCOUNT_TYPE_ICONS, ACCOUNT_TYPE_LABELS } from './labels';
import { listAccounts, type Account } from './service';

async function loadAccounts() {
  // Sin el plan se muestran igual los saldos; solo faltan las fechas de pago y el límite.
  const [accounts, plan] = await Promise.all([listAccounts(), loadPlan().catch(() => null)]);
  const current = plan?.periods.at(0);
  return { accounts, cards: plan?.cards ?? [], limit: current ? spendableNow(current) / 100 : null };
}

const cardSummary = ({ statement, dues }: CardStatus) => {
  const next = statement ?? dues.at(0);
  if (!next) return 'Sin deuda';
  return `${statement ? 'Paga' : 'Llevas'} ${formatCurrency(next.amount / 100)} · vence ${formatDate(next.due)}`;
};

const sum = (accounts: Account[]) => accounts.reduce((total, { saldo }) => total + Math.round(saldo * 100), 0) / 100;

export function AccountsScreen() {
  const router = useRouter();
  const { data, loading, error, reload } = useFocusLoad(loadAccounts, 'No se pudieron cargar las cuentas.');

  const accounts = data?.accounts ?? [];
  const active = accounts.filter(({ activa }) => activa);
  const archived = accounts.filter(({ activa }) => !activa);
  function renderAccount(account: Account) {
    const card = data?.cards.find(({ id }) => id === account.id);
    const owes = account.tipo === 'tarjeta' && account.saldo < 0;
    return (
      <ListItem
        key={account.id}
        icon={ACCOUNT_TYPE_ICONS[account.tipo]}
        title={account.nombre}
        subtitle={card ? cardSummary(card) : account.tipo === 'tarjeta' ? 'Tarjeta · solo registras el total' : ACCOUNT_TYPE_LABELS[account.tipo]}
        rightText={formatCurrency(owes ? -account.saldo : account.saldo)}
        rightColor={account.saldo < 0 ? 'danger' : undefined}
        onPress={() => router.push({ pathname: '/account-form', params: { id: account.id } })}
      />
    );
  }

  return (
    <ScreenContainer scroll>
      {error ? <ErrorState message={error} onRetry={() => void reload()} /> : null}
      {loading && !data ? <LoadingState message="Cargando cuentas..." /> : null}

      {data ? (
        <>
          <Card hero>
            <ThemedText type="small" themeColor="onHeroMuted">
              Para usar (diario y efectivo)
            </ThemedText>
            <ThemedText type="amount" themeColor="onHero" numberOfLines={1} adjustsFontSizeToFit>
              {formatCurrency(sum(accounts.filter(({ tipo }) => tipo === 'diaria' || tipo === 'efectivo')))}
            </ThemedText>
            <ThemedText type="small" themeColor="onHeroMuted">
              Ahorro: {formatCurrency(sum(accounts.filter(({ tipo }) => tipo === 'ahorro')))}
            </ThemedText>
          </Card>

          <ListGroup>{active.map(renderAccount)}</ListGroup>
          {data.cards.length > 0 && data.limit !== null ? (
            <ThemedText type="small" themeColor="textSecondary">
              {`Límite sugerido con tarjeta: ${formatCurrency(data.limit)}. Es lo que tu plan deja para gastar hoy, no el límite del banco.`}
            </ThemedText>
          ) : null}
          <Button label="Agregar cuenta" onPress={() => router.push('/account-form')} />
          {active.length > 1 ? (
            <Button
              label="Pasar dinero entre cuentas"
              variant="secondary"
              onPress={() => router.push('/transfer-form')}
            />
          ) : null}

          {archived.length > 0 ? (
            <>
              <ThemedText type="heading">Archivadas</ThemedText>
              <ListGroup>{archived.map(renderAccount)}</ListGroup>
            </>
          ) : null}
        </>
      ) : null}
    </ScreenContainer>
  );
}
