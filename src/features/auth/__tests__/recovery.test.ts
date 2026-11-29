import {
  EXPIRED_LINK_MESSAGE,
  INVALID_LINK_MESSAGE,
  parseRecoveryUrl,
  passwordErrorMessage,
} from '../recovery';

describe('parseRecoveryUrl', () => {
  it('lee los tokens del fragmento en un enlace de la app', () => {
    expect(parseRecoveryUrl('finanzasapp://reset-password#access_token=aaa&refresh_token=bbb&type=recovery')).toEqual({
      kind: 'tokens',
      accessToken: 'aaa',
      refreshToken: 'bbb',
    });
  });

  it('lee un enlace de Expo Go', () => {
    expect(
      parseRecoveryUrl('exp://192.168.0.10:8081/--/reset-password#access_token=aaa&refresh_token=bbb&type=recovery'),
    ).toMatchObject({ kind: 'tokens' });
  });

  it('informa cuando el enlace venció', () => {
    expect(
      parseRecoveryUrl(
        'finanzasapp://reset-password#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid',
      ),
    ).toEqual({ kind: 'error', message: EXPIRED_LINK_MESSAGE });
  });

  it('trata otros errores como enlace no válido, también en la consulta', () => {
    expect(parseRecoveryUrl('finanzasapp://reset-password?error=server_error')).toEqual({
      kind: 'error',
      message: INVALID_LINK_MESSAGE,
    });
  });

  it('rechaza tokens que no son de recuperación o están incompletos', () => {
    const invalid = { kind: 'error', message: INVALID_LINK_MESSAGE };

    expect(parseRecoveryUrl('finanzasapp://reset-password#access_token=a&refresh_token=b&type=magiclink')).toEqual(invalid);
    expect(parseRecoveryUrl('finanzasapp://reset-password#access_token=a&refresh_token=b')).toEqual(invalid);
    expect(parseRecoveryUrl('finanzasapp://reset-password#access_token=a&type=recovery')).toEqual(invalid);
  });

  it('no encuentra enlace si no hay datos', () => {
    expect(parseRecoveryUrl(null)).toEqual({ kind: 'none' });
    expect(parseRecoveryUrl('finanzasapp://reset-password')).toEqual({ kind: 'none' });
    expect(parseRecoveryUrl('http://localhost:8081/reset-password')).toEqual({ kind: 'none' });
  });
});

describe('passwordErrorMessage', () => {
  it('traduce los errores conocidos y usa un texto general para los demás', () => {
    expect(passwordErrorMessage({ code: 'same_password' })).toMatch(/distinta/);
    expect(passwordErrorMessage({ code: 'weak_password' })).toMatch(/débil/);
    expect(passwordErrorMessage(new Error('Network request failed'))).toMatch(/No se pudo guardar/);
  });
});
