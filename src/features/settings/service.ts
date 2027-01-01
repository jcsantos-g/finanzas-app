import { DEFAULT_CURRENCY, isCurrencyCode, type CurrencyCode } from '@/lib/formatters';
import { supabase } from '@/lib/supabase';
import type { Preferencias } from '@/types/database';

export async function getCurrency(): Promise<CurrencyCode> {
  const { data, error } = await supabase.from('preferencias').select('moneda').maybeSingle();
  if (error) throw error;
  return data && isCurrencyCode(data.moneda) ? data.moneda : DEFAULT_CURRENCY;
}

/** La moneda se guarda al elegirla: si no hay preferencias, el usuario aún no la confirma. */
export async function hasSavedCurrency(): Promise<boolean> {
  const { data, error } = await supabase.from('preferencias').select('moneda').maybeSingle();
  if (error) throw error;
  return data !== null;
}

export async function saveCurrency(moneda: CurrencyCode): Promise<void> {
  const { error } = await supabase.from('preferencias').upsert({ moneda }, { onConflict: 'usuario_id' });
  if (error) throw error;
}

export type CutOrder = Preferencias['recortar_primero'];

/** Qué se recorta primero si falta dinero (E-06). */
export async function getCutOrder(): Promise<CutOrder> {
  const { data, error } = await supabase.from('preferencias').select('recortar_primero').maybeSingle();
  if (error) throw error;
  return data?.recortar_primero ?? 'gustos';
}

export async function saveCutOrder(recortar_primero: CutOrder): Promise<void> {
  const { error } = await supabase.from('preferencias').upsert({ recortar_primero }, { onConflict: 'usuario_id' });
  if (error) throw error;
}
