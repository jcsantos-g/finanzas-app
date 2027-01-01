import {
  addDays,
  addMonths,
  calendarDays,
  daysInMonth,
  firstMonthlyDate,
  monthOf,
  monthRange,
  monthsBetween,
  toggleMonthDay,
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

describe('calendarDays', () => {
  it('empieza en lunes y deja vacíos los días anteriores al 1', () => {
    const march = calendarDays({ year: 2026, month: 3 }); // El 1 de marzo de 2026 es domingo.
    expect(march.slice(0, 7)).toEqual([null, null, null, null, null, null, '2026-03-01']);
    expect(march.at(-1)).toBe('2026-03-31');
    expect(calendarDays({ year: 2026, month: 6 })[0]).toBe('2026-06-01'); // Lunes.
  });
});

describe('toggleMonthDay', () => {
  it('agrega en orden y quita', () => {
    expect(toggleMonthDay([30], 15)).toEqual([15, 30]);
    expect(toggleMonthDay([15, 30], 30)).toEqual([15]);
  });

  it('deja solo un día mayor que 28, para que no coincidan en febrero', () => {
    expect(toggleMonthDay([15, 30], 31)).toEqual([15, 31]);
    expect(toggleMonthDay([28], 30)).toEqual([28, 30]);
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
