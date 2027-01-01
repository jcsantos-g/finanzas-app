import type { Movimiento, Traspaso } from '@/types/database';

import { buildMovementRows, filterMovementRows, groupByDay } from '../movement-list';

const movement: Movimiento = {
  id: 'm1',
  usuario_id: 'u',
  categoria_id: 'c1',
  cuenta_id: 'a1',
  tipo: 'gasto',
  monto: 45.5,
  fecha: '2026-03-10',
  descripcion: 'Mercado',
  establecimiento: null,
  origen: 'manual',
  movimiento_recurrente_id: null,
  fecha_programada: null,
  automatico: false,
  creado_en: '2026-03-10T10:00:00Z',
  actualizado_en: '',
};
const transfer: Traspaso = {
  id: 't1',
  usuario_id: 'u',
  cuenta_origen_id: 'a1',
  cuenta_destino_id: 'a2',
  monto: 100,
  fecha: '2026-03-10',
  descripcion: null,
  ahorro_id: null,
  creado_en: '2026-03-10T12:00:00Z',
};
const source = {
  movements: [movement, { ...movement, id: 'm2', tipo: 'ingreso' as const, descripcion: null, categoria_id: 'c2', fecha: '2026-03-12' }],
  transfers: [transfer],
  categories: [
    { id: 'c1', nombre: 'Alimentación', icono: 'alimentacion' },
    { id: 'c2', nombre: 'Regalos', icono: null },
  ],
  accounts: [
    { id: 'a1', nombre: 'Banco' },
    { id: 'a2', nombre: 'Meta' },
  ],
};
const rows = buildMovementRows(source);
const ids = (list: typeof rows) => list.map(({ id }) => id);

describe('lista de movimientos', () => {
  it('une movimientos y traspasos, del más reciente al más antiguo', () => {
    expect(ids(rows)).toEqual(['m2', 't1', 'm1']);
    expect(rows[1]).toMatchObject({ title: 'Banco → Meta', kind: 'traspaso' });
    expect(rows[2]).toMatchObject({ title: 'Mercado', details: 'Alimentación · Banco' });
  });

  it('agrupa por día', () => {
    expect(groupByDay(rows).map(({ date, rows: day }) => [date, ids(day)])).toEqual([
      ['2026-03-12', ['m2']],
      ['2026-03-10', ['t1', 'm1']],
    ]);
    expect(groupByDay([])).toEqual([]);
  });

  it('desde una cuenta, muestra solo lo suyo y si el traspaso sumó o restó', () => {
    const from = buildMovementRows({ ...source, accountId: 'a1' });
    expect(from.map(({ id, sign }) => [id, sign])).toEqual([['m2', '+'], ['t1', '−'], ['m1', '−']]);
    expect(from[2].details).toBe('Alimentación');
    const to = buildMovementRows({ ...source, accountId: 'a2' });
    expect(to.map(({ id, sign }) => [id, sign])).toEqual([['t1', '+']]);
  });

  it('filtra por tipo y busca sin acentos, por texto, cuenta o monto', () => {
    expect(ids(filterMovementRows(rows, 'gasto', ''))).toEqual(['m1']);
    expect(ids(filterMovementRows(rows, 'todo', 'ALIMENTACION'))).toEqual(['m1']);
    expect(ids(filterMovementRows(rows, 'todo', 'meta'))).toEqual(['t1']);
    expect(ids(filterMovementRows(rows, 'todo', 'mercado 45.5'))).toEqual(['m1']);
    expect(filterMovementRows(rows, 'ingreso', 'mercado')).toEqual([]);
  });
});
