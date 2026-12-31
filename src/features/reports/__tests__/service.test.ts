import { listCategories } from '@/features/categories/service';
import { listTransactions } from '@/features/transactions/service';
import type { Categoria, Movimiento } from '@/types/database';

import { buildReport, comparisonFor, loadReportData } from '../service';

jest.mock('@/features/categories/service', () => ({
  listCategories: jest.fn(),
}));

jest.mock('@/features/transactions/service', () => ({
  listTransactions: jest.fn(),
}));

const listCategoriesMock = jest.mocked(listCategories);
const listTransactionsMock = jest.mocked(listTransactions);

const salaryCategory: Categoria = {
  id: 'category-salary',
  usuario_id: 'user-1',
  nombre: 'Salario',
  tipo: 'ingreso',
  icono: 'salario',
};

const giftsCategory: Categoria = {
  id: 'category-gifts',
  usuario_id: 'user-1',
  nombre: 'Regalos',
  tipo: 'ingreso',
  icono: 'regalos',
};

const foodCategory: Categoria = {
  id: 'category-food',
  usuario_id: 'user-1',
  nombre: 'Alimentación',
  tipo: 'gasto',
  icono: 'alimentacion',
};

const transportCategory: Categoria = {
  id: 'category-transport',
  usuario_id: 'user-1',
  nombre: 'Transporte',
  tipo: 'gasto',
  icono: 'transporte',
};

function makeMovement(overrides: Partial<Movimiento> = {}): Movimiento {
  return {
    id: 'movement-1',
    usuario_id: 'user-1',
    categoria_id: salaryCategory.id,
    tipo: 'ingreso',
    monto: 1,
    fecha: '2026-03-15',
    descripcion: null,
    establecimiento: null,
    cuenta_id: 'cta-1',
    automatico: false,
    origen: 'manual',
    movimiento_recurrente_id: null,
    fecha_programada: null,
    creado_en: '2026-03-15T00:00:00.000Z',
    actualizado_en: '2026-03-15T00:00:00.000Z',
    ...overrides,
  };
}

const categories = [salaryCategory, giftsCategory, foodCategory, transportCategory];
const income = (id: string, monto: number, categoria_id = salaryCategory.id) => makeMovement({ id, monto, categoria_id });
const expense = (id: string, monto: number, categoria_id = foodCategory.id, fecha = '2026-03-15') =>
  makeMovement({ id, tipo: 'gasto', monto, categoria_id, fecha });

describe('buildReport', () => {
  it('suma ingresos y gastos y calcula la diferencia conservando los centavos', () => {
    const report = buildReport(
      [income('i1', 100.1), income('i2', 0.25), expense('g1', 40.2), expense('g2', 0.15)],
      categories,
    );

    expect(report).toMatchObject({ totalIngresos: 100.35, totalGastos: 40.35, balance: 60 });
  });

  it('agrupa por categoría y tipo, de mayor a menor, con sus movimientos en el orden recibido', () => {
    const report = buildReport(
      [
        income('s1', 4.1),
        income('s2', 1.2),
        income('r1', 3.55, giftsCategory.id),
        expense('a1', 8.25),
        expense('a2', 0.75),
      ],
      categories,
    );

    expect(
      report.porCategoria.map(({ categoria, tipo, total, movimientos }) => [
        categoria,
        tipo,
        total,
        movimientos.map(({ id }) => id),
      ]),
    ).toEqual([
      [foodCategory, 'gasto', 9, ['a1', 'a2']],
      [salaryCategory, 'ingreso', 5.3, ['s1', 's2']],
      [giftsCategory, 'ingreso', 3.55, ['r1']],
    ]);
  });

  it('agrupa lo que no tiene categoría, sin mezclar ingresos y gastos', () => {
    const report = buildReport(
      [income('i1', 10.15, 'x1'), income('i2', 2.35, 'x2'), expense('g1', 3.25, 'x3'), expense('g2', 1.25, 'x4')],
      categories,
    );

    expect(report).toMatchObject({ totalIngresos: 12.5, totalGastos: 4.5 });
    expect(report.porCategoria).toMatchObject([
      { categoria: null, nombreCategoria: 'Sin categoría', tipo: 'ingreso', total: 12.5 },
      { categoria: null, nombreCategoria: 'Sin categoría', tipo: 'gasto', total: 4.5 },
    ]);
  });

  it('devuelve ceros si no hay movimientos', () => {
    expect(buildReport([], categories)).toEqual({ totalIngresos: 0, totalGastos: 0, balance: 0, porCategoria: [] });
  });
});

describe('comparisonFor', () => {
  const february = {
    year: 2026,
    month: 2,
    movimientos: [
      expense('f3', 5, foodCategory.id, '2026-02-28'),
      expense('f2', 5, foodCategory.id, '2026-02-10'),
      expense('f1', 5, foodCategory.id, '2026-02-01'),
    ],
  };
  const march = { year: 2026, month: 3 };
  const compare = (today: string) => {
    const result = comparisonFor(march, february, today);
    return result && { ids: result.movimientos.map(({ id }) => id), untilDay: result.untilDay };
  };

  it('compara un mes en curso solo hasta el mismo día', () => {
    expect(compare('2026-03-10')).toEqual({ ids: ['f2', 'f1'], untilDay: 10 });
  });

  it('compara con el mes completo si ya terminó, es su último día o el anterior fue más corto', () => {
    const complete = { ids: ['f3', 'f2', 'f1'], untilDay: null };
    expect(compare('2026-04-02')).toEqual(complete);
    expect(compare('2026-03-31')).toEqual(complete);
    expect(compare('2026-03-28')).toEqual(complete);
  });

  it('no compara si el mes anterior no tiene movimientos', () => {
    expect(comparisonFor(march, { ...february, movimientos: [] }, '2026-03-10')).toBeNull();
    expect(comparisonFor(march, undefined, '2026-03-10')).toBeNull();
  });
});

describe('loadReportData', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    listTransactionsMock.mockResolvedValue([]);
    listCategoriesMock.mockImplementation(async (tipo) => categories.filter((category) => category.tipo === tipo));
  });

  it('pide cada mes por separado, con su rango real y cruzando el año', async () => {
    const { months, categorias } = await loadReportData({ year: 2028, month: 2 });

    expect(months.map(({ year, month }) => `${year}-${month}`)).toEqual([
      '2027-8', '2027-9', '2027-10', '2027-11', '2027-12', '2028-1', '2028-2',
    ]);
    expect(listTransactionsMock).toHaveBeenCalledTimes(7);
    expect(listTransactionsMock).toHaveBeenLastCalledWith({ desde: '2028-02-01', hasta: '2028-02-29' });
    expect(categorias).toHaveLength(4);
  });

  it('deja cada movimiento en su mes', async () => {
    const movement = income('i1', 5);
    listTransactionsMock.mockImplementation(async ({ desde } = {}) => (desde === '2026-03-01' ? [movement] : []));

    const { months } = await loadReportData({ year: 2026, month: 3 });

    expect(months.map(({ movimientos }) => movimientos.length)).toEqual([0, 0, 0, 0, 0, 0, 1]);
  });

  it('propaga los errores de movimientos y categorías', async () => {
    const error = new Error('Falló la consulta');
    listTransactionsMock.mockRejectedValueOnce(error);
    await expect(loadReportData({ year: 2026, month: 3 })).rejects.toBe(error);
    listCategoriesMock.mockRejectedValueOnce(error);
    await expect(loadReportData({ year: 2026, month: 3 })).rejects.toBe(error);
  });
});
