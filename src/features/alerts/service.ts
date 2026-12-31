import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { loadPlan, type Plan } from '@/features/plan/service';
import { addDays, todayIso } from '@/lib/dates';

import { buildAlerts } from './alerts';

/**
 * Avisos programados en el propio teléfono: no se envía nada a un servidor. Se guarda en el
 * teléfono, y no en la base, porque cada teléfono puede tener una preferencia distinta.
 */
const STORAGE_KEY = 'avisos';
const CHANNEL = 'avisos';
const HOUR = 9;

const supported = Platform.OS !== 'web';

if (supported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** `new`: aún no decide · `blocked`: los quiere, pero el teléfono no da permiso. */
export type AlertsState = 'unsupported' | 'new' | 'on' | 'off' | 'blocked';

export async function getAlertsState(): Promise<AlertsState> {
  if (!supported) return 'unsupported';
  const choice = await AsyncStorage.getItem(STORAGE_KEY);
  if (choice === null) return 'new';
  if (choice === 'no') return 'off';
  return (await Notifications.getPermissionsAsync()).granted ? 'on' : 'blocked';
}

// Una operación a la vez: así una reprogramación no se mezcla con otra ni con una cancelación.
let queue: Promise<unknown> = Promise.resolve();
function enqueue(operation: () => Promise<void>): Promise<void> {
  const result = queue.then(operation);
  queue = result.catch(() => {});
  return result;
}

/** Vuelve a programar todos los avisos con los datos actuales. */
export async function refreshAlerts(plan?: Plan): Promise<void> {
  if ((await getAlertsState()) !== 'on') return;
  const current = plan ?? (await loadPlan());
  const today = todayIso();
  const alerts = buildAlerts(current, new Date().getHours() < HOUR ? today : addDays(today, 1));

  await enqueue(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    for (const { date, title, body, screen } of alerts) {
      const [year, month, day] = date.split('-').map(Number);
      await Notifications.scheduleNotificationAsync({
        content: { title, body, data: { screen } },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(year, month - 1, day, HOUR),
          channelId: CHANNEL,
        },
      });
    }
  });
}

export async function cancelAlerts(): Promise<void> {
  if (!supported) return;
  await enqueue(() => Notifications.cancelAllScheduledNotificationsAsync());
}

/** Activa o desactiva los avisos. Al activarlos, el teléfono pide permiso si hace falta. */
export async function setAlertsEnabled(enabled: boolean): Promise<void> {
  if (!supported) return;
  if (!enabled) {
    await AsyncStorage.setItem(STORAGE_KEY, 'no');
    await cancelAlerts();
    return;
  }
  // Android 13 solo muestra la pregunta de permiso si ya existe un canal.
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Ingresos y pagos',
    // eslint-disable-next-line import/namespace -- sí existe; el linter no reconoce cómo se exporta
    importance: Notifications.AndroidImportance.DEFAULT,
  });
  await Notifications.requestPermissionsAsync();
  await AsyncStorage.setItem(STORAGE_KEY, 'si');
  await refreshAlerts();
}
