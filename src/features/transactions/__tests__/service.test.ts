import { supabase } from '@/lib/supabase';

import { createTransaction, deleteTransaction, isEditableTransaction, updateTransaction } from '../service';

jest.mock('@/lib/supabase', () => ({
  supabase: { from: jest.fn(), auth: { getUser: jest.fn() } },
}));

const fromMock = jest.mocked(supabase.from);

/** Simula la cadena de consultas de Supabase: cada `from()` entrega el siguiente resultado. */
function mockQuery(result: { data: unknown; error: unknown }) {
  type Query = Record<'select' | 'eq' | 'update' | 'delete' | 'single', jest.Mock> & {
    then: (resolve: (value: typeof result) => unknown) => unknown;
  };
  const query: Query = {
    select: jest.fn(() => query),
    eq: jest.fn(() => query),
    update: jest.fn(() => query),
    delete: jest.fn(() => query),
    single: jest.fn(() => query),
    then: (resolve: (value: typeof result) => unknown) => resolve(result),
  };
  fromMock.mockReturnValueOnce(query as unknown as ReturnType<typeof supabase.from>);
  return query;
}

const input = { tipo: 'gasto' as const, categoria_id: 'cat-1', monto: 10, fecha: '2020-01-15' };

describe('servicio de movimientos', () => {
  beforeEach(() => jest.resetAllMocks());

  it('rechaza montos no positivos sin consultar la base (RN-02)', async () => {
    await expect(createTransaction({ ...input, monto: 0 })).rejects.toThrow('mayor que cero');
    expect(fromMock).not.toHaveBeenCalled();
  });

  it('rechaza fechas futuras sin consultar la base', async () => {
    await expect(createTransaction({ ...input, fecha: '2999-01-01' })).rejects.toThrow('futura');
    expect(fromMock).not.toHaveBeenCalled();
  });

  it('permite modificar manuales y recurrentes, pero no los de IA', () => {
    expect(isEditableTransaction({ origen: 'manual' })).toBe(true);
    expect(isEditableTransaction({ origen: 'recurrente' })).toBe(true);
    expect(isEditableTransaction({ origen: 'ia' })).toBe(false);
  });

  it('no cambia el tipo de un movimiento', async () => {
    mockQuery({ data: { origen: 'manual', tipo: 'ingreso' }, error: null });
    await expect(updateTransaction('mov-1', input)).rejects.toThrow('tipo');
    expect(fromMock).toHaveBeenCalledTimes(1);
  });

  it('conserva la descripción y el vínculo al actualizar sin enviarlos', async () => {
    mockQuery({ data: { origen: 'recurrente', tipo: 'gasto' }, error: null });
    const update = mockQuery({ data: { id: 'mov-1' }, error: null });

    await updateTransaction('mov-1', input);

    expect(update.update).toHaveBeenCalledWith({ categoria_id: 'cat-1', monto: 10, fecha: '2020-01-15' });
  });

  it('avisa si no se eliminó ningún movimiento', async () => {
    mockQuery({ data: { origen: 'manual', tipo: 'gasto' }, error: null });
    mockQuery({ data: [], error: null });
    await expect(deleteTransaction('mov-1')).rejects.toThrow('No se encontró');
  });
});
