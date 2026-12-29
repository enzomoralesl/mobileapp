import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { api } from '@/api';
import { reachableUrl } from '@/api/config';
import type { Comment, Mention, Post, Rating, ReportTargetType, UserSummary } from '@/api/types';
import { useSession } from '@/auth/session';
import { agoText } from '@/lib/dates';
import { useAction } from '@/lib/queries';
import { plural, splitMentions } from '@/lib/text';
import { goBack } from '@/lib/links';

import { useOverlay } from './overlay';
import { radius, space, useTheme } from './theme';
import { Avatar, Button, Card, Chip, Icon, IconButton, styles, Txt } from './ui';

export function MentionText({ text, mentions }: { text: string; mentions: Mention[] }) {
  return (
    <Txt>
      {splitMentions(text, mentions).map((part, i) =>
        part.username ? (
          <Txt key={i} v="strong" color="link" accessibilityRole="link" onPress={() => router.push(`/user/${part.username}`)}>
            {part.text}
          </Txt>
        ) : (
          part.text
        ),
      )}
    </Txt>
  );
}

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <View accessible accessibilityLabel={`Nota ${value} de 5`} style={{ flexDirection: 'row', gap: 1 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon key={n} name={n <= value ? 'star' : 'star-outline'} size={size} color={n <= value ? 'ink' : 'muted'} />
      ))}
    </View>
  );
}

