import { todayIso } from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import type { MovimientoRecurrente } from '@/types/database';

import { resolveRecurringOccurrence } from '../service';

jest.mock('@/lib/supabase', () => ({
  supabase: { rpc: jest.fn() },
}));

const rpcMock = supabase.rpc as unknown as jest.Mock;

const schedule: MovimientoRecurrente = {
  id: 'rec-1',
  usuario_id: 'user-1',
  categoria_id: 'cat-1',
  tipo: 'gasto',
  monto_esperado: 100,
  frecuencia: 'mensual',
  fecha_inicio: '2026-01-31',
  proxima_fecha: '2026-02-28',
  descripcion: null,
  activo: true,
  creado_en: '2026-01-01T00:00:00Z',
  actualizado_en: '2026-01-01T00:00:00Z',
};

describe('resolveRecurringOccurrence', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    rpcMock.mockResolvedValue({ data: '2026-03-31', error: null });
  });

  it('confirma con el monto real, la fecha de hoy y la siguiente fecha (RN-06, RN-09, RN-10)', async () => {
    await resolveRecurringOccurrence(schedule, 'confirmar', 120);

    expect(rpcMock).toHaveBeenCalledWith('resolver_movimiento_recurrente', {
      p_movimiento_recurrente_id: 'rec-1',
      p_fecha_programada: '2026-02-28',
      p_proxima_fecha: '2026-03-31',
      p_accion: 'confirmar',
      p_monto: 120,
      p_fecha_real: todayIso(),
    });
  });

  it('al omitir no envía monto ni fecha real (RN-07)', async () => {
    await resolveRecurringOccurrence(schedule, 'omitir', null);

    expect(rpcMock).toHaveBeenCalledWith(
      'resolver_movimiento_recurrente',
      expect.objectContaining({ p_accion: 'omitir', p_monto: null, p_fecha_real: null }),
    );
  });

  it('no confirma con un monto no positivo (RN-02)', async () => {
    await expect(resolveRecurringOccurrence(schedule, 'confirmar', 0)).rejects.toThrow('mayor que cero');
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it('propaga el error de la base', async () => {
    rpcMock.mockResolvedValue({ data: null, error: { message: 'La ocurrencia ya fue resuelta' } });
    await expect(resolveRecurringOccurrence(schedule, 'omitir', null)).rejects.toEqual({
      message: 'La ocurrencia ya fue resuelta',
    });
  });
});
