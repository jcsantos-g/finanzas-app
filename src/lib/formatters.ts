import { addDays, todayIso, type Month } from './dates';

/** Monedas disponibles. La región define el símbolo y los separadores. */
export const CURRENCIES = {
  USD: { label: 'Dólar (USD)', locale: 'es-US' },
  MXN: { label: 'Peso mexicano', locale: 'es-MX' },
  GTQ: { label: 'Quetzal', locale: 'es-GT' },
  HNL: { label: 'Lempira', locale: 'es-HN' },
  EUR: { label: 'Euro', locale: 'es-ES' },
} as const;

export type CurrencyCode = keyof typeof CURRENCIES;
export const DEFAULT_CURRENCY: CurrencyCode = 'MXN';

export function isCurrencyCode(value: string): value is CurrencyCode {
  return value in CURRENCIES;
}

function createFormatter(code: CurrencyCode) {
  return new Intl.NumberFormat(CURRENCIES[code].locale, { style: 'currency', currency: code });
}

let currency = createFormatter(DEFAULT_CURRENCY);

/** Cambia la moneda de toda la app. Solo la llama AppDataProvider. */
export function setCurrency(code: CurrencyCode): void {
  currency = createFormatter(code);
}

/** 1234.5 -> "$1,234.50", en la moneda elegida por el usuario. */
export function formatCurrency(amount: number): string {
  return currency.format(amount);
}

/** "2026-03-15" -> "15 mar", o "15 mar 2026" si no es del año actual. */
export function formatDate(isoDate: string, today = todayIso()): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
    year: isoDate.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric',
  });
}

/** Título de un día en una lista: "Hoy", "Ayer" o la fecha. */
export function formatDay(isoDate: string, today = todayIso()): string {
  if (isoDate === today) return 'Hoy';
  return isoDate === addDays(today, -1) ? 'Ayer' : formatDate(isoDate, today);
}

/** [15, 30] -> "Días 15, 30" */
export function formatMonthDays(days: number[]): string {
  return `${days.length === 1 ? 'Día' : 'Días'} ${days.join(', ')}`;
}

/** { year: 2026, month: 3 } -> "marzo de 2026", o "mar" en la versión corta. */
export function formatMonth({ year, month }: Month, style: 'long' | 'short' = 'long'): string {
  const date = new Date(year, month - 1, 1);
  return style === 'short'
    ? date.toLocaleDateString('es-MX', { month: 'short' })
    : date.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
}