/** Conteúdo de quem eu bloqueei vem recolhido, nunca omitido (regra do backend). */
function BlockedFold({ hidden, children }: { hidden: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  if (!hidden || open) return children;
  return (
    <Card>
      <Txt v="small" color="muted">Conteúdo de usuário bloqueado</Txt>
      <Button small kind="secondary" title="Mostrar" onPress={() => setOpen(true)} style={styles.start} />
    </Card>
  );
}

function AuthorLine({ author, date, edited, onMenu }: {
  author: UserSummary | null; date: string; edited: boolean; onMenu?: () => void;
}) {
  // Contas excluídas continuam assinando o conteúdo, mas não têm mais perfil.
  const gone = !author || author.username.startsWith('deleted_');
  return (
    <View style={styles.inline}>
      <Pressable
        accessibilityRole="link" accessibilityLabel={gone ? 'Conta excluída' : `Perfil de ${author.name}`} disabled={gone}
        onPress={() => author && router.push(`/user/${author.username}`)} style={[styles.inline, styles.flex]}>
        <Avatar user={gone ? null : author} size={34} />
        <View style={styles.flex}>
          <Txt v="label" numberOfLines={1}>{author?.name ?? 'Conta excluída'}</Txt>
          <Txt v="small" color="muted">{agoText(date)}{edited ? ', editado' : ''}</Txt>
        </View>
      </Pressable>
      {onMenu && <IconButton name="ellipsis-horizontal" label="Mais opções" onPress={onMenu} color="muted" />}
    </View>
  );
}

function useReport() {
  const { requireLogin } = useSession();
  return (type: ReportTargetType, id: string) => ({
    title: 'Denunciar', icon: 'flag-outline' as const,
    onPress: () => requireLogin(() => router.push(`/report?type=${type}&id=${id}`)),
  });
}

/** `canModerate`: quem gere a festa (ou ADMIN) também remove comentários e posts. */
export function CommentItem({ comment, canModerate, onReply, threadHref, nested }: {
  comment: Comment; canModerate: boolean; onReply?: (comment: Comment) => void; threadHref?: () => void; nested?: boolean;
}) {
  const t = useTheme();
  const { me } = useSession();
  const overlay = useOverlay();
  const report = useReport();
  const edit = useAction((text: string) => api.comments.update(comment.id, text), { invalidate: [['comments']] });
  const remove = useAction(() => api.comments.remove(comment.id), { invalidate: [['comments'], ['post']], done: 'Comentário removido' });
  const mine = !!me && comment.author?.username === me.username;

  const menu = () => overlay.menu([
    ...(mine ? [{
      title: 'Editar', icon: 'create-outline' as const,
      onPress: async () => {
        const text = await overlay.confirm({
          title: 'Editar comentário', action: 'Salvar', input: { label: 'Comentário', initial: comment.text, max: 1000, required: true, multiline: true },
        });
        if (text) edit.mutate(text);
      },
    }] : []),
    ...(mine || canModerate ? [{
      title: 'Remover', icon: 'trash-outline' as const, danger: true,
      onPress: async () => {
        const ok = await overlay.confirm({ title: 'Remover este comentário?', action: 'Remover', danger: true });
        if (ok !== null) remove.mutate();
      },
    }] : []),
    ...(!mine ? [report('COMMENT', comment.id)] : []),
  ]);

  const hiddenReplies = comment.replyCount - comment.replies.length;
  return (
    <BlockedFold hidden={comment.hiddenByBlock}>
      <View style={[{ gap: space.sm }, nested ? [local.nested, { borderColor: t.line }] : [local.item, { backgroundColor: t.surface }]]}>
        {comment.deleted ? (
          <Txt color="muted">Comentário removido</Txt>
        ) : (
          <>
            <AuthorLine author={comment.author} date={comment.createdAt} edited={!!comment.editedAt} onMenu={menu} />
            <MentionText text={comment.text} mentions={comment.mentions} />
            {onReply && !nested && (
              <Button small kind="plain" title="Responder" icon="return-down-forward" onPress={() => onReply(comment)} style={local.reply} />
            )}
          </>
        )}
        {comment.replies.map((reply) => (
          <CommentItem key={reply.id} comment={reply} canModerate={canModerate} nested />
        ))}
        {hiddenReplies > 0 && threadHref && (
          <Button small kind="plain" title={`Ver ${plural(hiddenReplies, 'outra resposta', 'outras respostas')}`} onPress={threadHref} style={local.reply} />
        )}
      </View>
    </BlockedFold>
  );
}

export function PostItem({ post, canModerate, showParty, full }: {
  post: Post; canModerate?: boolean; showParty?: boolean; full?: boolean;
}) {
  const { me } = useSession();
  const overlay = useOverlay();
  const report = useReport();
  const remove = useAction(() => api.posts.remove(post.id), {
    invalidate: [['posts']], done: 'Post removido', onDone: () => full && goBack(),
  });
  const mine = me?.username === post.author.username;
  const menu = () => overlay.menu([
    ...(mine ? [{ title: 'Editar', icon: 'create-outline' as const, onPress: () => router.push(`/post/form?id=${post.id}`) }] : []),
    ...(mine || canModerate ? [{
      title: 'Remover', icon: 'trash-outline' as const, danger: true,
      onPress: async () => {
        const ok = await overlay.confirm({ title: 'Remover este post?', action: 'Remover', danger: true });
        if (ok !== null) remove.mutate();
      },
    }] : []),
    ...(!mine ? [report('POST', post.id)] : []),
  ]);
  return (
    <BlockedFold hidden={post.hiddenByBlock}>
      <Card>
        <AuthorLine author={post.author} date={post.createdAt} edited={!!post.editedAt} onMenu={menu} />
        <MentionText text={post.text} mentions={post.mentions} />
        {post.imageUrls.map((url) => (
          <Image key={url} source={reachableUrl(url)} style={local.image} contentFit="cover" accessibilityLabel="Foto do post" />
        ))}
        <View style={styles.wrap}>
          {!full && (
            <Chip icon="chatbubble-outline" title={plural(post.commentCount, 'comentário', 'comentários')} onPress={() => router.push(`/post/${post.id}`)} />
          )}
          {showParty && <Chip icon="ticket-outline" title={post.partyTitle} onPress={() => router.push(`/party/${post.partyId}`)} />}
        </View>
      </Card>
    </BlockedFold>
  );
}

export function RatingItem({ rating, canReply, showParty }: { rating: Rating; canReply?: boolean; showParty?: boolean }) {
  const t = useTheme();
  const { me } = useSession();
  const overlay = useOverlay();
  const report = useReport();
  const invalidate = [['ratings']];
  const reply = useAction((text: string) => api.parties.replyRating(rating.partyId, rating.id, text), { invalidate, done: 'Resposta publicada' });
  const removeReply = useAction(() => api.parties.removeReply(rating.partyId, rating.id), { invalidate, done: 'Resposta removida' });
  const mine = me?.username === rating.user.username;
  const answer = rating.organizerReply;

  const askReply = async () => {
    const text = await overlay.confirm({
      title: answer ? 'Editar resposta' : 'Responder avaliação', message: 'A resposta é pública.', action: 'Publicar',
      input: { label: 'Resposta', initial: answer?.text, max: 1000, required: true, multiline: true },
    });
    if (text) reply.mutate(text);
  };

  return (
    <BlockedFold hidden={rating.hiddenByBlock}>
      <Card>
        <AuthorLine
          author={rating.user} date={rating.createdAt} edited={false}
          onMenu={mine ? undefined : () => overlay.menu([report('RATING', rating.id)])}
        />
        <Stars value={rating.score} />
        {rating.text && <Txt>{rating.text}</Txt>}
        {answer && (
          <View style={[local.nested, { borderColor: t.brand, gap: 4 }]}>
            <Txt v="label">Resposta do organizador</Txt>
            {answer.outdated && <Txt v="small" color="warn">Resposta à versão anterior da avaliação</Txt>}
            <Txt>{answer.text}</Txt>
          </View>
        )}
        {canReply && (
          <View style={styles.wrap}>
            <Button small kind="secondary" title={answer ? 'Editar resposta' : 'Responder'} onPress={askReply} loading={reply.isPending} />
            {answer && <Button small kind="plain" title="Remover resposta" onPress={() => removeReply.mutate()} />}
          </View>
        )}
        {showParty && rating.partyTitle && (
          <View style={styles.wrap}>
            <Chip icon="ticket-outline" title={rating.partyTitle} onPress={() => router.push(`/party/${rating.partyId}`)} />
          </View>
        )}
      </Card>
    </BlockedFold>
  );
}

const local = StyleSheet.create({
  item: { padding: space.lg, borderRadius: radius.md },
  nested: { borderLeftWidth: 3, paddingLeft: space.md },
  reply: { alignSelf: 'flex-start', paddingHorizontal: 0 },
  image: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.sm },
});
