import { Link } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, ScreenContainer, TextField } from '@/components/ui';
import { isValidEmail } from '@/lib/validators';

import { AuthHeader } from './AuthHeader';
import { authErrorMessage } from './errors';
import { requestPasswordReset } from './service';

export function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    setLoading(true);
    try {
      await requestPasswordReset(email);
      Alert.alert(
        'Revisa tu correo',
        'Te enviamos las instrucciones para restablecer tu contraseña. Abre el enlace en el teléfono donde tienes la app.',
      );
    } catch (e) {
      Alert.alert('No se pudo enviar', authErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScreenContainer scroll>
      <AuthHeader title="Recuperar contraseña" />
      <TextField label="Correo" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" />
      <Button label="Enviar instrucciones" onPress={onSubmit} loading={loading} disabled={!isValidEmail(email)} />
      <Link href="/login"><ThemedText type="link">Volver</ThemedText></Link>
    </ScreenContainer>
  );
}
