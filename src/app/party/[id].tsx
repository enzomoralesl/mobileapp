import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, ScrollView, Share, StyleSheet, useWindowDimensions, View } from 'react-native';

import { api, ApiError } from '@/api';
import type { AttendanceStatus, Comment, Party } from '@/api/types';
import { useSession } from '@/auth/session';
import { CommentComposer } from '@/components/composer';
import { CommentItem, PostItem, RatingItem, Stars } from '@/components/content';
import { useOverlay } from '@/components/overlay';
import { Cover, DateStamp, PartyCard, StatusTag } from '@/components/party-card';
import { PersonRow } from '@/components/people';
import { RatingForm } from '@/components/rating-form';
import { space } from '@/components/theme';
import { Button, Chip, Empty, ErrorView, Icon, IconButton, Loading, Notice, Screen, Segments, styles, Txt, type IconName } from '@/components/ui';
import { periodText } from '@/lib/dates';
import { useAction, usePages } from '@/lib/queries';
import { AGE_LABEL, plural, priceText } from '@/lib/text';

type Tab = 'comments' | 'posts' | 'ratings';

export default function PartyScreen() {
  const { id, tab: initialTab } = useLocalSearchParams<{ id: string; tab?: Tab }>();
  const party = useQuery({ queryKey: ['party', id], queryFn: () => api.parties.get(id) });
  if (party.isLoading) return <Loading />;
  if (!party.data) {
    const gone = party.error instanceof ApiError && (party.error.status === 410 || party.error.status === 404);
    return gone ? (
      <Screen><Empty icon="ticket-outline" title="Esta festa não está mais disponível" action={{ title: 'Ver outras festas', onPress: () => router.dismissTo('/') }} /></Screen>
    ) : (
      <Screen><ErrorView error={party.error} onRetry={party.refetch} /></Screen>
    );
  }
  return <PartyDetail key={id} party={party.data} initialTab={initialTab} refresh={party.refetch} refreshing={party.isRefetching} />;
}

