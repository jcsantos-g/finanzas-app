import type { MovimientoRecurrente } from '@/types/database';

import { buildAlerts } from '../alerts';

type Input = Parameters<typeof buildAlerts>[0];

const payment: MovimientoRecurrente = {
  id: 'luz', usuario_id: 'u', categoria_id: 'c', cuenta_id: 'banco', tipo: 'gasto', nombre: 'Luz', monto_esperado: 40,
  monto_variable: false, cobro_automatico: false, dias_mes: [20], deuda_total: null, apartar_antes: null, agrupar: true,
  frecuencia: 'mensual', fecha_inicio: '2026-03-20', proxima_fecha: '2026-03-20', descripcion: null, activo: true,
  creado_en: '', actualizado_en: '',
};
const empty: Input = { periods: [], schedules: [], dates: [], debts: [], cards: [], transfers: [] };
const on = (fecha: string) => ({ programacion_id: 'luz', fecha });
const summary = (input: Partial<Input>, firstDay = '2026-03-10') =>
  buildAlerts({ ...empty, ...input }, firstDay).map(({ date, title }) => `${date} ${title}`);

const line = { id: 'x', name: 'x', due: null, total: 0, earlier: 0, isTreat: false, pinned: false };
const period: Input['periods'][number] = {
  start: '2026-03-15', end: '2026-03-29', isCurrent: false, available: 60000, leftover: 0, cushion: 0, atRisk: [],
  pinnedProblem: false, sources: [],
  incomes: [{ id: 's', name: 'Sueldo', date: '2026-03-15', amount: 60000, group: true }],
  lines: [
    { ...line, kind: 'pago', due: '2026-03-20', amount: 4000 },
    { ...line, kind: 'tarjeta', due: '2026-04-05', amount: 6000 },
    { ...line, kind: 'ahorro', amount: 5000 },
  ],
};

describe('buildAlerts', () => {
  it('al llegar un ingreso dice cuánto apartar (A-01)', () => {
    const [alert] = buildAlerts({ ...empty, periods: [period] }, '2026-03-10');
    expect(alert).toMatchObject({ date: '2026-03-15', title: 'Hoy llega Sueldo' });
    expect(alert.body).toContain('Aparta $100.00 para pagos. Pasa $50.00 a tu ahorro.');
  });

  it('avisa un día antes de un pago manual, y el mismo día de uno automático para confirmarlo (A-02, A-03)', () => {
    expect(summary({ schedules: [payment], dates: [on('2026-03-20')] })).toEqual(['2026-03-19 Mañana: Luz']);
    expect(summary({ schedules: [{ ...payment, cobro_automatico: true }], dates: [on('2026-03-20')] })).toEqual([
      '2026-03-20 Hoy: Luz',
    ]);
  });

  it('en un pago variable pide el monto real en su fecha (A-03)', () => {
    const variable = { ...payment, monto_variable: true };
    expect(summary({ schedules: [variable], dates: [on('2026-03-20')] })).toEqual([
      '2026-03-19 Mañana: Luz', '2026-03-20 Hoy: Luz',
    ]);
    const [alert] = buildAlerts(
      { ...empty, schedules: [{ ...variable, cobro_automatico: true }], dates: [on('2026-03-20')] }, '2026-03-10');
    expect(alert).toMatchObject({ date: '2026-03-20', screen: '/' });
    expect(alert.body).toContain('monto real');
  });

  it('una deuda deja de avisar cuando se termina', () => {
    const dates = [on('2026-03-20'), on('2026-04-20')];
    expect(summary({ schedules: [payment], dates, debts: [{ programacion_id: 'luz', restante: 30 }] })).toHaveLength(1);
  });

  it('avisa un día antes de que venza la tarjeta', () => {
    const card = { name: 'Visa', dues: [{ due: '2026-04-05', amount: 9000 }] } as Input['cards'][number];
    expect(summary({ cards: [card] })).toEqual(['2026-04-04 Mañana vence Visa']);
  });

  it('avisa de riesgos con tiempo, o cuanto antes si ya no lo hay (A-04)', () => {
    const atRisk = [{ name: 'Renta', due: '2026-03-20', missing: 500 }];
    expect(summary({ periods: [{ ...period, incomes: [], atRisk }] })).toEqual(['2026-03-17 Renta en riesgo']);
    expect(summary({ periods: [{ ...period, incomes: [], atRisk }] }, '2026-03-19')).toEqual(['2026-03-19 Renta en riesgo']);
    expect(summary({ periods: [{ ...period, incomes: [], atRisk }] }, '2026-03-21')).toEqual([]);
    const transfers = [{ from: 'a', to: 'b', amount: 4000, fromName: 'Banco', toName: 'Efectivo', neededBy: '2026-03-20' }];
    expect(summary({ transfers })).toEqual(['2026-03-18 A Efectivo le faltará dinero']);
  });

  it('no pasa de 60 avisos ni de 45 días', () => {
    const dates = Array.from({ length: 90 }, () => on('2026-03-20'));
    expect(summary({ schedules: [payment], dates: [...dates, on('2026-06-20')] })).toHaveLength(60);
    expect(summary({ schedules: [payment], dates: [on('2026-06-20')] })).toEqual([]);
  });
});
