import type { Plan } from '@/features/plan/service';
import { scheduleName } from '@/features/plan/plan-data';
import { addDays } from '@/lib/dates';
import { formatCurrency, formatDate } from '@/lib/formatters';

/** Aviso para una fecha (sección 10 del documento). Se muestra por la mañana. */
export type Alert = { date: string; title: string; body: string; screen: '/' | '/payments' };

/** Se reprograman cada vez que se usa la app; esto cubre a quien no la abre en semanas. */
const HORIZON_DAYS = 45;
/** iOS conserva como máximo 64 avisos pendientes. */
const MAX_ALERTS = 60;

const money = (cents: number) => formatCurrency(cents / 100);
const toCents = (amount: number) => Math.round(amount * 100);

type Input = Pick<Plan, 'periods' | 'schedules' | 'dates' | 'debts' | 'cards' | 'transfers'>;

/** `firstDay` es el primer día en que todavía se puede avisar: hoy o mañana. */
export function buildAlerts({ periods, schedules, dates, debts, cards, transfers }: Input, firstDay: string): Alert[] {
  const alerts: Alert[] = [];

  // A-01: ingreso y qué apartar.
  for (const period of periods) {
    const byDate = new Map<string, string[]>();
    for (const { date, name } of period.incomes) byDate.set(date, [...(byDate.get(date) ?? []), name]);
    const sum = (kind: string[]) =>
      period.lines.filter((line) => kind.includes(line.kind)).reduce((total, { amount }) => total + amount, 0);
    const payments = sum(['pago', 'tarjeta']);
    const savings = sum(['ahorro']);
    for (const [date, names] of byDate) {
      const steps =
        date === period.start
          ? [
              payments > 0 ? `Aparta ${money(payments)} para pagos.` : null,
              savings > 0 ? `Pasa ${money(savings)} a tu ahorro.` : null,
            ]
          : [];
      alerts.push({
        date,
        title: `Hoy llega ${names.join(' y ')}`,
        body: [...steps, 'Confírmalo en la app cuando lo recibas.'].filter(Boolean).join(' '),
        screen: '/',
      });
    }
  }

  // A-02 y A-03: pagos.
  const debtLeft = new Map(debts.map(({ programacion_id, restante }) => [programacion_id, toCents(restante)]));
  const scheduleById = new Map(schedules.map((schedule) => [schedule.id, schedule]));
  for (const { programacion_id, fecha } of [...dates].sort((a, b) => a.fecha.localeCompare(b.fecha))) {
    const schedule = scheduleById.get(programacion_id);
    if (schedule?.tipo !== 'gasto') continue;
    const left = debtLeft.get(programacion_id) ?? Infinity;
    const amount = Math.min(toCents(schedule.monto_esperado), left);
    if (amount <= 0) continue;
    debtLeft.set(programacion_id, left - amount);

    const name = scheduleName(schedule);
    if (!schedule.cobro_automatico) {
      alerts.push({
        date: addDays(fecha, -1),
        title: `Mañana: ${name}`,
        body: `Te toca pagar ${schedule.monto_variable ? 'cerca de ' : ''}${money(amount)}.`,
        screen: '/',
      });
    }
    if (schedule.monto_variable || schedule.cobro_automatico) {
      alerts.push({
        date: fecha,
        title: `Hoy: ${name}`,
        body: !schedule.cobro_automatico
          ? 'Al pagarlo, escribe el monto real.'
          : schedule.monto_variable
            ? `Se cobra solo, cerca de ${money(amount)}. Confirma en la app el monto real.`
            : `Se cobra solo: ${money(amount)}. Confírmalo en la app.`,
        screen: '/',
      });
    }
  }

  // A-02: las tarjetas también se pagan a mano.
  for (const { name, dues } of cards) {
    for (const { due, amount } of dues) {
      alerts.push({
        date: addDays(due, -1),
        title: `Mañana vence ${name}`,
        body: `Te toca pagar ${money(amount)}.`,
        screen: '/',
      });
    }
  }

  // A-04: con unos días para reaccionar; si ya no los hay, en el primer momento posible.
  const soon = (due: string, days: number) => {
    const date = addDays(due, -days);
    return date < firstDay && due >= firstDay ? firstDay : date;
  };
  for (const { atRisk } of periods) {
    for (const { name, due, missing } of atRisk) {
      alerts.push({
        date: soon(due, 3),
        title: `${name} en riesgo`,
        body: `Faltan ${money(missing)} para el ${formatDate(due)}.`,
        screen: '/',
      });
    }
  }
  for (const { toName, amount, neededBy } of transfers) {
    if (!neededBy) continue;
    alerts.push({
      date: soon(neededBy, 2),
      title: `A ${toName} le faltará dinero`,
      body: `Pásale ${money(amount)} antes del ${formatDate(neededBy)}.`,
      screen: '/',
    });
  }

  const last = addDays(firstDay, HORIZON_DAYS);
  return alerts
    .filter(({ date }) => date >= firstDay && date <= last)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, MAX_ALERTS);
}
