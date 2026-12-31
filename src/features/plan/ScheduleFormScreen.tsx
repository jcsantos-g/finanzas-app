import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import {
  Button,
  CategoryPicker,
  ConfirmModal,
  ErrorState,
  LoadingState,
  MoneyInput,
  OptionSelector,
  ScreenContainer,
  TextField,
} from '@/components/ui';
import { isUsable, listAccounts, type Account } from '@/features/accounts/service';
import { listCategories } from '@/features/categories/service';
import { todayIso } from '@/lib/dates';
import { getErrorMessage } from '@/lib/errors';
import type { Categoria } from '@/types/database';

import {
  buildScheduleInput,
  canSplitByHand,
  emptyForm,
  formFromSchedule,
  FREQUENCY_OPTIONS,
  type Schedule,
  type ScheduleForm,
} from './schedule';
import { createSchedule, deleteSchedule, listSchedules, registerAutomatic, setScheduleActive, updateSchedule } from './service';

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
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([listAccounts(), listCategories(tipo), id ? listSchedules(tipo) : []])
      .then(([accounts, categories, schedules]) => {
        if (!active) return;
        const schedule = schedules.find((item) => item.id === id) ?? null;
        if (id && !schedule) throw new Error('No se encontró. Es posible que se haya eliminado.');
        const available = accounts.filter(
          (account) =>
            account.id === schedule?.cuenta_id || (isUsable(account) && !(isIncome && account.tipo === 'tarjeta')),
        );
        if (available.length === 0) throw new Error('Crea una cuenta primero.');
        setLoaded({ schedule, categories, accounts: available });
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
  const update = (changes: Partial<ScheduleForm>) => setForm({ ...form, ...changes });

  async function save(current: ScheduleForm) {
    const input = buildScheduleInput(current, schedule, todayIso());
    if (schedule) await updateSchedule(schedule.id, input);
    else await createSchedule(input);
    // Si la fecha es hoy, se registra de una vez. Si falla, se reintenta al volver a abrir la app.
    if (input.cobro_automatico) await registerAutomatic().catch(() => 0);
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
        label="¿El monto cambia cada vez?"
        options={[...YES_NO]}
        value={toOption(form.variable)}
        onChange={(value) => update({ variable: value === 'si' })}
      />
      <OptionSelector
        label="¿Cada cuánto?"
        options={FREQUENCY_OPTIONS}
        value={form.frequency}
        onChange={(frequency) => update({ frequency })}
      />
      {form.frequency === 'mensual' ? (
        <TextField
          label="Días del mes, separados por comas"
          value={form.monthDays}
          onChangeText={(monthDays) => update({ monthDays })}
          placeholder={isIncome ? 'Ej. 15, 30' : 'Ej. 5'}
        />
      ) : (
        <TextField
          label="Próxima fecha (DD/MM/AAAA)"
          value={form.nextDate}
          onChangeText={(nextDate) => update({ nextDate })}
          placeholder="DD/MM/AAAA"
        />
      )}
      {isIncome ? (
        <ThemedText type="small" themeColor="textSecondary">
          Se registrará solo en cada fecha. Podrás corregirlo si cambia.
        </ThemedText>
      ) : (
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
      <CategoryPicker
        categories={categories}
        value={form.categoryId}
        onChange={(categoryId) => update({ categoryId })}
      />
      {!isIncome ? (
        <OptionSelector
          label="¿Es una deuda que se termina?"
          options={[...YES_NO]}
          value={toOption(form.isDebt)}
          onChange={(value) => update({ isDebt: value === 'si' })}
        />
      ) : null}
      {form.isDebt ? (
        <MoneyInput
          label="¿Cuánto falta por pagar en total?"
          value={form.debtLeft}
          onChange={(debtLeft) => update({ debtLeft })}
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
      ) : canSplitByHand(form.frequency) ? (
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
      {!isIncome && form.splitByHand && canSplitByHand(form.frequency) ? (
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
