import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { api } from '@/api';
import type { Comment } from '@/api/types';
import { CommentComposer } from '@/components/composer';
import { CommentItem, PostItem } from '@/components/content';
import { Button, ErrorView, Loading, Screen, Txt } from '@/components/ui';
import { usePages } from '@/lib/queries';

export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const post = useQuery({ queryKey: ['post', id], queryFn: () => api.posts.get(id) });
  const comments = usePages(['comments', 'post', id], (p) => api.posts.comments(id, p));
  // Quem gere a festa também modera os posts dela.
  const party = useQuery({ queryKey: ['party', post.data?.partyId], queryFn: () => api.parties.get(post.data!.partyId), enabled: !!post.data });
  const canModerate = party.data?.viewer?.canEdit ?? false;

  if (post.isLoading) return <Loading />;
  if (!post.data) return <Screen><ErrorView error={post.error} onRetry={post.refetch} /></Screen>;
  return (
    <Screen
      onRefresh={() => { void post.refetch(); void comments.refetch(); }} refreshing={post.isRefetching}
      footer={<CommentComposer send={(text, parentId) => api.posts.comment(id, text, parentId)} replyTo={replyTo} onCancelReply={() => setReplyTo(null)} />}>
      <PostItem post={post.data} full showParty canModerate={canModerate} />
      <Txt v="heading">Comentários</Txt>
      {comments.isError ? <ErrorView error={comments.error} onRetry={comments.refetch} /> : comments.isLoading ? <Loading /> : null}
      {comments.items?.map((c) => (
        <CommentItem key={c.id} comment={c} canModerate={canModerate} onReply={setReplyTo} threadHref={() => router.push(`/comment/${c.id}?post=${id}`)} />
      ))}
      {comments.items?.length === 0 && <Txt color="muted">Ninguém comentou ainda.</Txt>}
      {comments.hasNextPage && <Button kind="secondary" title="Ver mais" loading={comments.isFetchingNextPage} onPress={() => void comments.fetchNextPage()} />}
    </Screen>
  );
}
