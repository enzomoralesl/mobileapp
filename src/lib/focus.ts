import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';

/** As abas ficam montadas: sem isto, voltar para uma delas mostraria a lista antiga para sempre. */
export function useRefreshOnFocus(key: QueryKey[0]) {
  const queryClient = useQueryClient();
  const first = useRef(true);
  useFocusEffect(useCallback(() => {
    if (first.current) {
      first.current = false; // a própria consulta acabou de buscar
      return;
    }
    void queryClient.invalidateQueries({ queryKey: [key] });
  }, [queryClient, key]));
}
