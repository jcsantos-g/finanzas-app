import type { Presupuesto } from '@/types/database';

import {
  buildBudgetOverview,
  getMonthLabel,
  monthIso,
  shiftMonth,
  spentForBudget,
  sumAmounts,
} from '../calculations';

function makeBudget(overrides: Partial<Presupuesto> = {}): Presupuesto {
  return {
    id: 'budget-1',
    usuario_id: 'user-1',
    categoria_id: null,
    monto_limite: 1000,
    mes: '2026-11-01',
    creado_en: '2026-11-01',
    ...overrides,
  };
}

describe('budget calculations', () => {
  it('cambia de mes preservando el primer día', () => {
    expect(monthIso(2026, 3)).toBe('2026-03-01');
    expect(shiftMonth('2026-01-01', -1)).toBe('2025-12-01');
    expect(shiftMonth('2026-12-01', 1)).toBe('2027-01-01');
  });

  it('calcula usado, restante y porcentaje', () => {
    const overview = buildBudgetOverview(makeBudget(), 650);

    expect(overview.spent).toBe(650);
    expect(overview.remaining).toBe(350);
    expect(overview.percentage).toBe(65);
  });

  it('marca el restante negativo al exceder el límite', () => {
    const overview = buildBudgetOverview(makeBudget({ monto_limite: 500 }), 725);

    expect(overview.remaining).toBe(-225);
    expect(overview.percentage).toBe(145);
  });

  it('no marca como excedido un gasto con decimales igual al límite', () => {
    const spent = sumAmounts([0.1, 0.2]);

    expect(spent).toBe(0.3);
    expect(buildBudgetOverview(makeBudget({ monto_limite: 0.3 }), spent).remaining).toBe(0);
  });

  it('suma todos los gastos en el general y solo los suyos en uno por categoría', () => {
    const totals = new Map([
      ['food', 80.1],
      ['transport', 20.2],
    ]);

    expect(spentForBudget(makeBudget(), totals)).toBe(100.3);
    expect(spentForBudget(makeBudget({ categoria_id: 'food' }), totals)).toBe(80.1);
    expect(spentForBudget(makeBudget({ categoria_id: 'health' }), totals)).toBe(0);
  });

  it('escribe el mes con mayúscula solo al inicio', () => {
    expect(getMonthLabel('2026-11-01')).toBe('Noviembre de 2026');
  });
});
