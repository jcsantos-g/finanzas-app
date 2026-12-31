import { listCategories } from '@/features/categories/service';
import { listTransactions } from '@/features/transactions/service';
import { addMonths, daysInMonth, monthOf, monthRange, monthsBetween, type Month } from '@/lib/dates';
import type { Categoria, Movimiento, TipoMovimiento } from '@/types/database';

/** Meses que muestra el gráfico. */
export const CHART_MONTHS = 6;

export type MonthMovements = Month & { movimientos: Movimiento[] };

export type ReportData = {
  /** Del más antiguo al más reciente. El primero no se grafica: solo sirve para comparar. */
  months: MonthMovements[];
  categorias: Categoria[];
};

export type CategoryReport = {
  categoria: Categoria | null;
  nombreCategoria: string;
  tipo: TipoMovimiento;
  total: number;
  /** Del más reciente al más antiguo. */
  movimientos: Movimiento[];
};

export type Report = {
  totalIngresos: number;
  totalGastos: number;
  balance: number;
  porCategoria: CategoryReport[];
};

/** Carga los meses del gráfico, que termina en `last`, y uno anterior para comparar. */
export async function loadReportData(last: Month): Promise<ReportData> {
  const months = Array.from({ length: CHART_MONTHS + 1 }, (_, index) => addMonths(last, index - CHART_MONTHS));
  // Una consulta por mes: así ningún mes queda cortado por el límite de filas de Supabase.
  const [movements, incomes, expenses] = await Promise.all([
    Promise.all(
      months.map(({ year, month }) => {
        const { start, end } = monthRange(year, month);
        return listTransactions({ desde: start, hasta: end });
      }),
    ),
    listCategories('ingreso'),
    listCategories('gasto'),
  ]);
  return {
    months: months.map((month, index) => ({ ...month, movimientos: movements[index] })),
    categorias: [...incomes, ...expenses],
  };
}

const sumCents = (movimientos: Movimiento[]) =>
  movimientos.reduce((total, { monto }) => total + Math.round(monto * 100), 0);

/** Totales y categorías, de mayor a menor. */
export function buildReport(movimientos: Movimiento[], categorias: Categoria[]): Report {
  const categoriesById = new Map(categorias.map((categoria) => [categoria.id, categoria]));
  const groups = new Map<string, Omit<CategoryReport, 'total'>>();

  for (const movimiento of movimientos) {
    const { tipo } = movimiento;
    const categoria = categoriesById.get(movimiento.categoria_id) ?? null;
    const key = `${tipo}:${categoria?.id ?? 'sin-categoria'}`;
    const group = groups.get(key);
    if (group) group.movimientos.push(movimiento);
    else {
      groups.set(key, {
        categoria,
        nombreCategoria: categoria?.nombre ?? 'Sin categoría',
        tipo,
        movimientos: [movimiento],
      });
    }
  }

  const income = sumCents(movimientos.filter(({ tipo }) => tipo === 'ingreso'));
  const expense = sumCents(movimientos.filter(({ tipo }) => tipo === 'gasto'));
  return {
    totalIngresos: income / 100,
    totalGastos: expense / 100,
    balance: (income - expense) / 100,
    porCategoria: [...groups.values()]
      .map((group) => ({ ...group, total: sumCents(group.movimientos) / 100 }))
      .sort((a, b) => b.total - a.total),
  };
}

/**
 * Movimientos del mes anterior con los que se compara un mes. Si el mes sigue en curso, solo
 * llega hasta el mismo día: comparar medio mes con uno completo siempre parecería un ahorro.
 * Devuelve null si no hay nada con qué comparar.
 */
export function comparisonFor(
  selected: Month,
  previous: MonthMovements | undefined,
  today: string,
): { movimientos: Movimiento[]; untilDay: number | null } | null {
  if (!previous || previous.movimientos.length === 0) return null;
  const day = Number(today.slice(8));
  const inProgress = monthsBetween(selected, monthOf(today)) === 0 && day < daysInMonth(selected.year, selected.month);
  if (!inProgress || day >= daysInMonth(previous.year, previous.month)) {
    return { movimientos: previous.movimientos, untilDay: null };
  }
  return { movimientos: previous.movimientos.filter(({ fecha }) => Number(fecha.slice(8)) <= day), untilDay: day };
}