function PartyDetail({ party, initialTab, refresh, refreshing }: { party: Party; initialTab?: Tab; refresh: () => void; refreshing: boolean }) {
  const { me, requireLogin } = useSession();
  const overlay = useOverlay();
  const { width } = useWindowDimensions();
  const [now] = useState(() => Date.now());
  // Na festa adiada a data original não diz mais nada: ela não terminou.
  const ended = party.status !== 'ADIADA' && new Date(party.endsAt).getTime() <= now;
  const draft = party.status === 'RASCUNHO';
  const removed = party.status === 'REMOVIDA';
  const interactive = !draft && !removed;
  const [tab, setTab] = useState<Tab>(initialTab ?? (ended ? 'ratings' : 'comments'));
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const canManage = party.viewer?.canEdit ?? false;
  const isMine = !!me && party.organizer?.username === me.username;
  const canClaim = party.origin === 'IMPORTADA' && !party.organizer && interactive && !!me && me.role !== 'USER' && !canManage;
  const claim = useAction((message: string) => api.parties.claim(party.id, message), { done: 'Pedido enviado. Avisamos quando for analisado.' });

  const share = () => Share.share({
    message: `${party.title}\n${periodText(party.startsAt, party.endsAt, party.timezone)}\n${party.venue.name}, ${party.venue.city}${party.ticketUrl ? `\n${party.ticketUrl}` : ''}`,
  }).catch(() => undefined);
  const askClaim = async () => {
    const message = await overlay.confirm({
      title: 'Esta festa é sua?', message: 'Conte como você pode provar que a organiza. Um administrador analisa o pedido.', action: 'Enviar pedido',
      input: { label: 'Mensagem', required: true, min: 20, max: 1000, multiline: true },
    });
    if (message) claim.mutate(message);
  };
  const menu = () => overlay.menu([
    { title: 'Compartilhar', icon: 'share-outline', onPress: share },
    ...(canClaim ? [{ title: 'Sou o organizador', icon: 'megaphone-outline' as const, onPress: askClaim }] : []),
    ...(interactive && !isMine ? [{
      title: 'Denunciar', icon: 'flag-outline' as const,
      onPress: () => requireLogin(() => router.push(`/report?type=PARTY&id=${party.id}`)),
    }] : []),
  ]);

  return (
    <>
      <Stack.Screen options={{ title: '', headerRight: () => <IconButton name="ellipsis-horizontal" label="Mais opções" onPress={menu} /> }} />
      <Screen
        padded={false} onRefresh={refresh} refreshing={refreshing}
        footer={interactive && tab === 'comments'
          ? <CommentComposer send={(text, parentId) => api.parties.comment(party.id, text, parentId)} replyTo={replyTo} onCancelReply={() => setReplyTo(null)} />
          : undefined}>
        {party.imageUrls.length > 1 ? (
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
            {party.imageUrls.map((url) => (
              <View key={url} style={{ width: Math.min(width, 640) }}><Cover id={party.id} title={party.title} url={url} height={250} /></View>
            ))}
          </ScrollView>
        ) : (
          <Cover id={party.id} title={party.title} url={party.imageUrls[0] ?? null} height={250} />
        )}

        <View style={local.block}>
          <View style={[styles.inline, { gap: space.lg, alignItems: 'flex-start' }]}>
            <DateStamp iso={party.startsAt} timeZone={party.timezone} large />
            <View style={[styles.flex, { gap: 4 }]}>
              <StatusTag status={party.status} />
              <Txt v="display" accessibilityRole="header" style={{ fontSize: 28, lineHeight: 37 }}>{party.title}</Txt>
            </View>
          </View>
          {party.statusReason && <Notice>{party.statusReason}</Notice>}
          {party.stale && <Notice>Data não confirmada: esta festa sumiu da agenda de onde foi importada. Confira no site oficial antes de ir.</Notice>}
          {canManage && <Button kind="secondary" icon="settings-outline" title="Gerir festa" onPress={() => router.push(`/party/manage?id=${party.id}`)} />}
          {interactive && <Actions party={party} ended={ended} />}
        </View>

        <View style={local.block}>
          <Fact icon="time-outline" text={periodText(party.startsAt, party.endsAt, party.timezone)} />
          <Fact
            icon="location-outline" text={party.venue.name} detail={[party.venue.address, party.venue.city].filter(Boolean).join(', ')}
            action={{ title: 'Como chegar', onPress: () => void openMaps(party) }}
          />
          <Fact icon="cash-outline" text={priceText(party)} action={party.ticketUrl ? { title: 'Ingressos', onPress: () => void Linking.openURL(party.ticketUrl!) } : undefined} />
          <Fact icon="id-card-outline" text={party.ageRating === 'LIVRE' ? 'Livre para todas as idades' : AGE_LABEL[party.ageRating]} />
          <View style={styles.wrap}>
            {party.genres.map((g) => <Chip key={g.slug} title={g.name} />)}
            {party.venue.id && <Chip icon="business-outline" title="Ver o local" onPress={() => router.push(`/venue/${party.venue.id}`)} />}
            {ended ? party.status !== 'CANCELADA' && interactive && (
              <Chip icon="people-outline" title="Quem foi" onPress={() => requireLogin(() => router.push(`/party/attendees?id=${party.id}&status=ATTENDED`))} />
            ) : party.stats.goingCount > 0 && (
              <Chip
                icon="people-outline" onPress={() => requireLogin(() => router.push(`/party/attendees?id=${party.id}`))}
                title={party.status === 'CANCELADA' ? plural(party.stats.goingCount, 'pessoa ia', 'pessoas iam') : plural(party.stats.goingCount, 'pessoa vai', 'pessoas vão')}
              />
            )}
          </View>
        </View>

        {party.lineup.length > 0 && (
          <View style={local.block}>
            <Txt v="heading">Line-up</Txt>
            <Txt v="title">{party.lineup.join(', ')}</Txt>
          </View>
        )}
        {party.description && (
          <View style={local.block}>
            <Txt v="heading">Sobre</Txt>
            <Txt selectable>{party.description}</Txt>
          </View>
        )}
        {party.organizer && (
          <View>
            <Txt v="heading" style={{ paddingHorizontal: space.lg }}>Quem organiza</Txt>
            <PersonRow user={party.organizer} />
          </View>
        )}
        {party.externalUrl && (
          <View style={local.block}>
            <Button small kind="plain" title={`Ver na ${party.provider === 'ticketmaster' ? 'Ticketmaster' : 'página original'}`} icon="open-outline" style={styles.start} onPress={() => void Linking.openURL(party.externalUrl!)} />
          </View>
        )}
        {party.seriesId && <Series party={party} />}

        {interactive && (
          <View style={{ marginTop: space.lg }}>
            <Segments value={tab} onChange={setTab} options={[
              { key: 'comments', label: 'Comentários' }, { key: 'posts', label: 'Posts' },
              { key: 'ratings', label: party.stats.ratingCount ? `Avaliações (${party.stats.ratingCount})` : 'Avaliações' },
            ]} />
            <View style={styles.padded}>
              {tab === 'comments' && <Comments party={party} canModerate={canManage} onReply={setReplyTo} />}
              {tab === 'posts' && <Posts party={party} canModerate={canManage} />}
              {tab === 'ratings' && <Ratings party={party} ended={ended} />}
            </View>
          </View>
        )}
      </Screen>
    </>
  );
}

