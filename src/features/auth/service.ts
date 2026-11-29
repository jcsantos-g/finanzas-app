import type { Session } from '@supabase/supabase-js';
import { createURL } from 'expo-linking';

import { supabase } from '@/lib/supabase';

export async function getCurrentSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

/** Avisa cada vez que se inicia, renueva o cierra la sesión. Devuelve cómo dejar de escuchar. */
export function subscribeToSession(listener: (session: Session | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => listener(session));
  return () => data.subscription.unsubscribe();
}

export async function signUp(email: string, password: string) {
  const { error } = await supabase.auth.signUp({ email: email.trim(), password });
  if (error) throw error;
}

export async function signIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

/**
 * Envía el correo de recuperación con un enlace que abre la pantalla "reset-password" de la app.
 * La dirección debe estar permitida en Supabase (ver docs/database.md).
 */
export async function requestPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: createURL('reset-password'),
  });
  if (error) throw error;
}

/** Abre la sesión temporal del enlace de recuperación y devuelve el correo de la cuenta. */
export async function startRecoverySession(accessToken: string, refreshToken: string): Promise<string> {
  const { data, error } = await supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  if (error) throw error;
  if (!data.user?.email) throw new Error('El enlace no es válido.');
  return data.user.email;
}

export async function updatePassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}
