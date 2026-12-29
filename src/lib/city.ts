import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/auth/session';

import { readPreference, writePreference } from './preferences';

const KEY = ['preference', 'city'];
const DEFAULT_CITY = 'São Paulo';

/** Cidade que a pessoa está explorando: a última escolhida, senão a do perfil, senão São Paulo. */
export function useCity() {
  const { me } = useSession();
  const queryClient = useQueryClient();
  const saved = useQuery({ queryKey: KEY, queryFn: () => readPreference('city'), staleTime: Infinity });
  return {
    city: saved.data || me?.city || DEFAULT_CITY,
    ready: !saved.isLoading,
    setCity: (city: string) => {
      queryClient.setQueryData(KEY, city);
      void writePreference('city', city);
    },
  };
}
