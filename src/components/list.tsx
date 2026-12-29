import type { ReactElement } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { usePages } from '@/lib/queries';
import { itemKey } from '@/lib/queries';

import { space, useTheme } from './theme';
import { Empty, ErrorView, Loading, styles, type IconName } from './ui';

type Item = { id: string | number } | { party: { id: string } };

/** Lista com carregamento por rolagem, puxar para atualizar e os estados de vazio, erro e carregando. */
export function PagedList<T extends Item>({ query, render, header, empty, gap = 0, padded = false }: {
  query: ReturnType<typeof usePages<T>>;
  render: (item: T) => ReactElement;
  header?: ReactElement;
  empty: { title: string; text?: string; icon?: IconName; action?: { title: string; onPress: () => void } };
  gap?: number;
  padded?: boolean;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <FlatList
      style={{ flex: 1, backgroundColor: t.bg }}
      contentContainerStyle={[styles.column, { gap, padding: padded ? space.lg : 0, paddingBottom: insets.bottom + space.xxl }]}
      keyboardShouldPersistTaps="handled"
      data={query.items ?? []}
      keyExtractor={itemKey}
      renderItem={({ item }) => render(item)}
      ListHeaderComponent={header}
      ListEmptyComponent={
        query.isError ? <ErrorView error={query.error} onRetry={query.refetch} /> : query.isLoading ? <Loading /> : <Empty {...empty} />
      }
      ListFooterComponent={query.isFetchingNextPage ? <Loading /> : <View />}
      onEndReached={() => {
        if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
      }}
      onEndReachedThreshold={0.6}
      refreshControl={
        <RefreshControl refreshing={query.isRefetching && !query.isFetchingNextPage} onRefresh={() => void query.refetch()} tintColor={t.ink} />
      }
    />
  );
}
