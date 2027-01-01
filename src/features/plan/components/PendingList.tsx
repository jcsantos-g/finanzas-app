import { ThemedText } from '@/components/themed-text';
import { ErrorState, ListGroup, UndoCard } from '@/components/ui';

import type { useScheduleActions } from '../hooks';
import type { Schedule } from '../schedule';
import { scheduleFunding } from '../funding';
import type { Plan } from '../service';
import { ScheduleRow } from './ScheduleRow';

type Props = {
  schedules: Schedule[];
  actions: ReturnType<typeof useScheduleActions>;
  /** Para mostrar de qué ingreso sale cada pago. */
  plan?: Plan;
};

/** Ingresos y pagos cuya fecha ya llegó. Nada se registra hasta que el usuario lo confirma (I-02, P-03). */
export function PendingList({ schedules, actions, plan }: Props) {
  return (
    <>
      {actions.last ? (
        <UndoCard label={actions.last.label} onUndo={actions.last.undo} disabled={actions.saving} />
      ) : null}
      {actions.error ? <ErrorState message={actions.error} /> : null}
      {schedules.length > 0 ? (
        <>
          <ThemedText type="heading">{`Por confirmar (${schedules.length})`}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Ya llegó su fecha. No cambian tu saldo hasta que los confirmes.
          </ThemedText>
        </>
      ) : null}
      <ListGroup>
        {schedules.map((schedule) => (
          <ScheduleRow
            key={`${schedule.id}:${schedule.proxima_fecha}`}
            {...actions.rowProps(schedule)}
            funding={scheduleFunding(plan ?? null, schedule)}
          />
        ))}
      </ListGroup>
    </>
  );
}
