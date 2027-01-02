import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, usePathname } from 'expo-router';
import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';

import { api, client, type Me } from '@/api';

type Session = {
  /** false enquanto a sessão guardada no aparelho ainda está sendo lida. */
  ready: boolean;
  signedIn: boolean;
  me: Me | undefined;
  signIn: (login: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Executa a ação; quem é visitante entra primeiro e a ação continua sozinha depois. */
  requireLogin: (action: () => void) => void;
};

const SessionContext = createContext<Session | null>(null);

export function useSession(): Session {
  const value = use(SessionContext);
  if (!value) throw new Error('useSession fora do SessionProvider');
  return value;
}

/** Telas do caminho entre tocar num botão e estar com a sessão aberta. */
const SIGN_IN_PATHS = ['/login', '/register', '/forgot-password', '/reset-password'];

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState({ ready: false, signedIn: false });

  useEffect(() => {
    client.onSessionChange((signedIn) => setState({ ready: true, signedIn }));
    client.onStaleRole(() => void queryClient.invalidateQueries({ queryKey: ['me'] }));
    client.restore().then((signedIn) => setState({ ready: true, signedIn }));
  }, [queryClient]);

  // O cache foi montado para outra pessoa (bloqueios, contas privadas, "curti"). Limpa depois que as consultas
  // privadas já foram desligadas, para não refazê-las sem sessão.
  const previous = useRef(state);
  useEffect(() => {
    if (previous.current.ready && previous.current.signedIn !== state.signedIn) {
      queryClient.removeQueries({ type: 'inactive' });
      void queryClient.resetQueries();
    }
    previous.current = state;
  }, [state, queryClient]);

  // O que o visitante tocou continua depois do login; sair das telas de entrar sem sessão é desistir.
  const pending = useRef<(() => void) | null>(null);
  const leaving = useRef(false);
  const pathname = usePathname();
  useEffect(() => {
    if (!state.signedIn) {
      if (SIGN_IN_PATHS.includes(pathname)) leaving.current = true;
      else if (leaving.current) {
        leaving.current = false;
        pending.current = null;
      }
      return;
    }
    leaving.current = false;
    const action = pending.current;
    pending.current = null;
    // Espera o navegador fechar a tela de entrar e liberar as rotas de quem tem sessão.
    if (action) setTimeout(action, 0);
  }, [state.signedIn, pathname]);

  const me = useQuery({ queryKey: ['me'], queryFn: api.me.get, enabled: state.signedIn });

  const value: Session = {
    ...state,
    me: state.signedIn ? me.data : undefined,
    signIn: async (login, password) => client.signIn(await api.auth.login(login, password)),
    signOut: () => client.signOut(),
    requireLogin: (action) => {
      if (state.signedIn) return action();
      pending.current = action;
      router.push('/login');
    },
  };
  return <SessionContext value={value}>{children}</SessionContext>;
}
