import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';

import { api } from '@/api';
import { CommentComposer } from '@/components/composer';
import { CommentItem } from '@/components/content';
import { Button, ErrorView, Loading, Screen, Txt } from '@/components/ui';
import { usePages } from '@/lib/queries';

/**
 * Conversa inteira de um comentário de topo. A API lista respostas por comentário, mas não devolve um comentário
 * pelo id nem diz se ele é da festa ou de um post; o de topo é procurado entre os mais recentes do alvo conhecido.
 */
export default function ThreadScreen() {
  const { id, party, post } = useLocalSearchParams<{ id: string; party?: string; post?: string }>();
  const root = useQuery({
    queryKey: ['comments', 'root', id],
    queryFn: async () => {
      const page = { size: 100 };
      const { content } = post ? await api.posts.comments(post, page) : await api.parties.comments(party!, page);
      return content.find((c) => c.id === id) ?? null;
    },
  });
  const replies = usePages(['comments', 'replies', id], (p) => api.comments.replies(id, p));
  const partyQuery = useQuery({ queryKey: ['party', party], queryFn: () => api.parties.get(party!), enabled: !!party });
  const canModerate = partyQuery.data?.viewer?.canEdit ?? false;

  return (
    <Screen
      onRefresh={() => { void root.refetch(); void replies.refetch(); }} refreshing={replies.isRefetching}
      footer={root.data && !root.data.deleted ? (
        <CommentComposer replyTo={root.data} send={(text) => (post ? api.posts.comment(post, text, id) : api.parties.comment(party!, text, id))} />
      ) : undefined}>
      {partyQuery.data && <Button small kind="secondary" icon="ticket-outline" title={partyQuery.data.title} onPress={() => router.push(`/party/${party}`)} />}
      {root.data && <CommentItem comment={{ ...root.data, replies: [], replyCount: 0 }} canModerate={canModerate} />}
      {replies.isError ? <ErrorView error={replies.error} onRetry={replies.refetch} /> : replies.isLoading ? <Loading /> : null}
      {replies.items?.map((c) => <CommentItem key={c.id} comment={c} canModerate={canModerate} />)}
      {replies.items?.length === 0 && <Txt color="muted">Ainda não há respostas.</Txt>}
      {replies.hasNextPage && <Button kind="secondary" title="Ver mais" loading={replies.isFetchingNextPage} onPress={() => void replies.fetchNextPage()} />}
    </Screen>
  );
}
