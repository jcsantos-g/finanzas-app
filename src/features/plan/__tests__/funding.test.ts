import { buildPeriods, buildPlan, type IncomeDate, type PaymentInput } from '../allocation';
import { describeFunding, fundingOf } from '../funding';

const income = (name: string, date: string): IncomeDate => ({ id: name + date, name, date, amount: 50000, group: true });
const payment = (id: string, amount: number, dates: string[], extra: Partial<PaymentInput> = {}): PaymentInput => ({
  id,
  name: id,
  amount,
  frequency: 'mensual',
  dates,
  debtLeft: null,
  setAsideBefore: null,
  createdOn: '2026-01-01',
  ...extra,
});

function funding(pay: PaymentInput, balance = 50000, incomes?: IncomeDate[]) {
  const periods = buildPlan({
    today: '2026-03-16',
    balance,
    periods: buildPeriods(
      incomes ?? [
        income('Sueldo', '2026-02-28'),
        income('Sueldo', '2026-03-15'),
        income('Sueldo', '2026-03-30'),
        income('Bono', '2026-04-02'),
        income('Sueldo', '2026-04-15'),
      ],
      '2026-02-28',
    ),
    payments: [pay],
    living: [],
    savings: [],
    cards: [],
    paid: [],
    netSince: () => 0,
    spentOn: () => 0,
    savedSince: () => 0,
    cutFirst: 'gustos',
  });
  return fundingOf(periods, { kind: 'pago', id: pay.id, due: pay.dates[0] });
}

const labels = (result: ReturnType<typeof funding>) => result?.parts.map(({ label, amount }) => [label, amount]);

describe('de qué ingreso se aparta un pago (R-10)', () => {
  it('nombra el último ingreso antes de la fecha, aunque ya se haya recibido', () => {
    const result = funding(payment('Luz', 3000, ['2026-03-20']));
    expect(labels(result)).toEqual([['Sueldo del 15 mar', 3000]]);
    expect(describeFunding(result!)).toBe('Se aparta de Sueldo del 15 mar');
  });

  it('en ingresos agrupados, solo nombra los que llegan antes del pago', () => {
    expect(labels(funding(payment('Luz', 3000, ['2026-04-01'])))).toEqual([['Sueldo del 30 mar', 3000]]);
    expect(labels(funding(payment('Luz', 3000, ['2026-04-10'])))).toEqual([['Sueldo del 30 mar y Bono del 2 abr', 3000]]);
  });

  it('separa lo que pone cada ingreso y lo apartado antes', () => {
    const split = payment('Renta', 20000, ['2026-03-20'], { setAsideBefore: 5000 });
    expect(labels(funding(split))).toEqual([['ingresos anteriores', 5000], ['Sueldo del 15 mar', 15000]]);
    const ahead = payment('Renta', 20000, ['2026-04-05'], { setAsideBefore: 5000 });
    const result = funding(ahead);
    expect(labels(result)?.[0]).toEqual(['Sueldo del 15 mar', 5000]);
    expect(describeFunding(result!)).toBe('Se aparta en 2 partes');
  });

  it('indica cuánto falta y no inventa un ingreso si no hay', () => {
    expect(funding(payment('Renta', 60000, ['2026-03-20']))?.missing).toBe(10000);
    const own = funding(payment('Luz', 3000, ['2026-03-20']), 50000, [income('Sueldo', '2026-03-30')]);
    expect(labels(own)).toEqual([['lo que ya tienes', 3000]]);
  });

  it('devuelve null si el pago no está en el plan', () => {
    expect(fundingOf([], { kind: 'pago', id: 'x', due: '2026-03-20' })).toBeNull();
  });
});
