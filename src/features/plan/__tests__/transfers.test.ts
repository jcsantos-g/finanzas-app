import type { PlanLine } from '../allocation';
import { suggestTransfers } from '../transfers';

const line = (id: string, amount: number): PlanLine => ({
  kind: 'pago', id, name: id, due: '2026-03-20', amount, total: amount, earlier: 0, isTreat: false, pinned: false,
});
const accountOf = ({ id }: PlanLine) => id;

describe('suggestTransfers (C-06)', () => {
  it('no sugiere nada si cada cuenta alcanza', () => {
    const accounts = [{ id: 'a', balance: 100, incoming: 0 }, { id: 'b', balance: 50, incoming: 0 }];
    expect(suggestTransfers(accounts, [line('a', 80), line('b', 50)], accountOf)).toEqual([]);
  });

  it('completa lo que falta desde las cuentas con más dinero libre', () => {
    const accounts = [
      { id: 'a', balance: 100, incoming: 0 },
      { id: 'b', balance: 10, incoming: 0 },
      { id: 'c', balance: 30, incoming: 0 },
    ];
    expect(suggestTransfers(accounts, [line('a', 40), line('b', 95)], accountOf)).toEqual([
      { from: 'a', to: 'b', amount: 60 },
      { from: 'c', to: 'b', amount: 25 },
    ]);
  });

  it('cuenta los ingresos por llegar, pero no pasa dinero que aún no está', () => {
    const accounts = [{ id: 'a', balance: 5, incoming: 100 }, { id: 'b', balance: 0, incoming: 0 }];
    expect(suggestTransfers(accounts, [line('a', 90), line('b', 20)], accountOf)).toEqual([
      { from: 'a', to: 'b', amount: 5 },
    ]);
  });
});
