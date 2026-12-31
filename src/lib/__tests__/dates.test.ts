import {
  addDays,
  addMonths,
  daysInMonth,
  firstMonthlyDate,
  monthOf,
  monthRange,
  monthsBetween,
  parseDisplayDate,
  toDisplayDate,
} from '../dates';

describe('firstMonthlyDate', () => {
  it('elige el día más cercano, incluido hoy', () => {
    expect(firstMonthlyDate('2026-03-15', [30, 15])).toBe('2026-03-15');
    expect(firstMonthlyDate('2026-03-16', [30, 15])).toBe('2026-03-30');
  });

  it('pasa al mes y al año siguientes', () => {
    expect(firstMonthlyDate('2026-12-31', [15, 30])).toBe('2027-01-15');
  });

  it('usa el último día si no existe en el mes', () => {
    expect(firstMonthlyDate('2026-02-16', [30])).toBe('2026-02-28');
  });
});

describe('parseDisplayDate y toDisplayDate', () => {
  it('convierte en ambos sentidos', () => {
    expect(parseDisplayDate('5/3/2026')).toBe('2026-03-05');
    expect(toDisplayDate('2026-03-05')).toBe('05/03/2026');
  });

  it('rechaza fechas que no existen', () => {
    expect(parseDisplayDate('31/02/2026')).toBeNull();
    expect(parseDisplayDate('2026-03-05')).toBeNull();
  });
});

describe('daysInMonth y monthRange', () => {
  it('calcula los días de febrero según el año', () => {
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2028, 2)).toBe(29);
  });

  it('devuelve el primer y último día del mes', () => {
    expect(monthRange(2026, 4)).toEqual({ start: '2026-04-01', end: '2026-04-30' });
  });
});

describe('addDays', () => {
  it('suma y resta días cruzando mes y año', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
  });
});

describe('meses', () => {
  it('suma y resta meses cruzando el año', () => {
    expect(addMonths({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 });
    expect(addMonths({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
    expect(addMonths({ year: 2026, month: 3 }, -14)).toEqual({ year: 2025, month: 1 });
  });

  it('cuenta los meses entre dos fechas', () => {
    expect(monthsBetween(monthOf('2025-11-30'), monthOf('2026-02-01'))).toBe(3);
    expect(monthsBetween(monthOf('2026-02-01'), monthOf('2026-01-31'))).toBe(-1);
  });
});
