import type { PaymentInput, PlanInput, PlanPeriod } from '../allocation';
import { buildPeriods } from '../allocation';
import { summarizeMonths, type FixedIncome } from '../month';

const OLD = '2025-06-01';
const incomes: FixedIncome[] = ['2026-03-15', '2026-03-30', '2026-04-15', '2026-04-30'].map((date) => ({
  date,
  amount: 50000,
}));

const payment = (amount: number, dates: string[], extra: Partial<PaymentInput> = {}): PaymentInput => ({
  id: 'p',
  name: 'p',
  amount,
  frequency: 'mensual',
  dates,
  debtLeft: null,
  setAsideBefore: null,
  createdOn: OLD,
  ...extra,
});

function months(changes: Partial<PlanInput> = {}, periods: PlanPeriod[] = []) {
  const input: PlanInput = {
    today: '2026-03-17',
    balance: 0,
    periods: buildPeriods(
      incomes.map((income) => ({ ...income, id: 's', name: 's', group: true })),
      OLD,
    ),
    payments: [],
    living: [],
    savings: [],
    cards: [],
    paid: [],
    netSince: () => 0,
    spentOn: () => 0,
    savedSince: () => 0,
    cutFirst: 'gustos',
    ...changes,
  };
  return summarizeMonths(input, incomes, periods);
}

const planPeriod = (end: string, atRisk: PlanPeriod['atRisk']): PlanPeriod => ({
  start: '2026-03-15',
  end,
  isCurrent: true,
  incomes: [],
  sources: [],
  available: 0,
  lines: [],
  leftover: 0,
  cushion: 0,
  atRisk,
  pinnedProblem: false,
});

describe('summarizeMonths (R-11)', () => {
  it('resta pagos, dinero para vivir y ahorro a los ingresos de cada mes', () => {
    const [march, april] = months({
      payments: [payment(70000, ['2026-04-10'])],
      paid: [{ due: '2026-03-10', paidOn: '2026-03-10', amount: 60000, frequency: 'mensual' }],
      living: [{ id: 'v', name: 'v', monthly: 20000, isTreat: false, createdOn: OLD }],
      savings: [{ id: 'a', name: 'a', monthly: 15000, evenly: false, createdOn: OLD }],
    });
    expect(march).toMatchObject({ income: 100000, payments: 60000, living: 20000, savings: 15000, left: 5000 });
    expect(april).toMatchObject({ month: { year: 2026, month: 4 }, payments: 70000, left: -5000 });
  });

  it('lo vencido cuenta solo en el mes actual, también después de pagarlo', () => {
    const pending = months({ payments: [payment(1000, ['2026-02-20', '2026-03-20', '2026-04-20'])] });
    expect(pending.map(({ payments }) => payments)).toEqual([2000, 1000]);
    const paid = months({
      payments: [payment(1000, ['2026-03-20', '2026-04-20'])],
      paid: [{ due: '2026-02-20', paidOn: '2026-03-17', amount: 1000, frequency: 'mensual' }],
    });
    expect(paid.map(({ payments }) => payments)).toEqual([2000, 1000]);
  });

  it('un pago adelantado cuenta en el mes de su fecha', () => {
    const paid = [{ due: '2026-04-02', paidOn: '2026-03-16', amount: 1000, frequency: 'mensual' as const }];
    expect(months({ paid }).map(({ payments }) => payments)).toEqual([0, 1000]);
  });

  it('un pago anual cuenta solo su parte del mes, antes y después de pagarlo', () => {
    const due = payment(12000, ['2026-03-20', '2027-03-20'], { frequency: 'anual' });
    // Se creó en junio: el primer ciclo se reparte en 10 meses y el siguiente, en 12.
    expect(months({ payments: [due] }).map(({ payments }) => payments)).toEqual([1200, 1000]);
    const paid = months({
      payments: [{ ...due, dates: ['2027-03-20'] }],
      paid: [{ due: '2026-03-20', paidOn: '2026-03-17', amount: 12000, frequency: 'anual', createdOn: OLD }],
    });
    expect(paid.map(({ payments }) => payments)).toEqual([1200, 1000]);
  });

  it('un pago anual recién creado se reparte entre los meses que faltan', () => {
    const payments = [payment(12000, ['2026-05-20'], { frequency: 'anual', createdOn: '2026-03-16' })];
    expect(months({ payments }).map((month) => month.payments)).toEqual([4000, 4000]);
  });

  it('una deuda deja de contar al terminarse', () => {
    const payments = [payment(1000, ['2026-03-20', '2026-04-20'], { debtLeft: 1300 })];
    expect(months({ payments }).map((month) => month.payments)).toEqual([1000, 300]);
  });

  it('el dinero para vivir es proporcional el mes en que se crea', () => {
    const living = [{ id: 'v', name: 'v', monthly: 31000, isTreat: false, createdOn: '2026-03-22' }];
    expect(months({ living }).map((month) => month.living)).toEqual([10000, 31000]);
  });

  it('indica si el plan marca algo en riesgo, o que aún no se sabe', () => {
    const risk = [{ name: 'p', due: '2026-03-20', missing: 1 }];
    expect(months({}, [planPeriod('2026-04-14', risk)]).map(({ atRisk }) => atRisk)).toEqual([true, null]);
    expect(months({}, [planPeriod('2026-05-14', [])]).map(({ atRisk }) => atRisk)).toEqual([false, false]);
  });

  it('sin ingresos fijos no hay resumen', () => {
    expect(months({ periods: [] })).toEqual([]);
  });
});
