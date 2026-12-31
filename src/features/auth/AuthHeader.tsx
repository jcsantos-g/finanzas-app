import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';

/** Ícono de la app y título de las pantallas de acceso. */
export function AuthHeader({ title }: { title: string }) {
  return (
    <View style={styles.header}>
      <Image source={require('@/assets/images/icon.png')} style={styles.icon} accessibilityLabel="Finanzas Personales" />
      <ThemedText type="title">{title}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: 20, marginTop: 32, marginBottom: 8 },
  icon: { width: 64, height: 64, borderRadius: 18 },
});
