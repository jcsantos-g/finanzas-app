import { Link } from 'expo-router';
import { Alert } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, ScreenContainer } from '@/components/ui';

import { useAuth } from './AuthProvider';
import { authErrorMessage } from './errors';
import { signOut } from './service';

export function ProfileScreen() {
  const { session } = useAuth();

  async function onSignOut() {
    try {
      await signOut();
    } catch (e) {
      Alert.alert('No se pudo cerrar la sesión', authErrorMessage(e));
    }
  }

  return (
    <ScreenContainer>
      <ThemedText type="subtitle">Cuenta</ThemedText>
      <ThemedText themeColor="textSecondary">{session?.user.email}</ThemedText>
      <Button label="Cerrar sesión" variant="danger" onPress={() => void onSignOut()} />
      {__DEV__ ? (
        <Link href="/dev-components">
          <ThemedText type="link">Ver catálogo de componentes (solo desarrollo)</ThemedText>
        </Link>
      ) : null}
    </ScreenContainer>
  );
}
