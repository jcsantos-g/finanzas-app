import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import { todayIso } from '@/lib/dates';
import { getErrorMessage } from '@/lib/errors';

import { scheduleName } from './plan-data';
import type { Schedule } from './schedule';
import { paySchedule, skipSchedule, undoSchedule } from './service';

/** Acciones de las tarjetas de ingresos y pagos: registrar, omitir, editar y deshacer. */
export function useScheduleActions(reload: () => Promise<void>) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [last, setLast] = useState<{ before: Schedule; label: string } | null>(null);

  // Al salir de la pantalla ya no se puede deshacer: los datos pudieron cambiar.
  useFocusEffect(useCallback(() => () => setLast(null), []));

  async function run(operation: () => Promise<void>, done: typeof last) {
    setSaving(true);
    setError(null);
    setLast(null);
    try {
      await operation();
      setLast(done);
    } catch (e) {
      setError(getErrorMessage(e));
    }
    await reload();
    setSaving(false);
  }

  return {
    saving,
    error,
    last: last ? { label: last.label, undo: () => void run(() => undoSchedule(last.before), null) } : null,
    /** Propiedades de ScheduleCard. */
    cardProps: (schedule: Schedule) => {
      const name = scheduleName(schedule);
      const paid = schedule.tipo === 'ingreso' ? 'recibido' : 'pagado';
      return {
        schedule,
        today: todayIso(),
        disabled: saving,
        onEdit: () =>
          router.push({ pathname: '/schedule-form', params: { type: schedule.tipo, id: schedule.id } }),
        onPay: (amount: number | null) =>
          void run(() => paySchedule(schedule, amount), { before: schedule, label: `${name}: ${paid}.` }),
        onSkip: () => void run(() => skipSchedule(schedule), { before: schedule, label: `${name}: omitido.` }),
      };
    },
  };
}
