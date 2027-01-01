import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import {
  Button,
  CategoryPicker,
  Collapsible,
  ConfirmModal,
  DatePickerField,
  ErrorState,
  LoadingState,
  MoneyInput,
  MonthDayPicker,
  OptionSelector,
  ScreenContainer,
  TextField,
} from '@/components/ui';
import { isUsable, listAccounts, type Account } from '@/features/accounts/service';
import { listCategories } from '@/features/categories/service';
import { todayIso } from '@/lib/dates';
import { getErrorMessage } from '@/lib/errors';
import type { Categoria, Frecuencia } from '@/types/database';

import {
  buildScheduleInput,
  canSplitByHand,
  describeOptions,
  emptyForm,
  formFromSchedule,
  FREQUENCY_OPTIONS,
  rankCategories,
  type Schedule,
  type ScheduleForm,
} from './schedule';
import { createSchedule, deleteSchedule, listSchedules, setScheduleActive, updateSchedule } from './service';

type Loaded = { schedule: Schedule | null; categories: Categoria[]; accounts: Account[] };

const YES_NO = [
  { value: 'no', label: 'No' },
  { value: 'si', label: 'Sí' },
] as const;

const toOption = (value: boolean) => (value ? 'si' : 'no');

export function ScheduleFormScreen() {
  const router = useRouter();
  const { id, type, name, variable } = useLocalSearchParams<{
    id?: string;
    type?: string;
    /** Valores sugeridos al crear. */
    name?: string;
    variable?: string;
  }>();
  const tipo = type === 'ingreso' ? 'ingreso' : 'gasto';
  const isIncome = tipo === 'ingreso';

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [form, setForm] = useState<ScheduleForm | null>(null);
  const [allFrequencies, setAllFrequencies] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([listAccounts(), listCategories(tipo), listSchedules(tipo)])
      .then(([accounts, categories, schedules]) => {
        if (!active) return;
        const schedule = schedules.find((item) => item.id === id) ?? null;
        if (id && !schedule) throw new Error('No se encontró. Es posible que se haya eliminado.');
        const available = accounts.filter(
          (account) =>
            account.id === schedule?.cuenta_id || (isUsable(account) && !(isIncome && account.tipo === 'tarjeta')),
        );
        if (available.length === 0) throw new Error('Crea una cuenta primero.');
        setLoaded({ schedule, categories: rankCategories(categories, schedules), accounts: available });
        setForm(
          schedule
            ? formFromSchedule(schedule)
            : { ...emptyForm(tipo, available[0].id, todayIso()), name: name ?? '', variable: variable === 'si' },
        );
      })
      .catch((e: unknown) => {
        if (active) setError(getErrorMessage(e));
      });
    return () => {
      active = false;
    };
  }, [id, tipo, isIncome, name, variable]);

  async function run(operation: () => Promise<void>) {
    setSaving(true);
    setError(null);
    try {
      await operation();
      router.back();
    } catch (e) {
      setError(getErrorMessage(e));
    }
    setConfirmDelete(false);
    setSaving(false);
  }

  if (!form || !loaded) {
    return (
      <ScreenContainer>{error ? <ErrorState message={error} /> : <LoadingState message="Cargando..." />}</ScreenContainer>
    );
  }

  const { schedule, categories, accounts } = loaded;
  const accountName = accounts.find((account) => account.id === form.accountId)?.nombre ?? 'tu cuenta';
  const update = (changes: Partial<ScheduleForm>) => setForm({ ...form, ...changes });

  async function save(current: ScheduleForm) {
    const input = buildScheduleInput(current, schedule, todayIso());
    if (schedule) await updateSchedule(schedule.id, input);
    else await createSchedule(input);
  }

  return (
    <ScreenContainer scroll>
      <TextField
        label="Nombre"
        value={form.name}
        onChangeText={(name) => update({ name })}
        placeholder={isIncome ? 'Ej. Sueldo' : 'Ej. Internet'}
        maxLength={60}
        autoCapitalize="sentences"
      />
      <MoneyInput label="Monto" value={form.amount} onChange={(amount) => update({ amount })} />
      <OptionSelector
        label="¿Cada cuánto?"
        options={
          allFrequencies || form.frequency !== 'mensual'
            ? FREQUENCY_OPTIONS
            : [FREQUENCY_OPTIONS[0], { value: 'otra', label: 'Otra frecuencia' }]
        }
        value={form.frequency as Frecuencia | 'otra'}
        onChange={(frequency) => {
          setAllFrequencies(true);
          if (frequency !== 'otra') update({ frequency });
        }}
      />
      {form.frequency === 'mensual' ? (
        <MonthDayPicker
          label={isIncome ? '¿Qué días llega?' : '¿Qué día se paga?'}
          value={form.monthDays}
          onChange={(monthDays) => update({ monthDays })}
        />
      ) : (
        <DatePickerField
          label="Próxima fecha"
          value={form.nextDate}
          minDate={todayIso()}
          onChange={(nextDate) => update({ nextDate })}
        />
      )}
      <CategoryPicker
        categories={categories}
        limit={5}
        value={form.categoryId}
        onChange={(categoryId) => update({ categoryId })}
      />

      <Collapsible title="Más opciones" summary={describeOptions(form, accountName)}>
        <OptionSelector
          label="¿El monto cambia cada vez?"
          options={[...YES_NO]}
          value={toOption(form.variable)}
          onChange={(value) => update({ variable: value === 'si' })}
        />
        {isIncome ? null : (
          <OptionSelector
            label="¿Cómo se paga?"
            options={[
              { value: 'no', label: 'Lo pago yo' },
              { value: 'si', label: 'Se cobra solo' },
            ]}
            value={toOption(form.automatic)}
            onChange={(value) => update({ automatic: value === 'si' })}
          />
        )}
        {accounts.length > 1 ? (
          <OptionSelector
            label={isIncome ? '¿A qué cuenta llega?' : '¿De qué cuenta sale?'}
            options={accounts.map((account) => ({ value: account.id, label: account.nombre }))}
            value={form.accountId}
            onChange={(accountId) => update({ accountId })}
          />
        ) : null}
        {isIncome ? (
          <OptionSelector
            label="Si llega a pocos días de otro ingreso"
            options={[
              { value: 'si', label: 'Repartirlos juntos' },
              { value: 'no', label: 'Por separado' },
            ]}
            value={toOption(form.group)}
            onChange={(value) => update({ group: value === 'si' })}
          />
        ) : (
          <>
            <OptionSelector
              label="¿Es una deuda que se termina?"
              options={[...YES_NO]}
              value={toOption(form.isDebt)}
              onChange={(value) => update({ isDebt: value === 'si' })}
            />
            {form.isDebt ? (
              <MoneyInput
                label="¿Cuánto falta por pagar en total?"
                value={form.debtLeft}
                onChange={(debtLeft) => update({ debtLeft })}
              />
            ) : null}
            {canSplitByHand(form.frequency) ? (
              <OptionSelector
                label="¿De qué ingreso se aparta?"
                options={[
                  { value: 'no', label: 'Automático' },
                  { value: 'si', label: 'Lo decido yo' },
                ]}
                value={toOption(form.splitByHand)}
                onChange={(value) => update({ splitByHand: value === 'si' })}
              />
            ) : null}
            {form.splitByHand && canSplitByHand(form.frequency) ? (
              <>
                <MoneyInput
                  label="Apartar un ingreso antes"
                  value={form.setAsideBefore}
                  onChange={(setAsideBefore) => update({ setAsideBefore })}
                />
                <ThemedText type="small" themeColor="textSecondary">
                  El resto sale del último ingreso antes de la fecha. Vacío = todo sale de ese ingreso.
                </ThemedText>
              </>
            ) : null}
          </>
        )}
      </Collapsible>
      <ThemedText type="small" themeColor="textSecondary">
        {`En cada fecha la app te preguntará si ${isIncome ? 'lo recibiste' : form.automatic ? 'se cobró' : 'lo pagaste'}. Nada se registra sin que lo confirmes.`}
      </ThemedText>

      {error ? <ErrorState message={error} /> : null}
      <Button label="Guardar" loading={saving} onPress={() => void run(() => save(form))} />
      {schedule ? (
        <>
          <Button
            label={schedule.activo ? 'Pausar' : 'Reanudar'}
            variant="secondary"
            disabled={saving}
            onPress={() => void run(() => setScheduleActive(schedule.id, !schedule.activo))}
          />
          <Button label="Eliminar" variant="danger" disabled={saving} onPress={() => setConfirmDelete(true)} />
        </>
      ) : null}

      <ConfirmModal
        visible={confirmDelete}
        title={isIncome ? '¿Eliminar este ingreso fijo?' : '¿Eliminar este pago?'}
        message="Lo que ya se registró se conserva."
        confirmLabel="Eliminar"
        destructive
        loading={saving}
        onConfirm={() => {
          if (schedule) void run(() => deleteSchedule(schedule.id));
        }}
        onCancel={() => setConfirmDelete(false)}
      />
    </ScreenContainer>
  );
}
