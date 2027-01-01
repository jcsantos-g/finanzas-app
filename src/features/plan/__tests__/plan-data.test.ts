import type { MovimientoRecurrente } from '@/types/database';

import { buildPlan } from '../allocation';
import { buildPlanInput, type PlanMovement, type PlanRows } from '../plan-data';

const income: MovimientoRecurrente = {
  id: 'sueldo',
  usuario_id: 'u',
  categoria_id: 'salario',
  cuenta_id: 'banco',
  tipo: 'ingreso',
  nombre: 'Sueldo',
  monto_esperado: 600,
  monto_variable: false,
  cobro_automatico: true,
  dias_mes: [15, 30],
  deuda_total: null,
  apartar_antes: null,
  agrupar: true,
  frecuencia: 'mensual',
  fecha_inicio: '2026-03-15',
  proxima_fecha: '2026-03-30',
  descripcion: null,
  activo: true,
  creado_en: '2026-03-01T12:00:00Z',
  actualizado_en: '',
};
const rent = { ...income, id: 'renta', tipo: 'gasto' as const, nombre: 'Renta', monto_esperado: 200, dias_mes: [20] };

const movement: PlanMovement = {
  id: 'm1',
  cuenta_id: 'banco',
  categoria_id: 'salario',
  tipo: 'ingreso',
  monto: 600,
  fecha: '2026-03-15',
  descripcion: 'Sueldo',
  origen: 'recurrente',
  movimiento_recurrente_id: 'sueldo',
  fecha_programada: '2026-03-15',
};

const account = {
  activa: true,
  saldo_inicial: 0,
  dia_corte: null,
  dia_pago: null,
  cuenta_pago_id: null,
  anota_compras: true,
  creado_en: '2026-03-01T12:00:00Z',
};

const rows: PlanRows = {
  accounts: [
    { ...account, id: 'banco', nombre: 'Banco', tipo: 'diaria' },
    { ...account, id: 'meta', nombre: 'Meta', tipo: 'ahorro' },
  ],
  balances: [
    { cuenta_id: 'banco', saldo: 550.1 },
    { cuenta_id: 'meta', saldo: 999 },
  ],
  schedules: [income, rent],
  dates: [
    { programacion_id: 'sueldo', fecha: '2026-03-30' },
    { programacion_id: 'sueldo', fecha: '2026-04-15' },
    { programacion_id: 'renta', fecha: '2026-03-20' },
  ],
  debts: [],
  living: [
    {
      id: 'v1',
      usuario_id: 'u',
      categoria_id: 'comida',
      cuenta_id: 'banco',
      monto_mensual: 200,
      es_gusto: false,
      anota_todo: false,
      creado_en: '2026-03-15T12:00:00Z',
      nombre: 'Comida',
    },
  ],
  closings: [],
  savings: [],
  movements: [movement, { ...movement, id: 'm2', tipo: 'gasto', monto: 49.9, origen: 'manual', categoria_id: 'comida', fecha: '2026-03-16', fecha_programada: null, movimiento_recurrente_id: null }],
  transfers: [],
  cutFirst: 'gustos',
};

describe('buildPlanInput', () => {
  it('usa los ingresos registrados, solo cuentas para gastar y descuenta lo anotado', () => {
    const { input } = buildPlanInput(rows, '2026-03-17');
    const [current, next] = buildPlan(input);
    expect(current).toMatchObject({ start: '2026-03-15', end: '2026-03-29', available: 55010, leftover: 30000 });
    expect(current.lines).toMatchObject([
      { name: 'Renta', amount: 20000 },
      { name: 'Comida', amount: 5010 },
    ]);
    expect(next.start).toBe('2026-03-30');
  });

  it('deja fuera y avisa los pagos de cuentas de ahorro o tarjeta', () => {
    const { input, outside } = buildPlanInput(
      { ...rows, schedules: [income, { ...rent, cuenta_id: 'meta' }] },
      '2026-03-17',
    );
    expect(input.payments).toEqual([]);
    expect(outside).toEqual(['Renta']);
  });

  it('el resumen del mes cuenta los ingresos recibidos y los que faltan confirmar (R-11)', () => {
    const { fixedIncomes } = buildPlanInput(rows, '2026-03-30');
    expect(fixedIncomes).toEqual([
      { date: '2026-03-15', amount: 60000 },
      { date: '2026-03-30', amount: 60000 },
      { date: '2026-04-15', amount: 60000 },
    ]);
  });

  it('un ingreso programado para hoy sin registrar no cuenta como recibido', () => {
    const { input } = buildPlanInput({ ...rows, movements: [] }, '2026-03-30');
    expect(input.periods.flatMap(({ incomes }) => incomes).map(({ date }) => date)).toEqual(['2026-04-15']);
  });
});
