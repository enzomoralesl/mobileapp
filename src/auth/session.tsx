import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';

import { api, client, type Me } from '@/api';

type Session = {
  /** false enquanto a sessão guardada no aparelho ainda está sendo lida. */
  ready: boolean;
  signedIn: boolean;
  me: Me | undefined;
  signIn: (login: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Executa a ação ou leva quem é visitante para a tela de entrar. */
  requireLogin: (action: () => void) => void;
};

const SessionContext = createContext<Session | null>(null);

export function useSession(): Session {
  const value = use(SessionContext);
  if (!value) throw new Error('useSession fora do SessionProvider');
  return value;
}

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

  const me = useQuery({ queryKey: ['me'], queryFn: api.me.get, enabled: state.signedIn });

  const value: Session = {
    ...state,
    me: state.signedIn ? me.data : undefined,
    signIn: async (login, password) => client.signIn(await api.auth.login(login, password)),
    signOut: () => client.signOut(),
    requireLogin: (action) => (state.signedIn ? action() : router.push('/login')),
  };
  return <SessionContext value={value}>{children}</SessionContext>;
}
