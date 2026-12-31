import { supabase } from '@/lib/supabase';

import { createTransfer, deleteAccount, listAccounts, setAccountActive, updateAccount, type Account } from '../service';

jest.mock('@/lib/supabase', () => ({ supabase: { from: jest.fn(), rpc: jest.fn() } }));

const fromMock = supabase.from as unknown as jest.Mock;
const rpcMock = supabase.rpc as unknown as jest.Mock;

function mockQuery(result: { data: unknown; error: unknown }) {
  const query: Record<string, unknown> = {
    then: (resolve: (value: typeof result) => unknown) => resolve(result),
  };
  for (const method of ['select', 'order', 'update', 'delete', 'eq', 'limit', 'single', 'insert']) {
    query[method] = jest.fn(() => query);
  }
  fromMock.mockReturnValueOnce(query);
  return query;
}

const account: Account = {
  id: 'c-1',
  usuario_id: 'u-1',
  nombre: 'Banco',
  tipo: 'diaria',
  dia_corte: null,
  dia_pago: null,
  cuenta_pago_id: null,
  anota_compras: true,
  saldo_inicial: 100,
  activa: true,
  creado_en: '',
  actualizado_en: '',
  saldo: 80.1,
};

describe('servicio de cuentas', () => {
  beforeEach(() => jest.resetAllMocks());

  it('une cada cuenta con su saldo y pone primero las de uso diario', async () => {
    mockQuery({ data: [{ ...account, id: 'a', tipo: 'ahorro' }, account], error: null });
    rpcMock.mockResolvedValue({ data: [{ cuenta_id: 'c-1', saldo: 80.1 }, { cuenta_id: 'a', saldo: 5 }], error: null });
    const accounts = await listAccounts();
    expect(accounts.map(({ id, saldo }) => [id, saldo])).toEqual([['c-1', 80.1], ['a', 5]]);
  });

  it('corrige el saldo sin perder lo ya registrado', async () => {
    const query = mockQuery({ data: { id: 'c-1' }, error: null });
    await updateAccount(account, { nombre: ' Banco ', saldo: 90.3 });
    expect(query.update).toHaveBeenCalledWith({ nombre: 'Banco', saldo_inicial: 110.2 });
  });

  it('no archiva una cuenta con dinero o con pagos activos', async () => {
    await expect(setAccountActive(account, false)).rejects.toThrow('saldo debe ser cero');
    mockQuery({ data: [{ id: 'p-1' }], error: null });
    await expect(setAccountActive({ ...account, saldo: 0 }, false)).rejects.toThrow('pagos activos');
  });

  it('explica por qué no se puede eliminar una cuenta usada', async () => {
    mockQuery({ data: null, error: { code: '23503', message: 'foreign key' } });
    await expect(deleteAccount('c-1')).rejects.toThrow('Archívala');
  });

  it('valida los traspasos sin consultar la base', async () => {
    const transfer = { cuenta_origen_id: 'a', cuenta_destino_id: 'b', monto: 10, fecha: '2020-01-01' };
    await expect(createTransfer({ ...transfer, monto: 0 })).rejects.toThrow('mayor que cero');
    await expect(createTransfer({ ...transfer, cuenta_destino_id: 'a' })).rejects.toThrow('distintas');
    await expect(createTransfer({ ...transfer, fecha: '2999-01-01' })).rejects.toThrow('futura');
    expect(fromMock).not.toHaveBeenCalled();
  });
});
