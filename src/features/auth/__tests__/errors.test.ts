import { NETWORK_ERROR_MESSAGE } from '@/lib/errors';

import { authErrorMessage } from '../errors';

describe('authErrorMessage', () => {
  it('traduce los códigos conocidos de Supabase', () => {
    expect(authErrorMessage({ message: 'Invalid login credentials', code: 'invalid_credentials' })).toBe(
      'El correo o la contraseña no son correctos.',
    );
  });

  it('avisa cuando no hay conexión', () => {
    expect(authErrorMessage(new TypeError('Network request failed'))).toBe(NETWORK_ERROR_MESSAGE);
  });

  it('no muestra mensajes en inglés cuando el error es desconocido', () => {
    expect(authErrorMessage({ message: 'Something odd', code: 'unexpected' })).toBe(
      'No se pudo completar la operación. Inténtalo de nuevo.',
    );
  });
});
