import {
  buildBudgetOverview,
  monthIso,
  shiftMonth,
} from '../calculations';

describe('budget calculations', () => {
  it('cambia de mes preservando el primer día', () => {
    expect(monthIso(2026, 3)).toBe('2026-03-01');
    expect(shiftMonth('2026-01-01', -1)).toBe('2025-12-01');
    expect(shiftMonth('2026-12-01', 1)).toBe('2027-01-01');
  });

  it('calcula usado, restante y porcentaje', () => {
    const overview = buildBudgetOverview(
      {
        id: 'budget-1',
        usuario_id: 'user-1',
        categoria_id: null,
        monto_limite: 1000,
        mes: '2026-11-01',
        creado_en: '2026-11-01',
      },
      650,
    );

    expect(overview.spent).toBe(650);
    expect(overview.remaining).toBe(350);
    expect(overview.percentage).toBe(65);
  });

  it('marca el restante negativo al exceder el límite', () => {
    const overview = buildBudgetOverview(
      {
        id: 'budget-2',
        usuario_id: 'user-1',
        categoria_id: 'category-1',
        monto_limite: 500,
        mes: '2026-11-01',
        creado_en: '2026-11-01',
      },
      725,
    );

    expect(overview.remaining).toBe(-225);
    expect(overview.percentage).toBe(145);
  });
});
