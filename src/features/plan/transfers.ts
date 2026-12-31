import type { PlanPeriod } from './allocation';

/** Todos los montos en centavos. */
export type AccountMoney = {
  id: string;
  /** Saldo de hoy. */
  balance: number;
  /** Ingresos que llegarán a esta cuenta antes de que termine el periodo. */
  incoming: number;
};

export type SuggestedTransfer = { from: string; to: string; amount: number };

/**
 * Traspasos entre cuentas para gastar, para que cada una tenga lo que saldrá de ella en el
 * periodo (C-06). `accountOf` indica de qué cuenta sale cada línea del plan.
 */
export function suggestTransfers(
  accounts: AccountMoney[],
  lines: PlanPeriod['lines'],
  accountOf: (line: PlanPeriod['lines'][number]) => string | undefined,
): SuggestedTransfer[] {
  const state = accounts.map(({ id, balance, incoming }) => {
    const needed = lines
      .filter((line) => accountOf(line) === id)
      .reduce((sum, { amount }) => sum + amount, 0);
    const spare = balance + incoming - needed;
    // Solo se puede pasar dinero que ya está en la cuenta.
    return { id, missing: Math.max(0, -spare), spare: Math.max(0, Math.min(spare, balance)) };
  });

  const result: SuggestedTransfer[] = [];
  for (const target of state.filter(({ missing }) => missing > 0).sort((a, b) => b.missing - a.missing)) {
    for (const source of [...state].sort((a, b) => b.spare - a.spare)) {
      const amount = Math.min(target.missing, source.spare);
      if (amount <= 0) break;
      result.push({ from: source.id, to: target.id, amount });
      target.missing -= amount;
      source.spare -= amount;
    }
  }
  return result;
}
