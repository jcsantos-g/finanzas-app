import { Stack } from 'expo-router';

import { AlertsListener } from '@/features/alerts/AlertsListener';
import { AppDataProvider } from '@/features/settings/AppDataProvider';

export default function AppLayout() {
  return (
    <AppDataProvider>
      <AlertsListener />
      <Stack screenOptions={{ headerShadowVisible: false }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="account" options={{ title: 'Cuenta' }} />
        <Stack.Screen name="account-form" options={{ title: 'Datos de la cuenta', presentation: 'modal' }} />
        <Stack.Screen name="transfer-form" options={{ title: 'Pasar dinero', presentation: 'modal' }} />
        <Stack.Screen name="fixed-incomes" options={{ title: 'Ingresos fijos' }} />
        <Stack.Screen name="payments" options={{ title: 'Pagos' }} />
        <Stack.Screen name="living" options={{ title: 'Dinero para vivir' }} />
        <Stack.Screen name="savings" options={{ title: 'Ahorro' }} />
        <Stack.Screen name="schedule-form" options={{ title: 'Programar', presentation: 'modal' }} />
        <Stack.Screen name="transaction-form" options={{ title: 'Registrar', presentation: 'modal' }} />
        <Stack.Screen name="extra-money" options={{ title: 'Dinero extra', presentation: 'modal' }} />
        <Stack.Screen name="living-form" options={{ title: 'Dinero para vivir', presentation: 'modal' }} />
        <Stack.Screen name="saving-form" options={{ title: 'Ahorro', presentation: 'modal' }} />
        <Stack.Screen name="reports" options={{ title: 'Reportes' }} />
        <Stack.Screen name="profile" options={{ title: 'Perfil y configuración' }} />
        <Stack.Screen name="categories" options={{ title: 'Mis categorías' }} />
        <Stack.Screen name="category-form" options={{ title: 'Categoría', presentation: 'modal' }} />
        <Stack.Screen name="dev-components" options={{ title: 'Catálogo de componentes' }} />
      </Stack>
    </AppDataProvider>
  );
}
