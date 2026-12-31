import type { Categoria, Cuenta, Movimiento, Traspaso } from '@/types/database';

export type MovementFilter = 'todo' | 'gasto' | 'ingreso' | 'traspaso';

export type MovementRow = {
  id: string;
  kind: 'gasto' | 'ingreso' | 'traspaso';
  title: string;
  /** Clave de categorias.icono; null si no tiene o es un traspaso. */
  categoryIcon: string | null;
  /** Descripción y cuenta; la fecha se muestra aparte. */
  details: string;
  date: string;
  amount: number;
  createdAt: string;
  editable: boolean;
};

type Source = {
  movements: Movimiento[];
  transfers: Traspaso[];
  categories: Pick<Categoria, 'id' | 'nombre' | 'icono'>[];
  accounts: Pick<Cuenta, 'id' | 'nombre'>[];
};

/** Une gastos, ingresos y traspasos, del más reciente al más antiguo. */
export function buildMovementRows({ movements, transfers, categories, accounts }: Source): MovementRow[] {
  const categoryNames = new Map(categories.map(({ id, nombre }) => [id, nombre]));
  const categoryIcons = new Map(categories.map(({ id, icono }) => [id, icono]));
  const accountNames = new Map(accounts.map(({ id, nombre }) => [id, nombre]));
  const account = (id: string) => accountNames.get(id) ?? 'Cuenta';

  const rows: MovementRow[] = [
    ...movements.map((movement) => ({
      id: movement.id,
      kind: movement.tipo,
      title: movement.descripcion ?? categoryNames.get(movement.categoria_id) ?? 'Sin categoría',
      categoryIcon: categoryIcons.get(movement.categoria_id) ?? null,
      details: [
        movement.descripcion ? categoryNames.get(movement.categoria_id) : null,
        accounts.length > 1 ? account(movement.cuenta_id) : null,
        movement.automatico ? 'Automático' : null,
      ]
        .filter(Boolean)
        .join(' · '),
      date: movement.fecha,
      amount: movement.monto,
      createdAt: movement.creado_en,
      editable: movement.origen !== 'ia',
    })),
    ...transfers.map((transfer) => ({
      id: transfer.id,
      kind: 'traspaso' as const,
      title: `${account(transfer.cuenta_origen_id)} → ${account(transfer.cuenta_destino_id)}`,
      categoryIcon: null,
      details: ['Traspaso', transfer.descripcion].filter(Boolean).join(' · '),
      date: transfer.fecha,
      amount: transfer.monto,
      createdAt: transfer.creado_en,
      editable: true,
    })),
  ];
  return rows.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

/** Ignora mayúsculas y acentos: "alimentacion" encuentra "Alimentación". */
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export function filterMovementRows(rows: MovementRow[], filter: MovementFilter, search: string): MovementRow[] {
  const words = normalize(search).split(/\s+/).filter(Boolean);
  return rows.filter((row) => {
    if (filter !== 'todo' && row.kind !== filter) return false;
    const text = normalize(`${row.title} ${row.details} ${row.amount}`);
    return words.every((word) => text.includes(word));
  });
}
