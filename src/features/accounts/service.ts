import { todayIso } from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import { isPositiveAmount } from '@/lib/validators';
import type { Cuenta, TipoCuenta, Traspaso } from '@/types/database';

export type Account = Cuenta & { saldo: number };

/** Datos que solo tienen las tarjetas. */
export type CardFields = Pick<Cuenta, 'dia_corte' | 'dia_pago' | 'cuenta_pago_id' | 'anota_compras'>;

/** Cuentas donde se registran movimientos. Una tarjeta que solo registra el total no recibe compras (T-04). */
export const isUsable = ({ activa, tipo, anota_compras }: Cuenta) => activa && (tipo !== 'tarjeta' || anota_compras);

const TYPE_ORDER: TipoCuenta[] = ['diaria', 'efectivo', 'ahorro', 'tarjeta'];

const toCents = (amount: number) => Math.round(amount * 100);

/** Traduce los errores de la base que el usuario puede resolver. */
function accountError(error: { code?: string; message: string }): Error {
  if (error.code === '23505') return new Error('Ya tienes una cuenta con ese nombre.');
  if (error.code === '23503') {
    return new Error('Esta cuenta tiene movimientos, traspasos, pagos o parte de tu plan, o se usa para pagar una tarjeta. Archívala en lugar de eliminarla.');
  }
  return new Error(error.message);
}

/** Todas las cuentas con su saldo actual, incluidas las archivadas. */
export async function listAccounts(): Promise<Account[]> {
  const [accounts, balances] = await Promise.all([
    supabase.from('cuentas').select('*').order('creado_en', { ascending: true }),
    supabase.rpc('saldos_cuentas'),
  ]);
  if (accounts.error) throw accounts.error;
  if (balances.error) throw balances.error;

  const balanceById = new Map(balances.data.map(({ cuenta_id, saldo }) => [cuenta_id, Number(saldo)]));
  return accounts.data
    .map((account) => ({ ...account, saldo: balanceById.get(account.id) ?? account.saldo_inicial }))
    .sort((a, b) => TYPE_ORDER.indexOf(a.tipo) - TYPE_ORDER.indexOf(b.tipo));
}

/** Totales en centavos. El ahorro cuenta como dinero propio (C-04); lo que se debe en tarjetas va aparte. */
export function accountTotals(accounts: Account[]) {
  const sum = (types: TipoCuenta[]) =>
    accounts.filter(({ tipo }) => types.includes(tipo)).reduce((total, { saldo }) => total + toCents(saldo), 0);
  const daily = sum(['diaria', 'efectivo']);
  const savings = sum(['ahorro']);
  return { total: daily + savings, daily, savings, owed: Math.max(0, -sum(['tarjeta'])) };
}

/** El usuario ya puso sus saldos: creó otra cuenta o guardó la que viene con la app, aunque sea en cero. */
export const hasSetBalances = (accounts: Account[]) =>
  accounts.length > 1 ||
  accounts.some(({ saldo_inicial, creado_en, actualizado_en }) => saldo_inicial !== 0 || actualizado_en !== creado_en);

export async function createAccount(input: {
  nombre: string;
  tipo: TipoCuenta;
  saldo: number;
  card?: CardFields;
}): Promise<void> {
  const { error } = await supabase
    .from('cuentas')
    .insert({ nombre: input.nombre.trim(), tipo: input.tipo, saldo_inicial: input.saldo, ...input.card });
  if (error) throw accountError(error);
}

/** Corrige el saldo cambiando el inicial: no crea movimientos ni altera los registrados. */
export async function updateAccount(
  account: Account,
  input: { nombre: string; saldo: number; card?: CardFields },
): Promise<void> {
  if (input.card && !input.card.anota_compras && account.anota_compras) {
    if (toCents(input.saldo) !== 0) {
      throw new Error('Para registrar solo el total, primero paga lo que debes o corrígelo a cero.');
    }
    await assertNoSchedules(account.id);
  }
  const saldo_inicial =
    (toCents(account.saldo_inicial) + toCents(input.saldo) - toCents(account.saldo)) / 100;
  const { error } = await supabase
    .from('cuentas')
    .update({ nombre: input.nombre.trim(), saldo_inicial, ...input.card })
    .eq('id', account.id)
    .select('id')
    .single();
  if (error) throw accountError(error);
}

async function assertNoSchedules(accountId: string): Promise<void> {
  const { data, error } = await supabase
    .from('movimientos_recurrentes')
    .select('id')
    .eq('cuenta_id', accountId)
    .eq('activo', true)
    .limit(1);
  if (error) throw error;
  if (data.length > 0) {
    throw new Error('Hay ingresos fijos o pagos activos en esta cuenta. Cámbialos a otra primero.');
  }
}

export async function setAccountActive(account: Account, activa: boolean): Promise<void> {
  if (!activa) {
    if (toCents(account.saldo) !== 0) {
      throw new Error('Para archivar la cuenta, su saldo debe ser cero. Pasa el dinero a otra cuenta.');
    }
    await assertNoSchedules(account.id);
    const [living, savings, accounts] = await Promise.all([
      supabase.from('para_vivir').select('cuenta_id').eq('cuenta_id', account.id).limit(1),
      supabase.from('ahorros').select('cuenta_origen_id, cuenta_destino_id'),
      supabase.from('cuentas').select('*'),
    ]);
    if (living.error) throw living.error;
    if (savings.error) throw savings.error;
    if (accounts.error) throw accounts.error;
    if (accounts.data.some((other) => other.activa && other.cuenta_pago_id === account.id)) {
      throw new Error('Con esta cuenta pagas una tarjeta. Cámbiala en la tarjeta antes de archivarla.');
    }
    const usedBySaving = savings.data.some(
      ({ cuenta_origen_id, cuenta_destino_id }) => cuenta_origen_id === account.id || cuenta_destino_id === account.id,
    );
    if (living.data.length > 0 || usedBySaving) {
      throw new Error('Mi plan usa esta cuenta para vivir o ahorrar. Cámbiala ahí antes de archivarla.');
    }
  }
  const { error } = await supabase.from('cuentas').update({ activa }).eq('id', account.id).select('id').single();
  if (error) throw accountError(error);
}

export async function deleteAccount(id: string): Promise<void> {
  const { error } = await supabase.from('cuentas').delete().eq('id', id).select('id').single();
  if (error) throw accountError(error);
}

export type TransferInput = Pick<Traspaso, 'cuenta_origen_id' | 'cuenta_destino_id' | 'monto' | 'fecha'>;

/** Pasa dinero entre cuentas propias (C-03): no es ingreso ni gasto. Devuelve su id. */
export async function createTransfer(input: TransferInput): Promise<string> {
  if (!isPositiveAmount(input.monto)) throw new Error('El monto debe ser mayor que cero.');
  if (input.cuenta_origen_id === input.cuenta_destino_id) throw new Error('Elige dos cuentas distintas.');
  if (input.fecha > todayIso()) throw new Error('La fecha no puede ser futura.');
  const { data, error } = await supabase.from('traspasos').insert(input).select('id').single();
  if (error) throw error;
  return data.id;
}

export async function listTransfers(desde: string): Promise<Traspaso[]> {
  const { data, error } = await supabase
    .from('traspasos')
    .select('*')
    .gte('fecha', desde)
    .order('fecha', { ascending: false });
  if (error) throw error;
  return data;
}

export async function deleteTransfer(id: string): Promise<void> {
  const { error } = await supabase.from('traspasos').delete().eq('id', id).select('id').single();
  if (error) throw error;
}
