import { getErrorMessage, NETWORK_ERROR_MESSAGE } from '@/lib/errors';

const GENERIC_MESSAGE = 'No se pudo completar la operación. Inténtalo de nuevo.';

/** Códigos de error de Supabase Auth que puede provocar el usuario. */
const MESSAGES: Record<string, string> = {
  invalid_credentials: 'El correo o la contraseña no son correctos.',
  email_not_confirmed: 'Confirma tu correo antes de iniciar sesión.',
  user_already_exists: 'Ya existe una cuenta con ese correo.',
  email_exists: 'Ya existe una cuenta con ese correo.',
  email_address_invalid: 'El correo no es válido.',
  weak_password: 'La contraseña es demasiado débil. Usa una más larga o variada.',
  signup_disabled: 'El registro de cuentas está desactivado.',
  over_email_send_rate_limit: 'Se enviaron demasiados correos. Espera unos minutos e inténtalo de nuevo.',
  over_request_rate_limit: 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.',
};

/** Mensaje en español para acceso, registro, recuperación y cierre de sesión. */
export function authErrorMessage(error: unknown): string {
  if (getErrorMessage(error, '') === NETWORK_ERROR_MESSAGE) return NETWORK_ERROR_MESSAGE;
  const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;
  return (typeof code === 'string' ? MESSAGES[code] : undefined) ?? GENERIC_MESSAGE;
}
