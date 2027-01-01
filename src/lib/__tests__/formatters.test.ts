import { formatDate, formatDay } from '../formatters';

const today = '2026-03-15';

describe('formatDate', () => {
  it('muestra el año solo si no es el actual', () => {
    expect(formatDate('2026-03-05', today)).toBe('5 mar');
    expect(formatDate('2027-01-05', today)).toBe('5 ene 2027');
  });
});

describe('formatDay', () => {
  it('nombra hoy y ayer', () => {
    expect(formatDay(today, today)).toBe('Hoy');
    expect(formatDay('2026-03-14', today)).toBe('Ayer');
    expect(formatDay('2026-03-13', today)).toBe('13 mar');
  });
});
