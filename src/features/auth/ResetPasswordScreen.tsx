import { useLinkingURL } from 'expo-linking';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Button, ErrorState, LoadingState, ScreenContainer, TextField } from '@/components/ui';

import { useAuth } from './AuthProvider';
import { EXPIRED_LINK_MESSAGE, parseRecoveryUrl, passwordErrorMessage } from './recovery';
import { signOut, startRecoverySession, updatePassword } from './service';

const MIN_LENGTH = 6;
const NO_LINK_MESSAGE = 'Abre esta pantalla desde el enlace del correo de recuperación.';

/** Resultado de abrir la sesión del enlace. */
type Verification = { email: string } | { error: string } | null;

export function ResetPasswordScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const url = useLinkingURL();
  const link = parseRecoveryUrl(url);
  const accessToken = link.kind === 'tokens' ? link.accessToken : null;
  const refreshToken = link.kind === 'tokens' ? link.refreshToken : null;

  const [verification, setVerification] = useState<Verification>(null);
  const [password, setPassword] = useState('');
  const [repeated, setRepeated] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const startedToken = useRef<string | null>(null);

  useEffect(() => {
    // Cada enlace se usa una sola vez, aunque el efecto se repita.
    if (!accessToken || !refreshToken || startedToken.current === accessToken) return;
    startedToken.current = accessToken;

    startRecoverySession(accessToken, refreshToken)
      .then((email) => setVerification({ email }))
      .catch(() => setVerification({ error: EXPIRED_LINK_MESSAGE }));
  }, [accessToken, refreshToken]);

  const email = verification && 'email' in verification ? verification.email : null;
  let linkError: string | null = null;
  if (link.kind === 'error') linkError = link.message;
  else if (verification && 'error' in verification) linkError = verification.error;
  else if (link.kind === 'none' && !email) linkError = NO_LINK_MESSAGE;

  const tooShort = password.length > 0 && password.length < MIN_LENGTH;
  const mismatch = repeated.length > 0 && repeated !== password;
  const canSave = password.length >= MIN_LENGTH && repeated === password;

  async function save() {
    if (!canSave) return;
    setSaving(true);
    setSaveError(null);
    try {
      await updatePassword(password);
      setDone(true);
      // Si cerrar la sesión falla, la contraseña ya quedó cambiada.
      await signOut().catch(() => undefined);
    } catch (error) {
      setSaveError(passwordErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function cancel() {
    setSaving(true);
    await signOut().catch(() => undefined);
    router.replace('/login');
  }

  if (done) {
    return (
      <ScreenContainer scroll>
        <ThemedText type="title">Contraseña actualizada</ThemedText>
        <ThemedText>Inicia sesión con tu contraseña nueva.</ThemedText>
        <Button label="Iniciar sesión" onPress={() => router.replace(session ? '/' : '/login')} />
      </ScreenContainer>
    );
  }

  if (linkError) {
    return (
      <ScreenContainer scroll>
        <ThemedText type="title">Nueva contraseña</ThemedText>
        <ErrorState message={linkError} />
        <Button
          label={session ? 'Volver al inicio' : 'Solicitar otro enlace'}
          onPress={() => router.replace(session ? '/' : '/forgot-password')}
        />
      </ScreenContainer>
    );
  }

  if (!email) {
    return (
      <ScreenContainer>
        <LoadingState message="Verificando el enlace..." />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer scroll>
      <ThemedText type="title">Nueva contraseña</ThemedText>
      <ThemedText themeColor="textSecondary">Cuenta: {email}</ThemedText>
      <TextField
        label="Contraseña nueva"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        error={tooShort ? `Mínimo ${MIN_LENGTH} caracteres` : undefined}
      />
      <TextField
        label="Repite la contraseña"
        value={repeated}
        onChangeText={setRepeated}
        secureTextEntry
        autoComplete="new-password"
        error={mismatch ? 'Las contraseñas no coinciden' : undefined}
      />
      {saveError ? <ErrorState message={saveError} /> : null}
      <Button label="Guardar contraseña" onPress={() => void save()} loading={saving} disabled={!canSave} />
      <Button label="Cancelar" variant="secondary" onPress={() => void cancel()} disabled={saving} />
    </ScreenContainer>
  );
}
