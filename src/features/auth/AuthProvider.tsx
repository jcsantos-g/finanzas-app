import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { getCurrentSession, subscribeToSession } from './service';

type AuthState = { session: Session | null; loading: boolean };

const AuthContext = createContext<AuthState>({ session: null, loading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ session: null, loading: true });

  useEffect(() => {
    getCurrentSession()
      .then((session) => setState({ session, loading: false }))
      // Si no se puede recuperar la sesión, se pide iniciar sesión en vez de quedarse cargando.
      .catch(() => setState({ session: null, loading: false }));
    return subscribeToSession((session) => setState({ session, loading: false }));
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
