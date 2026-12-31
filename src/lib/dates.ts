/** Fechas como texto ISO "YYYY-MM-DD" para evitar problemas de zona horaria. */

const pad = (n: number) => String(n).padStart(2, '0');

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayIso(): string {
  return toIsoDate(new Date());
}

function parse(iso: string): { y: number; m: number; d: number } {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate(); // month: 1-12
}

/** Primer y último día de un mes (month: 1-12). */
export function monthRange(year: number, month: number): { start: string; end: string } {
  return {
    start: `${year}-${pad(month)}-01`,
    end: `${year}-${pad(month)}-${pad(daysInMonth(year, month))}`,
  };
}

/** Mes del calendario (month: 1-12). */
export type Month = { year: number; month: number };

/** Suma (o resta, con negativos) meses. */
export function addMonths({ year, month }: Month, count: number): Month {
  const index = year * 12 + (month - 1) + count;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/** Mes de una fecha ISO "YYYY-MM-DD". */
export function monthOf(isoDate: string): Month {
  const { y, m } = parse(isoDate);
  return { year: y, month: m };
}

/** Meses que van de `from` a `to`: 0 si es el mismo, negativo si `to` es anterior. */
export function monthsBetween(from: Month, to: Month): number {
  return (to.year - from.year) * 12 + (to.month - from.month);
}

/**
 * Primera fecha, desde `fromIso` inclusive, que cae en alguno de los días del mes.
 * Si el día no existe en el mes, usa el último. Las fechas siguientes las calcula la
 * base de datos (función `siguiente_fecha`).
 */
export function firstMonthlyDate(fromIso: string, days: number[]): string {
  const { y, m } = parse(fromIso);
  const candidates = [0, 1].flatMap((offset) => {
    const year = m + offset > 12 ? y + 1 : y;
    const month = m + offset > 12 ? 1 : m + offset;
    return days.map((day) => `${year}-${pad(month)}-${pad(Math.min(day, daysInMonth(year, month)))}`);
  });
  return candidates.filter((date) => date >= fromIso).sort()[0];
}

/** Última fecha, hasta `untilIso` inclusive, que cae en ese día del mes (o el último, si no existe). */
export function lastMonthlyDate(untilIso: string, day: number): string {
  const { y, m } = parse(untilIso);
  const inMonth = (year: number, month: number) => `${year}-${pad(month)}-${pad(Math.min(day, daysInMonth(year, month)))}`;
  const current = inMonth(y, m);
  if (current <= untilIso) return current;
  return m === 1 ? inMonth(y - 1, 12) : inMonth(y, m - 1);
}

/** "05/03/2026" -> "2026-03-05", o null si no es una fecha real. */
export function parseDisplayDate(text: string): string | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text.trim());
  if (!match) return null;
  const [day, month, year] = match.slice(1).map(Number);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** "2026-03-05" -> "05/03/2026", para campos de texto editables. */
export function toDisplayDate(isoDate: string): string {
  return isoDate.split('-').reverse().join('/');
}

/** Suma (o resta, con negativos) días a una fecha ISO "YYYY-MM-DD". */
export function addDays(isoDate: string, days: number): string {
  const { y, m, d } = parse(isoDate);
  return toIsoDate(new Date(y, m - 1, d + days));
}
