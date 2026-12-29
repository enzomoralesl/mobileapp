import { useInfiniteQuery, useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';

import type { Page } from '@/api/types';
import { useOverlay } from '@/components/overlay';

/** Lista paginada da API (`PageResponse`), sem itens repetidos quando algo novo empurra a página seguinte. */
export function usePages<T extends { id: string | number } | { party: { id: string } }>(
  queryKey: QueryKey, fetchPage: (paging: { page: number }) => Promise<Page<T>>, enabled = true,
) {
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchPage({ page: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.last ? undefined : last.page + 1),
    enabled,
  });
  const items = query.data ? uniqueById(query.data.pages.flatMap((p) => p.content)) : undefined;
  return { ...query, items, total: query.data?.pages[0]?.totalElements };
}

export const itemKey = (item: { id: string | number } | { party: { id: string } }) =>
  String('id' in item ? item.id : item.party.id);

export function uniqueById<T extends { id: string | number } | { party: { id: string } }>(items: T[]): T[] {
  return [...new Map(items.map((item) => [itemKey(item), item])).values()];
}

/** Ação que grava no servidor: atualiza as listas afetadas e mostra o erro da API quando falha. */
export function useAction<V = void, R = unknown>(
  run: (variables: V) => Promise<R>,
  options: { invalidate?: QueryKey[]; done?: string; onDone?: (result: R, variables: V) => void } = {},
) {
  const queryClient = useQueryClient();
  const overlay = useOverlay();
  return useMutation({
    mutationFn: run,
    onSuccess: (result, variables) => {
      for (const queryKey of options.invalidate ?? []) void queryClient.invalidateQueries({ queryKey });
      if (options.done) overlay.toast(options.done);
      options.onDone?.(result, variables);
    },
    onError: overlay.fail,
  });
}
