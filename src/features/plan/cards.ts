import { addDays, firstMonthlyDate, lastMonthlyDate } from '@/lib/dates';

/** Cálculo de una tarjeta de crédito (T-01 a T-07). Todos los montos están en CENTAVOS. */

export type CardInput = {
  id: string;
  name: string;
  /** Cuenta de la que sale el dinero para pagarla. */
  payFrom: string | null;
  cutDay: number;
  payDay: number;
  createdOn: string;
  /** Lo que se debe hoy. */
  owed: number;
  /** Lo que ya se debía al crear la tarjeta (T-07). */
  initialDebt: number;
  /** Compras (positivas) y pagos o devoluciones (negativos). */
  entries: { date: string; amount: number }[];
};

export type CardStatus = {
  id: string;
  name: string;
  payFrom: string | null;
  owed: number;
  /** Lo que queda por pagar del último estado de cuenta. */
  statement: { due: string; amount: number } | null;
  /** Todo lo que se debe, por fecha de pago. */
  dues: { due: string; amount: number }[];
  /** Parte de lo que se debe que ya existía al crear la tarjeta. */
  initialLeft: number;
  /** Fecha con la que se decide qué ingreso cubre esa deuda inicial. */
  initialDue: string;
  createdOn: string;
  /** Deuda al empezar un día: la inicial y la de compras. */
  owedBefore: (date: string) => { initial: number; purchases: number };
};

const sum = (items: CardInput['entries']) => items.reduce((total, { amount }) => total + amount, 0);

export function cardStatus(card: CardInput, today: string): CardStatus {
  const { cutDay, payDay, createdOn, entries, initialDebt } = card;
  const owed = Math.max(0, card.owed);
  const credits = (items: CardInput['entries']) => -sum(items.filter(({ amount }) => amount < 0));

  // El corte cierra al terminar su día: las compras de hoy aún no están en un estado de cuenta.
  const lastCut = lastMonthlyDate(addDays(today, -1), cutDay);
  const sinceCut = entries.filter(({ date }) => date > lastCut);
  const owedAtCut = card.owed - sum(sinceCut);
  const statementAmount = Math.min(owed, Math.max(0, owedAtCut - credits(sinceCut)));

  const dueAfter = (cut: string) => firstMonthlyDate(addDays(cut, 1), [payDay]);
  const initialDue = firstMonthlyDate(createdOn, [payDay]);
  // Lo que se debía al crear la tarjeta no pudo vencer antes de crearla.
  const statementDue = dueAfter(lastCut) < createdOn ? initialDue : dueAfter(lastCut);
  const statement = statementAmount > 0 ? { due: statementDue, amount: statementAmount } : null;

  const dues = statement ? [{ ...statement }] : [];
  const rest = owed - statementAmount;
  if (rest > 0) {
    const due = dueAfter(firstMonthlyDate(today, [cutDay]));
    const same = dues.find((item) => item.due === due);
    if (same) same.amount += rest;
    else dues.push({ due, amount: rest });
  }

  return {
    id: card.id,
    name: card.name,
    payFrom: card.payFrom,
    owed,
    statement,
    dues,
    initialLeft: Math.min(owed, Math.max(0, initialDebt - credits(entries))),
    initialDue,
    createdOn,
    owedBefore: (date) => {
      const before = entries.filter((entry) => entry.date < date);
      const initial = Math.max(0, initialDebt - credits(before));
      const total = card.owed - sum(entries.filter((entry) => entry.date >= date));
      return { initial, purchases: Math.max(0, total - initial) };
    },
  };
}
