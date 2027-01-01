import { Link, useRouter } from 'expo-router';
import { Alert } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, ListGroup, ListItem, ScreenContainer } from '@/components/ui';

import { AlertsSelector } from '@/features/alerts/AlertsSelector';
import { CurrencySelector } from '@/features/settings/CurrencySelector';
import { CutOrderSelector } from '@/features/settings/CutOrderSelector';
import { describeVersion } from '@/features/updates/service';

import { useAuth } from './AuthProvider';
import { authErrorMessage } from './errors';
import { signOut } from './service';

export function ProfileScreen() {
  const router = useRouter();
  const { session } = useAuth();

  async function onSignOut() {
    try {
      await signOut();
    } catch (e) {
      Alert.alert('No se pudo cerrar la sesión', authErrorMessage(e));
    }
  }

  return (
    <ScreenContainer scroll>
      <ListGroup>
        <ListItem icon="account" title="Tu cuenta" subtitle={session?.user.email} />
        <ListItem icon="tag" title="Mis categorías" onPress={() => router.push('/categories')} />
      </ListGroup>
      <CurrencySelector />
      <CutOrderSelector />
      <AlertsSelector />
      <Button label="Cerrar sesión" variant="danger" onPress={() => void onSignOut()} />
      <ThemedText type="small" themeColor="textSecondary">
        {describeVersion()}
      </ThemedText>
      {__DEV__ ? (
        <Link href="/dev-components">
          <ThemedText type="link">Ver catálogo de componentes (solo desarrollo)</ThemedText>
        </Link>
      ) : null}
    </ScreenContainer>
  );
}
