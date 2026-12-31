import { supabase } from '@/lib/supabase';
import type { Categoria, TipoMovimiento } from '@/types/database';

/** Lista las categorías del usuario de un tipo (ingreso o gasto), ordenadas por nombre. */
export async function listCategories(tipo: TipoMovimiento): Promise<Categoria[]> {
  const { data, error } = await supabase
    .from('categorias')
    .select('*')
    .eq('tipo', tipo)
    .order('nombre', { ascending: true });
  if (error) throw error;
  return data;
}

/** Traduce los errores de la base que el usuario puede resolver. */
function categoryError(error: { code?: string; message: string }): Error {
  if (error.code === '23505') return new Error('Ya tienes una categoría con ese nombre.');
  if (error.code === '23503') {
    return new Error('Esta categoría ya se usa en movimientos, pagos o tu plan. Puedes cambiarle el nombre.');
  }
  return new Error(error.message);
}

/** Crea una categoría o cambia el nombre y el ícono de una existente. Su tipo no cambia. */
export async function saveCategory(
  id: string | null,
  { nombre, icono, tipo }: Pick<Categoria, 'nombre' | 'icono' | 'tipo'>,
): Promise<void> {
  const fields = { nombre: nombre.trim(), icono };
  if (fields.nombre === '') throw new Error('Escribe un nombre.');
  const { error } = id
    ? await supabase.from('categorias').update(fields).eq('id', id).select('id').single()
    : await supabase.from('categorias').insert({ ...fields, tipo });
  if (error) throw categoryError(error);
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await supabase.from('categorias').delete().eq('id', id).select('id').single();
  if (error) throw categoryError(error);
}
