import {
  buildPeriods,
  buildPlan,
  livingShare,
  pendingClosings,
  type IncomeDate,
  type LivingInput,
  type PaymentInput,
  type PlanInput,
} from '../allocation';

const OLD = '2025-06-01';

/** Ingresos en días fijos (todos menores que 29) durante 2026, y el 30 como último día en febrero. */
function monthly(id: string, day: number, amount: number, group = true): IncomeDate[] {
  return Array.from({ length: 12 }, (_, i) => {
    const month = String(i + 1).padStart(2, '0');
    const date = `2026-${month}-${String(i === 1 ? Math.min(day, 28) : day).padStart(2, '0')}`;
    return { id, name: id, date, amount: amount * 100, group };
  });
}

function payment(name: string, amount: number, dates: string[], extra: Partial<PaymentInput> = {}): PaymentInput {
  return {
    id: name,
    name,
    amount: amount * 100,
    frequency: 'mensual',
    dates,
    debtLeft: null,
    setAsideBefore: null,
    createdOn: OLD,
    ...extra,
  };
}

const food: LivingInput = { id: 'comida', name: 'Comida', monthly: 12000, isTreat: false, createdOn: OLD };
const treats: LivingInput = { id: 'gustos', name: 'Gustos', monthly: 8000, isTreat: true, createdOn: OLD };
const saving = { id: 'ahorro', name: 'Ahorro', monthly: 10000, evenly: false, createdOn: '2026-03-01' };

function plan(changes: Partial<PlanInput> & { incomes: IncomeDate[] }) {
  const { incomes, ...rest } = changes;
  const today = rest.today ?? '2026-03-15';
  return buildPlan({
    today,
    balance: 0,
    periods: buildPeriods(incomes, OLD),
    payments: [],
    living: [],
    savings: [],
    cards: [],
    spentOn: () => 0,
    savedSince: () => 0,
    paid: [],
    netSince: () => rest.balance ?? 0,
    cutFirst: 'gustos',
    ...rest,
  });
}

const twice = [...monthly('quince', 15, 600), ...monthly('treinta', 30, 400)];
const examplePayments = [
  payment('Suscripción', 20, ['2026-04-05', '2026-05-05']),
  payment('Alquiler', 200, ['2026-04-10', '2026-05-10']),
  payment('Internet', 30, ['2026-03-20', '2026-04-20']),
  payment('Deuda', 150, ['2026-03-30', '2026-04-30']),
];

describe('buildPeriods', () => {
  it('agrupa ingresos con menos de 7 días de diferencia (I-05)', () => {
    const incomes = [...monthly('a', 15, 1), ...monthly('b', 16, 1), ...monthly('c', 21, 1), ...monthly('d', 28, 1)];
    const march = buildPeriods(incomes, OLD).filter(({ start }) => start.startsWith('2026-03'));
    expect(march.map(({ start, end, incomes: group }) => [start, end, group.length])).toEqual([
      ['2026-03-15', '2026-03-27', 3],
      ['2026-03-28', '2026-04-14', 1],
    ]);
  });

  it('no agrupa un ingreso que el usuario separó', () => {
    const periods = buildPeriods([...monthly('a', 15, 1), ...monthly('b', 18, 1, false)], OLD);
    expect(periods.filter(({ start }) => start.startsWith('2026-03'))).toHaveLength(2);
  });

  it('crea un periodo inicial antes del primer ingreso', () => {
    const incomes = twice.filter(({ date }) => date >= '2026-03-15');
    const [first, second] = buildPeriods(incomes, '2026-03-08');
    expect(first).toMatchObject({ start: '2026-03-08', end: '2026-03-14', isInitial: true, periodsInMonth: 2 });
    expect(second).toMatchObject({ indexInMonth: 0, periodsInMonth: 2 });
  });
});

