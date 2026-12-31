import type { Cuenta, MovimientoRecurrente } from '@/types/database';

import { buildPlan } from '../allocation';
import { cardStatus, type CardInput } from '../cards';
import { buildPlanInput, buildTransfers, type PlanMovement, type PlanRows } from '../plan-data';

const card: CardInput = {
  id: 'visa', name: 'Visa', payFrom: 'banco', cutDay: 20, payDay: 5, createdOn: '2026-01-01',
  owed: 0, initialDebt: 0, entries: [],
};
const status = (changes: Partial<CardInput>, today: string) => {
  const { owed, statement, dues, initialLeft } = cardStatus({ ...card, ...changes }, today);
  return { owed, statement, dues, initialLeft };
};

describe('cardStatus', () => {
  const entries = [{ date: '2026-03-10', amount: 300 }, { date: '2026-03-25', amount: 50 }];

  it('separa el estado de cuenta de las compras nuevas', () => {
    expect(status({ owed: 350, entries }, '2026-03-26')).toMatchObject({
      statement: { due: '2026-04-05', amount: 300 },
      dues: [{ due: '2026-04-05', amount: 300 }, { due: '2026-05-05', amount: 50 }],
    });
  });

  it('una compra del día de corte entra en ese estado de cuenta al día siguiente', () => {
    const same = [{ date: '2026-03-20', amount: 80 }];
    expect(status({ owed: 80, entries: same }, '2026-03-20')).toMatchObject({
      statement: null, dues: [{ due: '2026-04-05', amount: 80 }],
    });
    expect(status({ owed: 80, entries: same }, '2026-03-21').statement).toEqual({ due: '2026-04-05', amount: 80 });
  });

  it('los pagos y devoluciones bajan primero el estado de cuenta', () => {
    const paid = [...entries, { date: '2026-03-28', amount: -320 }];
    expect(status({ owed: 30, entries: paid }, '2026-03-29')).toMatchObject({
      statement: null, dues: [{ due: '2026-05-05', amount: 30 }],
    });
  });

  it('sin pagar, queda vencida', () => {
    expect(status({ owed: 350, entries }, '2026-04-08').statement).toEqual({ due: '2026-04-05', amount: 300 });
  });

  it('lo que se debía al crearla vence en la siguiente fecha de pago (T-07)', () => {
    const created = { createdOn: '2026-03-10', initialDebt: 200, owed: 200 };
    expect(status(created, '2026-03-10')).toMatchObject({
      statement: { due: '2026-04-05', amount: 200 }, initialLeft: 200, dues: [{ due: '2026-04-05', amount: 200 }],
    });
  });

  it('un saldo a favor no es deuda', () => {
    expect(status({ owed: -40, entries: [{ date: '2026-03-10', amount: -40 }] }, '2026-03-26')).toMatchObject({
      owed: 0, statement: null, dues: [],
    });
  });
});

const account: Omit<Cuenta, 'id' | 'nombre' | 'tipo' | 'usuario_id' | 'actualizado_en'> = {
  activa: true, saldo_inicial: 0, dia_corte: null, dia_pago: null, cuenta_pago_id: null, anota_compras: true,
  creado_en: '2026-01-01T12:00:00Z',
};
const salary: MovimientoRecurrente = {
  id: 'sueldo', usuario_id: 'u', categoria_id: 'salario', cuenta_id: 'banco', tipo: 'ingreso', nombre: 'Sueldo',
  monto_esperado: 600, monto_variable: false, cobro_automatico: true, dias_mes: [15, 30], deuda_total: null,
  apartar_antes: null, agrupar: true, frecuencia: 'mensual', fecha_inicio: '2026-01-15', proxima_fecha: '2026-03-30',
  descripcion: null, activo: true, creado_en: '2026-01-01T12:00:00Z', actualizado_en: '',
};
const paid = (id: string, fecha: string): PlanMovement => ({
  id, cuenta_id: 'banco', categoria_id: 'salario', tipo: 'ingreso', monto: 600, fecha, descripcion: 'Sueldo',
  origen: 'recurrente', movimiento_recurrente_id: 'sueldo', fecha_programada: fecha,
});
const purchase = (monto: number, fecha: string): PlanMovement => ({
  id: `c${fecha}`, cuenta_id: 'visa', categoria_id: 'comida', tipo: 'gasto', monto, fecha, descripcion: null,
  origen: 'manual', movimiento_recurrente_id: null, fecha_programada: null,
});