function Actions({ party, ended }: { party: Party; ended: boolean }) {
  const { requireLogin } = useSession();
  const queryClient = useQueryClient();
  const key = ['party', party.id];
  const viewer = party.viewer;
  const update = (change: (p: Party) => Party) => {
    queryClient.setQueryData<Party>(key, (p) => p && change(p));
    // Ação retomada logo depois do login: a festa em cache ainda é a do visitante.
    if (!viewer) void queryClient.invalidateQueries({ queryKey: key });
  };
  const like = useAction((on: boolean) => api.parties.like(party.id, on), {
    onDone: (r) => update((p) => ({ ...p, stats: { ...p.stats, likeCount: r.likeCount }, viewer: p.viewer && { ...p.viewer, liked: r.liked } })),
  });
  const favorite = useAction((on: boolean) => api.parties.favorite(party.id, on), {
    invalidate: [['me-list', 'favorites']],
    onDone: (r) => update((p) => ({ ...p, stats: { ...p.stats, favoriteCount: r.favoriteCount }, viewer: p.viewer && { ...p.viewer, favorited: r.favorited } })),
  });
  const attend = useAction(
    (status: AttendanceStatus | null): Promise<unknown> => (status ? api.parties.attend(party.id, status) : api.parties.unattend(party.id)),
    { invalidate: [key, ['me-list', 'attendances'], ['people', 'attendees']] },
  );
  const attendance = viewer?.attendance ?? null;
  // Com login, a API diz o que dá para marcar agora (estado e prazos); para o visitante, vale o estado da festa.
  const canGo = viewer ? viewer.canMarkGoing : !ended && (party.status === 'PUBLICADA' || party.status === 'ADIADA');
  const canAttend = viewer ? viewer.canMarkAttended : ended && (party.status === 'PUBLICADA' || party.status === 'ENCERRADA');
  const target: AttendanceStatus = attendance === 'ATTENDED' || !canGo ? 'ATTENDED' : 'GOING';
  const active = attendance === target;
  const label = target === 'GOING' ? (active ? 'Você vai' : 'Vou') : active ? 'Você foi' : 'Fui';
  // "Vou" numa festa que já passou ou não vai mais acontecer: ainda dá para tirar da agenda.
  const leftover = attendance === 'GOING' && !canGo;
  // Um valor em andamento vale mais que o do cache: o toque responde na hora.
  const liked = like.isPending ? like.variables : !!viewer?.liked;
  const favorited = favorite.isPending ? favorite.variables : !!viewer?.favorited;

  return (
    <View style={{ gap: space.sm }}>
      <View style={styles.inline}>
        {(canGo || canAttend || active) && (
          <Button
            title={label} icon={active ? 'checkmark-circle' : 'hand-right-outline'} kind={active ? 'secondary' : 'primary'} loading={attend.isPending}
            style={styles.flex} onPress={() => requireLogin(() => attend.mutate(active ? null : target))}
          />
        )}
        <Button
          kind="secondary" icon={liked ? 'heart' : 'heart-outline'} title={liked ? 'Curtiu' : 'Curtir'}
          onPress={() => requireLogin(() => like.isPending || like.mutate(!liked))}
        />
        <IconButton
          name={favorited ? 'bookmark' : 'bookmark-outline'} label={favorited ? 'Tirar das favoritas' : 'Guardar nas favoritas'}
          onPress={() => requireLogin(() => favorite.isPending || favorite.mutate(!favorited))}
        />
      </View>
      {leftover && <Button small kind="plain" title={canAttend ? 'Não fui' : 'Tirar da minha agenda'} style={styles.start} loading={attend.isPending} onPress={() => attend.mutate(null)} />}
    </View>
  );
}

function Fact({ icon, text, detail, action }: { icon: IconName; text: string; detail?: string; action?: { title: string; onPress: () => void } }) {
  return (
    <View style={[styles.inline, { gap: space.md }]}>
      <Icon name={icon} color="muted" />
      <View style={styles.flex}>
        <Txt v="strong">{text}</Txt>
        {detail && <Txt v="small" color="muted">{detail}</Txt>}
      </View>
      {action && <Button small kind="secondary" title={action.title} onPress={action.onPress} />}
    </View>
  );
}

