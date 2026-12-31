import { Tabs, useRouter } from 'expo-router';
import { StyleSheet, View, type ColorValue } from 'react-native';

import { Icon, IconButton, type IconName } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';

const icon = (name: IconName) =>
  function TabIcon({ color, size }: { color: ColorValue | null | undefined; size: number }) {
    return <Icon name={name} color={typeof color === 'string' ? color : undefined} size={size} />;
  };

function AddIcon() {
  const theme = useTheme();
  return (
    <View style={[styles.add, { backgroundColor: theme.primary }]}>
      <Icon name="plus" size={28} color={theme.onAccent} />
    </View>
  );
}

function HeaderLinks() {
  const router = useRouter();
  return (
    <View style={styles.links}>
      <IconButton icon="chart-bar" label="Reportes" onPress={() => router.push('/reports')} />
      <IconButton icon="account-circle-outline" label="Perfil" onPress={() => router.push('/profile')} />
    </View>
  );
}

export default function TabsLayout() {
  const router = useRouter();
  return (
    <Tabs screenOptions={{ headerShadowVisible: false, tabBarHideOnKeyboard: true }}>
      <Tabs.Screen
        name="index"
        options={{ title: 'Inicio', tabBarIcon: icon('home'), headerRight: () => <HeaderLinks /> }}
      />
      <Tabs.Screen name="plan" options={{ title: 'Mi plan', tabBarIcon: icon('target') }} />
      <Tabs.Screen
        name="add"
        options={{ title: 'Registrar', tabBarLabel: () => null, tabBarAccessibilityLabel: 'Registrar', tabBarIcon: AddIcon }}
        listeners={{
          tabPress: (event) => {
            event.preventDefault();
            router.push({ pathname: '/transaction-form', params: { type: 'gasto' } });
          },
        }}
      />
      <Tabs.Screen
        name="transactions"
        options={{ title: 'Movimientos', tabBarIcon: icon('format-list-bulleted') }}
      />
      <Tabs.Screen name="accounts" options={{ title: 'Cuentas', tabBarIcon: icon('wallet') }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  add: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  links: { flexDirection: 'row', paddingHorizontal: 4 },
});