function rows(changes: Partial<PlanRows> & { bank: number; card: number; initial?: number; cardCreated?: string }): PlanRows {
  const { bank, card: cardBalance, initial = 0, cardCreated = '2026-01-01T12:00:00Z', ...rest } = changes;
  return {
    accounts: [
      { ...account, id: 'banco', nombre: 'Banco', tipo: 'diaria' },
      { ...account, id: 'visa', nombre: 'Visa', tipo: 'tarjeta', dia_corte: 20, dia_pago: 5, cuenta_pago_id: 'banco', saldo_inicial: initial, creado_en: cardCreated },
    ],
    balances: [{ cuenta_id: 'banco', saldo: bank }, { cuenta_id: 'visa', saldo: cardBalance }],
    schedules: [salary],
    dates: ['2026-03-30', '2026-04-15', '2026-04-30'].map((fecha) => ({ programacion_id: 'sueldo', fecha })),
    debts: [],
    living: [{
      id: 'v1', usuario_id: 'u', categoria_id: 'comida', cuenta_id: 'banco', monto_mensual: 200, es_gusto: false,
      anota_todo: false, creado_en: '2026-01-01T12:00:00Z', nombre: 'Comida',
    }],
    closings: [], savings: [], transfers: [], cutFirst: 'gustos',
    movements: [paid('i1', '2026-02-28'), paid('i2', '2026-03-15')],
    ...rest,
  };
}
const currentOf = (data: PlanRows, today: string) => buildPlan(buildPlanInput(data, today).input)[0];
const lineOf = (period: ReturnType<typeof currentOf>, kind: string) =>
  period.lines.filter((line) => line.kind === kind).reduce((total, { amount }) => total + amount, 0);

describe('tarjetas en Mi plan', () => {
  it('una compra descuenta su categoría y aparta lo mismo para la tarjeta (T-01 y T-02)', () => {
    const before = currentOf(rows({ bank: 600, card: 0 }), '2026-03-17');
    const data = rows({ bank: 600, card: -40, movements: [paid('i1', '2026-02-28'), paid('i2', '2026-03-15'), purchase(40, '2026-03-16')] });
    const after = currentOf(data, '2026-03-17');
    expect(lineOf(after, 'vivir')).toBe(lineOf(before, 'vivir') - 4000);
    expect(lineOf(after, 'tarjeta')).toBe(4000);
    expect([after.leftover, after.cushion]).toEqual([before.leftover, before.cushion]);
  });

  it('pagarla no cambia lo que se puede gastar (T-03)', () => {
    const movements = [paid('i1', '2026-02-28'), paid('i2', '2026-03-15'), purchase(90, '2026-03-05')];
    const unpaid = currentOf(rows({ bank: 700, card: -90, movements }), '2026-03-25');
    const payment = { cuenta_origen_id: 'banco', cuenta_destino_id: 'visa', monto: 90, fecha: '2026-03-25', ahorro_id: null };
    const settled = currentOf(rows({ bank: 610, card: 0, movements, transfers: [payment] }), '2026-03-25');
    expect(lineOf(unpaid, 'tarjeta')).toBe(9000);
    expect(lineOf(settled, 'tarjeta')).toBe(0);
    expect(unpaid.cushion).toBe(1000);
    expect([settled.leftover, settled.cushion]).toEqual([unpaid.leftover, unpaid.cushion]);
  });

  it('la deuda inicial sale del último ingreso antes de pagarla (T-07)', () => {
    const data = rows({ bank: 600, card: -300, initial: -300, cardCreated: '2026-03-16T12:00:00Z' });
    const periods = buildPlan(buildPlanInput(data, '2026-03-17').input);
    expect(lineOf(periods[0], 'tarjeta')).toBe(0);
    expect(lineOf(periods[1], 'tarjeta')).toBe(30000);
  });

  it('avisa si no alcanza para pagarla', () => {
    const data = rows({ bank: 50, card: -90, movements: [paid('i2', '2026-03-15'), purchase(90, '2026-03-16')] });
    expect(currentOf(data, '2026-03-25').atRisk).toContainEqual({ name: 'Visa', due: '2026-04-05', missing: expect.any(Number) });
  });

  it('un pago cargado a la tarjeta entra en el plan y su dinero sale de la cuenta con que se paga', () => {
    const netflix = { ...salary, id: 'stream', tipo: 'gasto' as const, nombre: 'Streaming', cuenta_id: 'visa', monto_esperado: 700 };
    const data = rows({ bank: 600, card: 0, schedules: [salary, netflix] });
    data.dates.push({ programacion_id: 'stream', fecha: '2026-03-20' });
    data.accounts.push({ ...account, id: 'caja', nombre: 'Caja', tipo: 'efectivo' });
    data.balances.push({ cuenta_id: 'caja', saldo: 300 });
    const { input, outside } = buildPlanInput(data, '2026-03-17');
    const [current] = buildPlan(input);
    expect(outside).toEqual([]);
    expect(lineOf(current, 'pago')).toBe(70000);
    expect(buildTransfers(data, current)[0]).toMatchObject({ from: 'caja', to: 'banco', neededBy: '2026-03-20' });
  });

  it('si solo se registra el total, la tarjeta no entra en el plan (T-04)', () => {
    const data = rows({ bank: 600, card: -40 });
    data.accounts[1].anota_compras = false;
    expect(lineOf(currentOf(data, '2026-03-17'), 'tarjeta')).toBe(0);
  });
});