describe('buildPlan', () => {
  it('reproduce el ejemplo de docs/funcionamiento.md', () => {
    const [current, next] = plan({
      incomes: twice,
      balance: 60000,
      payments: examplePayments,
      living: [food, treats],
      savings: [saving],
    });
    expect(current).toMatchObject({ start: '2026-03-15', end: '2026-03-29', isCurrent: true, leftover: 22000 });
    expect(next).toMatchObject({ start: '2026-03-30', available: 40000, leftover: 8000, atRisk: [] });
    // La deuda del 30 sale del ingreso del 15 (R-01) y el ahorro, del más holgado (R-04).
    expect(current.lines.map(({ name, amount }) => [name, amount])).toEqual([
      ['Internet', 3000],
      ['Deuda', 15000],
      ['Comida', 6000],
      ['Gustos', 4000],
      ['Ahorro', 10000],
    ]);
    expect(next.lines.some(({ kind }) => kind === 'ahorro')).toBe(false);
  });

  it('un gasto extra de 250 usa el sobrante y luego gustos (sección 8)', () => {
    const [current] = plan({
      today: '2026-03-22',
      incomes: twice,
      balance: 60000 - 3000 - 25000,
      payments: examplePayments.map((item) =>
        item.name === 'Internet' ? { ...item, dates: ['2026-04-20'] } : item,
      ),
      paid: [{ due: '2026-03-20', paidOn: '2026-03-20', amount: 3000, frequency: 'mensual' }],
      living: [food, treats],
      savings: [saving],
    });
    expect(current.leftover).toBe(0);
    expect(current.lines.find(({ id }) => id === 'gustos')).toMatchObject({ amount: 1000, total: 4000 });
    expect(current.lines.find(({ id }) => id === 'ahorro')?.amount).toBe(10000);
    expect(current.atRisk).toEqual([]);
  });

  it('puede recortar el ahorro antes que los gustos (E-06)', () => {
    const base = { incomes: twice, balance: 25000, living: [treats], savings: [saving], cutFirst: 'ahorro' as const };
    const [current] = plan({ ...base, payments: [payment('Deuda', 120, ['2026-03-30'])] });
    expect(current.lines.find(({ id }) => id === 'gustos')?.amount).toBe(4000);
    expect(current.lines.find(({ id }) => id === 'ahorro')).toMatchObject({ amount: 9000, total: 10000 });
    expect(current.leftover).toBe(0);
  });

  it('pasa al ingreso anterior solo lo que falta del pago más grande (R-05 y R-07)', () => {
    const [current, next] = plan({
      incomes: twice,
      balance: 60000,
      payments: [payment('Grande', 450, ['2026-04-10']), payment('Chico', 20, ['2026-04-05'])],
    });
    expect(current.lines).toMatchObject([{ name: 'Grande', amount: 7000, total: 45000 }]);
    expect(next.lines.find(({ name }) => name === 'Grande')?.amount).toBe(38000);
    expect(next.leftover).toBe(0);
  });

  it('avisa qué pago está en riesgo sin quitarlo (E-05)', () => {
    const [current] = plan({
      incomes: twice,
      balance: 10000,
      payments: [payment('Alquiler', 150, ['2026-03-28'])],
      living: [treats],
      savings: [saving],
    });
    expect(current.atRisk).toEqual([{ name: 'Alquiler', due: '2026-03-28', missing: 5000 }]);
    expect(current.lines.find(({ name }) => name === 'Alquiler')?.amount).toBe(15000);
    expect(current.lines.find(({ id }) => id === 'gustos')?.amount).toBe(0);
  });

  it('no cuenta un ingreso del grupo que llega después del pago (I-05)', () => {
    const incomes = [...monthly('a', 15, 100), ...monthly('b', 20, 500)];
    const [, next] = plan({ incomes, balance: 5000, payments: [payment('Pago', 130, ['2026-04-18'])] });
    expect(next.leftover).toBeGreaterThan(0);
    expect(next.atRisk).toEqual([]);
    // Los 30 que faltan el día 18 se apartan desde el periodo anterior.
    expect(next.lines[0]).toMatchObject({ name: 'Pago', amount: 10000 });
  });

  it('respeta el ajuste del usuario y avisa si no alcanza (R-08)', () => {
    const pinned = payment('Alquiler', 200, ['2026-04-10'], { setAsideBefore: 7500 });
    const [current, next] = plan({ incomes: twice, balance: 60000, payments: [pinned] });
    expect(current.lines[0]).toMatchObject({ amount: 7500, total: 20000, pinned: true });
    expect(next.lines[0].amount).toBe(12500);

    const [short] = plan({ incomes: twice, balance: 5000, payments: [pinned] });
    expect(short.pinnedProblem).toBe(true);
  });

  it('reparte un pago anual entre los ingresos del ciclo (R-02)', () => {
    const insurance = payment('Seguro', 100, ['2026-05-10'], { frequency: 'anual', createdOn: '2026-03-15' });
    const [current, second, third] = plan({ incomes: twice, balance: 60000, payments: [insurance] });
    expect(current.lines[0].amount).toBe(2500);
    expect(second.lines[0].amount).toBe(2500);
    expect(third.lines[0].amount).toBe(2500);
    // Un periodo después, lo apartado antes sigue contando.
    const [later] = plan({ incomes: twice, today: '2026-03-30', balance: 60000, payments: [insurance] });
    expect(later.lines[0].amount).toBe(5000);
  });

  it('la deuda termina y libera el dinero (P-08)', () => {
    const debt = payment('Deuda', 100, ['2026-03-20', '2026-04-20', '2026-05-20'], { debtLeft: 15000 });
    const result = plan({ incomes: twice, balance: 60000, payments: [debt] });
    const amounts = result.flatMap(({ lines }) => lines.map(({ amount }) => amount));
    expect(amounts).toEqual([10000, 5000]);
  });

  it('descuenta lo ya gastado y lo ya ahorrado', () => {
    const [current] = plan({
      incomes: twice,
      balance: 50000,
      living: [food],
      savings: [saving],
      spentOn: () => 2000,
      savedSince: () => 10000,
    });
    expect(current.lines).toMatchObject([{ id: 'comida', amount: 4000 }]);
  });

  it('divide el ahorro en partes iguales si el usuario lo pide', () => {
    const result = plan({ incomes: twice, balance: 60000, savings: [{ ...saving, evenly: true }] });
    expect(result[0].lines[0].amount).toBe(5000);
    expect(result[1].lines[0].amount).toBe(5000);
  });

  it('un ahorro nuevo empieza el primer mes completo', () => {
    const [current, next] = plan({
      today: '2026-03-30',
      incomes: twice,
      balance: 60000,
      savings: [{ ...saving, createdOn: '2026-03-30' }],
    });
    expect(current.lines).toEqual([]);
    expect(next.lines[0].amount).toBe(10000);
  });

  it('el ahorro sin traspasar sigue apartado al cambiar de periodo y de mes (V-04)', () => {
    const base = { incomes: twice, balance: 90000, savings: [saving] };
    expect(plan({ ...base, today: '2026-03-30' })[0].lines[0].amount).toBe(10000);
    expect(plan({ ...base, today: '2026-04-15' })[0].lines[0].amount).toBe(20000);
  });

  it('separa el colchón de lo que sobra en el periodo (E-01, E-02 y E-10)', () => {
    // Al empezar había 300: 150 para la deuda del 30, ya pagada, y 150 de colchón.
    const base = {
      incomes: twice,
      today: '2026-03-31',
      paid: [{ due: '2026-03-30', paidOn: '2026-03-30', amount: 15000, frequency: 'mensual' as const }],
    };
    const [normal] = plan({ ...base, balance: 55000, netSince: () => 25000 });
    expect(normal).toMatchObject({ leftover: 40000, cushion: 15000 });
    const [spent] = plan({ ...base, balance: 5000, netSince: () => -25000 });
    expect(spent).toMatchObject({ leftover: 0, cushion: 5000 });
  });

  it('aparta antes lo esencial cuando un ingreso no alcanza para vivir', () => {
    const incomes = [...monthly('quince', 15, 600), ...monthly('treinta', 30, 40)];
    const [current, next] = plan({ incomes, balance: 60000, living: [food] });
    expect(current.lines).toMatchObject([
      { id: 'comida', due: '2026-03-30', amount: 2000 },
      { id: 'comida', due: null, amount: 6000 },
    ]);
    expect(next).toMatchObject({ leftover: 0, atRisk: [] });
  });

  it('un ingreso trimestral cubre los meses sin ingresos', () => {
    const incomes = ['2026-03-15', '2026-06-15', '2026-09-15'].map((date) => ({
      id: 'a', name: 'a', date, amount: 100000, group: true,
    }));
    expect(plan({ incomes, balance: 100000, living: [food] })[0].lines[0].amount).toBe(36000);
  });

  it('todo el saldo queda asignado y nunca se inventa dinero', () => {
    for (let balance = 0; balance <= 90000; balance += 2500) {
      for (const today of ['2026-03-15', '2026-03-22', '2026-03-30', '2026-04-12']) {
        const [current] = plan({
          incomes: twice, today, balance, payments: examplePayments, living: [food, treats], savings: [saving],
          netSince: () => 10000,
        });
        const used = current.lines.reduce((sum, { amount }) => sum + amount, 0);
        const missing = current.atRisk.reduce((sum, item) => sum + item.missing, 0);
        expect(used + current.leftover + current.cushion - missing).toBe(balance);
        expect(current.lines.every(({ amount, total }) => amount >= 0 && amount <= total)).toBe(true);
      }
    }
  });

  it('sin ingresos no hay plan', () => {
    expect(plan({ incomes: [] })).toEqual([]);
  });
});

describe('dinero para vivir', () => {
  const periods = buildPeriods(twice, OLD);

  it('es proporcional si se crea a mitad del periodo', () => {
    const period = periods.find(({ start }) => start === '2026-03-15')!;
    expect(livingShare(food, period)).toBe(6000);
    expect(livingShare({ ...food, createdOn: '2026-03-25' }, period)).toBe(2000);
  });

  it('cierra cada periodo terminado una sola vez (V-02 y V-03)', () => {
    const item = { ...food, createdOn: '2026-03-01', logsAll: false };
    const spentOn = () => 1500;
    const pending = pendingClosings(item, periods, '2026-04-02', '2026-03-14', spentOn);
    expect(pending).toEqual([{ start: '2026-03-15', end: '2026-03-29', amount: 4500 }]);
    const logged = pendingClosings({ ...item, logsAll: true }, periods, '2026-04-02', null, spentOn);
    expect(logged.every(({ amount }) => amount === 0)).toBe(true);
  });
});
