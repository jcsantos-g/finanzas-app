export const NETWORK_ERROR_MESSAGE = 'No hay conexión. Revisa tu internet e inténtalo de nuevo.';
/** Textos con los que React Native y los navegadores avisan que no hubo red. */
const NETWORK_ERROR = /network request failed|failed to fetch/i;

/** Los errores de Supabase son objetos con `message`; no siempre son instancias de `Error`. */
export function getErrorMessage(error: unknown, fallback = 'Ocurrió un error inesperado.'): string {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const { message } = error;
    if (typeof message === 'string' && message.trim() !== '') {
      return NETWORK_ERROR.test(message) ? NETWORK_ERROR_MESSAGE : message;
    }
  }
  return fallback;
}
