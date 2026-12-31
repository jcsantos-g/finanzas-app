import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

function Listener() {
  const router = useRouter();
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!response) return;
    const screen = response.notification.request.content.data?.screen;
    // Se olvida para no volver a navegar la próxima vez que se abra la app.
    Notifications.clearLastNotificationResponse();
    router.navigate(screen === '/payments' ? '/payments' : '/');
  }, [response, router]);

  return null;
}

/** Abre la pantalla que corresponde al tocar un aviso. */
export const AlertsListener = Platform.OS === 'web' ? () => null : Listener;
