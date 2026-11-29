import { monthRange } from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import { isPositiveAmount } from '@/lib/validators';
import type { Presupuesto } from '@/types/database';

export type BudgetInput = {
  monto_limite: number;
  mes: string;
  categoria_id: string | null;
};

function validateBudgetInput(input: BudgetInput): void {
  if (!isPositiveAmount(input.monto_limite)) {
    throw new Error('El monto límite debe ser mayor que cero.');
  }

  if (!/^\d{4}-\d{2}-01$/.test(input.mes)) {
    throw new Error('El mes del presupuesto no es válido.');
  }
}

function normalizeBudget(row: Presupuesto): Presupuesto {
  return {
    ...row,
    monto_limite: Number(row.monto_limite),
  };
}

export async function listBudgets(mes: string): Promise<Presupuesto[]> {
  const { data, error } = await supabase
    .from('presupuestos')
    .select('*')
    .eq('mes', mes)
    .order('categoria_id', { ascending: true });

  if (error) throw error;

  return data.map(normalizeBudget);
}

export async function listExpenseTotalsByCategory(
  mes: string,
): Promise<Map<string | null, number>> {
  const [year, monthNumber] = mes.split('-').map(Number);
  const { start, end } = monthRange(year, monthNumber);

  const { data, error } = await supabase
    .from('movimientos')
    .select('categoria_id,monto')
    .eq('tipo', 'gasto')
    .gte('fecha', start)
    .lte('fecha', end);

  if (error) throw error;

  const totals = new Map<string | null, number>();
  for (const movement of data) {
    totals.set(
      movement.categoria_id,
      (totals.get(movement.categoria_id) ?? 0) + Number(movement.monto),
    );
  }

  return totals;
}

export async function saveBudget(
  input: BudgetInput,
  existingId?: string,
): Promise<Presupuesto> {
  validateBudgetInput(input);

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) {
    throw new Error('Debes iniciar sesión para administrar presupuestos.');
  }

  if (existingId) {
    const { data, error } = await supabase
      .from('presupuestos')
      .update({ monto_limite: input.monto_limite })
      .eq('id', existingId)
      .select('*')
      .single();

    if (error) throw error;
    return normalizeBudget(data);
  }

  let query = supabase
    .from('presupuestos')
    .select('id')
    .eq('mes', input.mes);

  query = input.categoria_id
    ? query.eq('categoria_id', input.categoria_id)
    : query.is('categoria_id', null);

  const { data: existing, error: lookupError } = await query.maybeSingle();
  if (lookupError) throw lookupError;
  if (existing) {
    throw new Error('Ya existe un presupuesto para este período y categoría.');
  }

  const { data, error } = await supabase
    .from('presupuestos')
    .insert({
      usuario_id: authData.user.id,
      categoria_id: input.categoria_id,
      monto_limite: input.monto_limite,
      mes: input.mes,
    })
    .select('*')
    .single();

  if (error) throw error;
  return normalizeBudget(data);
}

export async function deleteBudget(id: string): Promise<void> {
  const { data, error } = await supabase
    .from('presupuestos')
    .delete()
    .eq('id', id)
    .select('id');

  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error('No se encontró el presupuesto o no tienes permiso para eliminarlo.');
  }
}
