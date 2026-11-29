/** Lectura del enlace de recuperación de contraseña que envía Supabase (RF-01). */

export type RecoveryLink =
  | { kind: 'tokens'; accessToken: string; refreshToken: string }
  | { kind: 'error'; message: string }
  | { kind: 'none' };

export const EXPIRED_LINK_MESSAGE = 'El enlace venció o ya se usó. Solicita uno nuevo.';
export const INVALID_LINK_MESSAGE = 'El enlace no es válido. Solicita uno nuevo.';

function decode(value: string): string {
  try {
    return decodeURIComponent(value.replace(/\+/g, ' '));
  } catch {
    return value;
  }
}

/** Junta los parámetros de la consulta (?a=1) y del fragmento (#b=2). */
function readParams(url: string): Map<string, string> {
  const params = new Map<string, string>();
  const start = url.search(/[?#]/);
  if (start === -1) return params;

  for (const pair of url.slice(start + 1).split(/[?#&]/)) {
    const separator = pair.indexOf('=');
    if (separator > 0) params.set(pair.slice(0, separator), decode(pair.slice(separator + 1)));
  }
  return params;
}

export function parseRecoveryUrl(url: string | null): RecoveryLink {
  if (!url) return { kind: 'none' };
  const params = readParams(url);

  if (params.has('error') || params.has('error_code')) {
    const expired = params.get('error_code') === 'otp_expired';
    return { kind: 'error', message: expired ? EXPIRED_LINK_MESSAGE : INVALID_LINK_MESSAGE };
  }

  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  if (!accessToken && !refreshToken) return { kind: 'none' };

  // Solo se aceptan sesiones creadas por un correo de recuperación.
  if (!accessToken || !refreshToken || params.get('type') !== 'recovery') {
    return { kind: 'error', message: INVALID_LINK_MESSAGE };
  }

  return { kind: 'tokens', accessToken, refreshToken };
}

/** Traduce los errores más comunes al guardar la contraseña nueva. */
export function passwordErrorMessage(error: unknown): string {
  const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;
  if (code === 'same_password') return 'La contraseña nueva debe ser distinta de la anterior.';
  if (code === 'weak_password') return 'La contraseña es demasiado débil. Usa una más larga o variada.';
  return 'No se pudo guardar la contraseña. Revisa tu conexión o solicita un enlace nuevo.';
}