function Series({ party }: { party: Party }) {
  const series = useQuery({ queryKey: ['party', party.id, 'series'], queryFn: () => api.parties.series(party.id) });
  const others = series.data?.filter((p) => p.id !== party.id) ?? [];
  if (others.length === 0) return null;
  return (
    <View style={{ gap: space.md, paddingVertical: space.md }}>
      <Txt v="heading" style={{ paddingHorizontal: space.lg }}>Outras datas</Txt>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.md, paddingHorizontal: space.lg }}>
        {others.map((p) => <PartyCard key={p.id} party={p} wide />)}
      </ScrollView>
    </View>
  );
}

type Pages = { isLoading: boolean; isError: boolean; error: unknown; hasNextPage: boolean; isFetchingNextPage: boolean; fetchNextPage: () => unknown; refetch: () => unknown };

function PageState({ query, count, empty }: { query: Pages; count: number; empty: string }) {
  if (query.isError) return <ErrorView error={query.error} onRetry={() => void query.refetch()} />;
  if (query.isLoading) return <Loading />;
  if (count === 0) return <Txt color="muted">{empty}</Txt>;
  return query.hasNextPage ? <Button kind="secondary" title="Ver mais" loading={query.isFetchingNextPage} onPress={() => void query.fetchNextPage()} /> : null;
}

function Comments({ party, canModerate, onReply }: { party: Party; canModerate: boolean; onReply: (c: Comment) => void }) {
  const list = usePages(['comments', 'party', party.id], (p) => api.parties.comments(party.id, p));
  return (
    <>
      {list.items?.map((c) => (
        <CommentItem key={c.id} comment={c} canModerate={canModerate} onReply={onReply} threadHref={() => router.push(`/comment/${c.id}`)} />
      ))}
      <PageState query={list} count={list.items?.length ?? 0} empty="Ninguém comentou ainda. Puxe a conversa." />
    </>
  );
}

function Posts({ party, canModerate }: { party: Party; canModerate: boolean }) {
  const { requireLogin } = useSession();
  const list = usePages(['posts', 'party', party.id], (p) => api.parties.posts(party.id, p));
  return (
    <>
      {party.status !== 'CANCELADA' && (
        <Button kind="secondary" icon="camera-outline" title="Fazer um post" onPress={() => requireLogin(() => router.push(`/post/form?party=${party.id}`))} />
      )}
      {list.items?.map((p) => <PostItem key={p.id} post={p} canModerate={canModerate} />)}
      <PageState query={list} count={list.items?.length ?? 0} empty="Nenhum post sobre esta festa ainda." />
    </>
  );
}

function Ratings({ party, ended }: { party: Party; ended: boolean }) {
  const [sort, setSort] = useState<'createdAt' | 'score'>('createdAt');
  const list = usePages(['ratings', 'party', party.id, sort], (p) => api.parties.ratings(party.id, sort, p));
  const canReply = party.viewer?.canEdit ?? false;
  const viewer = party.viewer;
  const average = party.stats.ratingAverage;
  return (
    <>
      {average !== null && (
        <View style={styles.inline}>
          <Txt v="display">{average.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</Txt>
          <View><Stars value={Math.round(average)} /><Txt v="small" color="muted">{plural(party.stats.ratingCount, 'avaliação', 'avaliações')}</Txt></View>
        </View>
      )}
      {viewer?.canRate && (
        <RatingForm key={`${viewer.myRating}:${viewer.myRatingText}`} partyId={party.id} currentScore={viewer.myRating} currentText={viewer.myRatingText} />
      )}
      {party.stats.ratingCount > 1 && (
        <View style={styles.wrap}>
          <Chip title="Mais recentes" selected={sort === 'createdAt'} onPress={() => setSort('createdAt')} />
          <Chip title="Maiores notas" selected={sort === 'score'} onPress={() => setSort('score')} />
        </View>
      )}
      {list.items?.map((r) => <RatingItem key={r.id} rating={r} canReply={canReply} />)}
      <PageState query={list} count={list.items?.length ?? 0} empty={!ended ? 'As avaliações abrem quando a festa terminar.' : viewer?.canMarkAttended ? 'Ninguém avaliou ainda. Marque "Fui" para dar a sua nota.' : 'Ninguém avaliou ainda.'} />
    </>
  );
}

function openMaps({ venue }: Party) {
  const label = encodeURIComponent(venue.name);
  const point = `${venue.latitude},${venue.longitude}`;
  const web = `https://www.google.com/maps/search/?api=1&query=${point}`;
  const native = Platform.select({ ios: `maps://?q=${label}&ll=${point}`, android: `geo:${point}?q=${point}(${label})`, default: web });
  return Linking.openURL(native).catch(() => Linking.openURL(web));
}

const local = StyleSheet.create({ block: { padding: space.lg, gap: space.md } });
