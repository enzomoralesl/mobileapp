import { useQuery } from '@tanstack/react-query';
import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { api } from '@/api';
import type { Comment } from '@/api/types';
import { CommentComposer } from '@/components/composer';
import { CommentItem } from '@/components/content';
import { Button, ErrorView, Loading, Screen, styles, Txt } from '@/components/ui';
import { usePages } from '@/lib/queries';

/** Conversa inteira de um comentário de topo. Um link para uma resposta abre a conversa a que ela pertence. */
export default function ThreadScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const root = useQuery({ queryKey: ['comments', 'root', id], queryFn: () => api.comments.get(id) });
  if (root.isLoading) return <Loading />;
  if (!root.data) return <Screen><ErrorView error={root.error} onRetry={root.refetch} /></Screen>;
  if (root.data.parentId) return <Redirect href={`/comment/${root.data.parentId}`} />;
  return <Thread root={root.data} refresh={root.refetch} />;
}

function Thread({ root, refresh }: { root: Comment; refresh: () => unknown }) {
  const { id, partyId, postId } = root;
  const replies = usePages(['comments', 'replies', id], (p) => api.comments.replies(id, p));
  // Quem gere a festa também modera os comentários dos posts dela.
  const party = useQuery({ queryKey: ['party', partyId], queryFn: () => api.parties.get(partyId) });
  const canModerate = party.data?.viewer?.canEdit ?? false;

  return (
    <Screen
      onRefresh={() => { void refresh(); void replies.refetch(); }} refreshing={replies.isRefetching}
      footer={!root.deleted ? (
        <CommentComposer replyTo={root} send={(text) => (postId ? api.posts.comment(postId, text, id) : api.parties.comment(partyId, text, id))} />
      ) : undefined}>
      {party.data && <Button small kind="secondary" icon="ticket-outline" title={party.data.title} style={styles.start} onPress={() => router.push(`/party/${partyId}`)} />}
      {postId && <Button small kind="secondary" icon="image-outline" title="Ver o post" style={styles.start} onPress={() => router.push(`/post/${postId}`)} />}
      <CommentItem comment={{ ...root, replies: [], replyCount: 0 }} canModerate={canModerate} />
      {replies.isError ? <ErrorView error={replies.error} onRetry={replies.refetch} /> : replies.isLoading ? <Loading /> : null}
      {replies.items?.map((c) => <CommentItem key={c.id} comment={c} canModerate={canModerate} />)}
      {replies.items?.length === 0 && <Txt color="muted">Ainda não há respostas.</Txt>}
      {replies.hasNextPage && <Button kind="secondary" title="Ver mais" loading={replies.isFetchingNextPage} onPress={() => void replies.fetchNextPage()} />}
    </Screen>
  );
}
