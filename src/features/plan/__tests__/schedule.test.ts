import {
  buildScheduleInput,
  describeFrequency,
  emptyForm,
  formFromSchedule,
  isPending,
  parseMonthDays,
  recordDate,
  type Schedule,
} from '../schedule';

const today = '2026-03-16';

const schedule: Schedule = {
  id: 'p-1',
  usuario_id: 'u-1',
  categoria_id: 'cat-1',
  cuenta_id: 'cta-1',
  tipo: 'gasto',
  nombre: 'Internet',
  monto_esperado: 30,
  monto_variable: false,
  cobro_automatico: false,
  dias_mes: [5],
  deuda_total: null,
  apartar_antes: null,
  agrupar: true,
  frecuencia: 'mensual',
  fecha_inicio: '2026-01-05',
  proxima_fecha: '2026-03-05',
  descripcion: null,
  activo: true,
  creado_en: '',
  actualizado_en: '',
  restante: null,
};

const newForm = { ...emptyForm('gasto', 'cta-1', today), name: ' Luz ', amount: 20, categoryId: 'cat-1' };

describe('parseMonthDays', () => {
  it('ordena y quita repetidos', () => {
    expect(parseMonthDays('30, 15,15')).toEqual([15, 30]);
    expect(parseMonthDays('15 y 30')).toEqual([15, 30]);
  });

  it('rechaza días inválidos o que coincidirían en febrero', () => {
    for (const text of ['', '0', '32', 'lunes', '1.5', '29, 30']) expect(parseMonthDays(text)).toBeNull();
  });
});

describe('buildScheduleInput', () => {
  it('guarda el reparto decidido por el usuario solo donde aplica (R-08)', () => {
    const form = { ...newForm, monthDays: '20', splitByHand: true, setAsideBefore: 8 };
    expect(buildScheduleInput(form, null, today).apartar_antes).toBe(8);
    expect(buildScheduleInput({ ...form, setAsideBefore: null }, null, today).apartar_antes).toBe(0);
    expect(buildScheduleInput({ ...form, splitByHand: false }, null, today).apartar_antes).toBeNull();
    const yearly = { ...form, frequency: 'anual' as const, nextDate: '20/03/2026' };
    expect(buildScheduleInput(yearly, null, today).apartar_antes).toBeNull();
    expect(() => buildScheduleInput({ ...form, setAsideBefore: 21 }, null, today)).toThrow('no puede ser mayor');
  });

  it('calcula la primera fecha de un pago nuevo', () => {
    const input = buildScheduleInput({ ...newForm, monthDays: '5' }, null, today);
    expect(input).toMatchObject({ nombre: 'Luz', dias_mes: [5], proxima_fecha: '2026-04-05', restante: null });
  });

  it('conserva la fecha vencida si no cambian los días (P-04)', () => {
    const input = buildScheduleInput({ ...formFromSchedule(schedule), amount: 35 }, schedule, today);
    expect(input.monto_esperado).toBe(35);
    expect(input.proxima_fecha).toBeUndefined();
  });

  it('recalcula la fecha si cambian los días', () => {
    const input = buildScheduleInput({ ...formFromSchedule(schedule), monthDays: '20' }, schedule, today);
    expect(input.proxima_fecha).toBe('2026-03-20');
  });

  it('no permite empezar en el pasado', () => {
    const form = { ...newForm, frequency: 'anual' as const, nextDate: '15/03/2026' };
    expect(() => buildScheduleInput(form, null, today)).toThrow('anterior a hoy');
  });

  it('exige nombre, monto, categoría y saldo de la deuda', () => {
    const valid = { ...newForm, monthDays: '5' };
    expect(() => buildScheduleInput({ ...valid, name: ' ' }, null, today)).toThrow('nombre');
    expect(() => buildScheduleInput({ ...valid, amount: 0 }, null, today)).toThrow('mayor que cero');
    expect(() => buildScheduleInput({ ...valid, categoryId: null }, null, today)).toThrow('categoría');
    expect(() => buildScheduleInput({ ...valid, isDebt: true }, null, today)).toThrow('cuánto falta');
  });

});

describe('confirmación', () => {
  it('pide confirmar desde su fecha y solo si está activo (I-02, P-03)', () => {
    expect(isPending(schedule, today)).toBe(true);
    expect(isPending({ ...schedule, proxima_fecha: today }, today)).toBe(true);
    expect(isPending({ ...schedule, proxima_fecha: '2026-03-17' }, today)).toBe(false);
    expect(isPending({ ...schedule, activo: false }, today)).toBe(false);
  });

  it('usa la fecha programada en ingresos y cobros automáticos, y hoy en los demás', () => {
    expect(recordDate({ ...schedule, cobro_automatico: true }, today)).toBe('2026-03-05');
    expect(recordDate({ cobro_automatico: true, proxima_fecha: '2026-03-20' }, today)).toBe(today);
    expect(recordDate(schedule, today)).toBe(today);
  });
});

describe('describeFrequency', () => {
  it('usa el día de inicio en los registros anteriores', () => {
    expect(describeFrequency({ ...schedule, dias_mes: null })).toBe('Día 5');
    expect(describeFrequency({ ...schedule, dias_mes: [15, 30] })).toBe('Días 15, 30');
  });
});
