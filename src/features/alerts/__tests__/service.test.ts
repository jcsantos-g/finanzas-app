import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

import type { Plan } from '@/features/plan/service';
import { addDays, todayIso } from '@/lib/dates';

import { cancelAlerts, getAlertsState, refreshAlerts, setAlertsEnabled } from '../service';

const mockStore = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (key: string) => mockStore.get(key) ?? null),
  setItem: jest.fn(async (key: string, value: string) => void mockStore.set(key, value)),
}));
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(async () => ({ granted: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => {}),
  scheduleNotificationAsync: jest.fn(async () => 'id'),
  SchedulableTriggerInputTypes: { DATE: 'date' },
  AndroidImportance: { DEFAULT: 5 },
}));
jest.mock('@/features/plan/service', () => ({ loadPlan: jest.fn(async () => mockPlan) }));

const due = addDays(todayIso(), 10);
const mockPlan = {
  periods: [], schedules: [], dates: [], debts: [], transfers: [],
  cards: [{ name: 'Visa', dues: [{ due, amount: 9000 }] }],
} as unknown as Plan;

const schedule = jest.mocked(Notifications.scheduleNotificationAsync);
const cancel = jest.mocked(Notifications.cancelAllScheduledNotificationsAsync);

beforeEach(() => {
  mockStore.clear();
  jest.clearAllMocks();
});

describe('avisos del teléfono', () => {
  it('no programa nada hasta que el usuario los activa', async () => {
    expect(await getAlertsState()).toBe('new');
    await refreshAlerts(mockPlan);
    expect(schedule).not.toHaveBeenCalled();
  });

  it('al activarlos crea el canal antes de pedir permiso y programa a las 9:00', async () => {
    await setAlertsEnabled(true);
    const channel = jest.mocked(Notifications.setNotificationChannelAsync).mock.invocationCallOrder[0];
    expect(channel).toBeLessThan(jest.mocked(Notifications.requestPermissionsAsync).mock.invocationCallOrder[0]);
    expect(await getAlertsState()).toBe('on');

    const [year, month, day] = addDays(due, -1).split('-').map(Number);
    expect(schedule).toHaveBeenCalledTimes(1);
    expect(schedule.mock.calls[0][0]).toMatchObject({
      content: { title: 'Mañana vence Visa', data: { screen: '/' } },
      trigger: { type: 'date', date: new Date(year, month - 1, day, 9) },
    });
  });

  it('reemplaza los anteriores, aunque se pida varias veces a la vez', async () => {
    await AsyncStorage.setItem('avisos', 'si');
    await Promise.all([refreshAlerts(mockPlan), refreshAlerts(mockPlan)]);
    const order = [...cancel.mock.invocationCallOrder.map((n) => [n, 'c']), ...schedule.mock.invocationCallOrder.map((n) => [n, 's'])]
      .sort(([a], [b]) => Number(a) - Number(b));
    expect(order.map(([, type]) => type).join('')).toBe('cscs');
  });

  it('sin permiso queda bloqueado; al desactivarlos o cerrar sesión se cancelan', async () => {
    await AsyncStorage.setItem('avisos', 'si');
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValueOnce({ granted: false } as Notifications.NotificationPermissionsStatus);
    expect(await getAlertsState()).toBe('blocked');
    await setAlertsEnabled(false);
    expect(await getAlertsState()).toBe('off');
    await cancelAlerts();
    expect(cancel).toHaveBeenCalledTimes(2);
  });
});
