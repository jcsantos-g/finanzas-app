
import { listAccounts, listTransfers } from '@/features/accounts/service';
import { listCategories } from '@/features/categories/service';
import { todayIso } from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import { isPositiveAmount } from '@/lib/validators';
import type { Movimiento, TipoMovimiento } from '@/types/database';

import { buildMovementRows } from './movement-list';

/** Días que se cargan cada vez en las listas de movimientos. */
export const WINDOW_DAYS = 90;

export type TransactionInput = {
  tipo: TipoMovimiento;
  categoria_id: string;
  /** Si se omite, la base usa la primera cuenta diaria. */
  cuenta_id?: string;
  monto: number;
  /** Fecha del movimiento en formato YYYY-MM-DD. */
  fecha: string;
  descripcion?: string | null;
};

function validateTransactionInput(input: TransactionInput): void {
  if (!isPositiveAmount(input.monto)) {
    throw new Error('El monto debe ser mayor que cero.');
  }

  if (input.fecha > todayIso()) {
    throw new Error('La fecha del movimiento no puede ser futura.');
  }
}

/** Obtiene los movimientos del usuario, ordenados por fecha. */
export async function listTransactions(params: {
  tipo?: TipoMovimiento;
  desde?: string;
  hasta?: string;
} = {}): Promise<Movimiento[]> {
  let query = supabase
    .from('movimientos')
    .select('*')
    .order('fecha', { ascending: false })
    .order('creado_en', { ascending: false });

  if (params.tipo) query = query.eq('tipo', params.tipo);
  if (params.desde) query = query.gte('fecha', params.desde);
  if (params.hasta) query = query.lte('fecha', params.hasta);

  const { data, error } = await query;

  if (error) throw error;

  return data;
}

/** Gastos, ingresos y traspasos desde una fecha, de todas las cuentas o de una. */
export async function loadMovementRows(from: string, accountId?: string) {
  const [movements, transfers, expenses, incomes, accounts] = await Promise.all([
    listTransactions({ desde: from }),
    listTransfers(from),
    listCategories('gasto'),
    listCategories('ingreso'),
    listAccounts(),
  ]);
  const categories = [...expenses, ...incomes];
  return { accounts, rows: buildMovementRows({ movements, transfers, categories, accounts, accountId }) };
}

/** Obtiene un movimiento específico. */
export async function getTransaction(id: string): Promise<Movimiento> {
  const { data, error } = await supabase
    .from('movimientos')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw error;

  return data;
}

/** Registra un nuevo ingreso o gasto manual. */
export async function createTransaction(
  input: TransactionInput,
): Promise<Movimiento> {
  validateTransactionInput(input);

  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError) throw authError;
  if (!authData.user) {
    throw new Error('Debes iniciar sesión para registrar movimientos.');
  }

  const { data, error } = await supabase
    .from('movimientos')
    .insert({
      usuario_id: authData.user.id,
      tipo: input.tipo,
      categoria_id: input.categoria_id,
      cuenta_id: input.cuenta_id,
      monto: input.monto,
      fecha: input.fecha,
      descripcion: input.descripcion?.trim() || null,
      origen: 'manual',
    })
    .select('*')
    .single();

  if (error) throw error;

  return data;
}

/**
 * Se pueden modificar los movimientos manuales y los recurrentes confirmados, aunque su
 * programación ya se haya borrado. Los creados con IA permanecen protegidos.
 */
export function isEditableTransaction(transaction: Pick<Movimiento, 'origen'>): boolean {
  return transaction.origen !== 'ia';
}

async function getEditableTransaction(id: string): Promise<Movimiento> {
  const transaction = await getTransaction(id);

  if (!isEditableTransaction(transaction)) {
    throw new Error(
      'Este movimiento no puede modificarse desde este módulo.',
    );
  }

  return transaction;
}

/** Actualiza un movimiento sin alterar su tipo ni su relación de origen. */
export async function updateTransaction(
  id: string,
  input: TransactionInput,
): Promise<Movimiento> {
  validateTransactionInput(input);

  const transaction = await getEditableTransaction(id);

  if (input.tipo !== transaction.tipo) {
    throw new Error('No se puede cambiar el tipo de un movimiento existente.');
  }

  const { data, error } = await supabase
    .from('movimientos')
    .update({
      categoria_id: input.categoria_id,
      monto: input.monto,
      fecha: input.fecha,
      ...(input.cuenta_id !== undefined ? { cuenta_id: input.cuenta_id } : {}),
      ...(input.descripcion !== undefined
        ? { descripcion: input.descripcion?.trim() || null }
        : {}),
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw error;

  return data;
}

/** Elimina un movimiento manual o recurrente confirmado. */
export async function deleteTransaction(id: string): Promise<void> {
  await getEditableTransaction(id);

  const { data, error } = await supabase
    .from('movimientos')
    .delete()
    .eq('id', id)
    .select('id');

  if (error) throw error;

  if (!data || data.length === 0) {
    throw new Error(
      'No se encontró el movimiento o no tienes permiso para eliminarlo.',
    );
  }
}
