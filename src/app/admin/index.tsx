import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { api } from '@/api';
import { reachableUrl } from '@/api/config';
import type { AdminUser, Report } from '@/api/types';
import { useSession } from '@/auth/session';
import { Stars } from '@/components/content';
import { PagedList } from '@/components/list';
import { useOverlay } from '@/components/overlay';
import { radius, space, useTheme } from '@/components/theme';
import { Button, Card, Field, IconButton, Segments, styles, Txt } from '@/components/ui';
import { agoText } from '@/lib/dates';
import { useAction, usePages } from '@/lib/queries';
import { plural, REASON_LABEL, ROLE_LABEL, TARGET_LABEL } from '@/lib/text';

type Tab = 'requests' | 'claims' | 'reports' | 'users';

export default function AdminScreen() {
  const t = useTheme();
  const [tab, setTab] = useState<Tab>('requests');
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Segments value={tab} onChange={setTab} options={[
        { key: 'requests', label: 'Pedidos' }, { key: 'claims', label: 'Festas' }, { key: 'reports', label: 'Denúncias' }, { key: 'users', label: 'Contas' },
      ]} />
      {tab === 'requests' && <OrganizerRequests />}
      {tab === 'claims' && <Claims />}
      {tab === 'reports' && <Reports />}
      {tab === 'users' && <Users />}
    </View>
  );
}

function Decision({ who, username, when, message, party, busy, onDecide }: {
  who: string; username: string; when: string; message: string; party?: { id: string; title: string }; busy: boolean;
  onDecide: (approve: boolean, note?: string) => void;
}) {
  const overlay = useOverlay();
  const ask = async (approve: boolean) => {
    const note = await overlay.confirm({
      title: approve ? `Aprovar o pedido de ${who}?` : `Recusar o pedido de ${who}?`, action: approve ? 'Aprovar' : 'Recusar', danger: !approve,
      input: { label: 'Observação para a pessoa (opcional)', max: 500 },
    });
    if (note !== null) onDecide(approve, note || undefined);
  };
  return (
    <Card>
      <Button small kind="plain" title={`${who} (@${username})`} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} onPress={() => router.push(`/user/${username}`)} />
      {party && <Button small kind="secondary" icon="ticket-outline" title={party.title} style={styles.start} onPress={() => router.push(`/party/${party.id}`)} />}
      <Txt>{message}</Txt>
      <Txt v="small" color="muted">Enviado: {agoText(when)}</Txt>
      <View style={styles.wrap}>
        <Button small title="Aprovar" disabled={busy} onPress={() => ask(true)} />
        <Button small kind="danger" title="Recusar" disabled={busy} onPress={() => ask(false)} />
      </View>
    </Card>
  );
}

function OrganizerRequests() {
  const list = usePages(['admin', 'requests'], (p) => api.admin.organizerRequests(p));
  const decide = useAction((d: { id: number; approve: boolean; note?: string }) => api.admin.decideOrganizer(d.id, d.approve, d.note), { invalidate: [['admin']], done: 'Decisão registrada' });
  return (
    <PagedList query={list} padded gap={space.md} empty={{ title: 'Nenhum pedido para ser organizador', icon: 'checkmark-done' }} render={(r) => (
      <Decision who={r.user.name} username={r.user.username} when={r.createdAt} message={r.message} busy={decide.isPending} onDecide={(approve, note) => decide.mutate({ id: r.id, approve, note })} />
    )} />
  );
}

function Claims() {
  const list = usePages(['admin', 'claims'], (p) => api.admin.claims(p));
  const decide = useAction((d: { id: number; approve: boolean; note?: string }) => api.admin.decideClaim(d.id, d.approve, d.note), { invalidate: [['admin']], done: 'Decisão registrada' });
  return (
    <PagedList query={list} padded gap={space.md} empty={{ title: 'Ninguém pediu uma festa importada', icon: 'checkmark-done' }} render={(c) => (
      <Decision who={c.claimant.name} username={c.claimant.username} when={c.createdAt} message={c.message} party={{ id: c.partyId, title: c.partyTitle }} busy={decide.isPending} onDecide={(approve, note) => decide.mutate({ id: c.id, approve, note })} />
    )} />
  );
}

function Reports() {
  const overlay = useOverlay();
  const list = usePages(['admin', 'reports'], (p) => api.admin.reports(p));
  const decide = useAction((d: { id: number; action: 'REMOVE_CONTENT' | 'DISMISS'; note?: string }) => api.admin.decideReport(d.id, d.action, d.note), {
    invalidate: [['admin'], ['parties'], ['party'], ['comments'], ['posts'], ['ratings']], done: 'Denúncia encerrada',
  });
  const ask = async (report: Report, action: 'REMOVE_CONTENT' | 'DISMISS') => {
    const remove = action === 'REMOVE_CONTENT';
    const note = await overlay.confirm({
      title: remove ? 'Remover o conteúdo denunciado?' : 'Descartar a denúncia?', danger: remove, action: remove ? 'Remover conteúdo' : 'Descartar',
      message: 'A decisão vale para todas as denúncias abertas deste conteúdo.', input: { label: 'Observação interna (opcional)', max: 500 },
    });
    if (note !== null) decide.mutate({ id: report.id, action, note: note || undefined });
  };
  // O que está oculto não abre na tela pública; o texto da própria denúncia basta para decidir.
  const open = (r: Report): Href | null => (!r.content?.visible ? null : {
    PARTY: `/party/${r.targetId}` as const, POST: `/post/${r.targetId}` as const, COMMENT: `/comment/${r.targetId}` as const,
    RATING: `/party/${r.content.partyId}?tab=ratings` as const,
  }[r.targetType]);
  return (
    <PagedList query={list} padded gap={space.md} empty={{ title: 'Nenhuma denúncia aberta', icon: 'checkmark-done' }} render={(r) => {
      const href = open(r);
      return (
        <Card>
          <Txt v="heading">{TARGET_LABEL[r.targetType]}: {REASON_LABEL[r.reason].toLowerCase()}</Txt>
          {r.content ? <Reported report={r} content={r.content} /> : <Txt v="small" color="muted">Este conteúdo não existe mais.</Txt>}
          {r.details && <Txt>Quem denunciou disse: {r.details}</Txt>}
          <Txt v="small" color="muted">
            {agoText(r.createdAt)}{r.reporter ? `, por @${r.reporter.username}` : ''}{(r.openReportsForTarget ?? 0) > 1 ? `, ${plural(r.openReportsForTarget!, 'denúncia aberta', 'denúncias abertas')}` : ''}
          </Txt>
          <View style={styles.wrap}>
            {href && <Button small kind="secondary" title="Ver no app" onPress={() => router.push(href)} />}
            <Button small kind="danger" title="Remover conteúdo" disabled={decide.isPending} onPress={() => ask(r, 'REMOVE_CONTENT')} />
            <Button small kind="secondary" title="Descartar" disabled={decide.isPending} onPress={() => ask(r, 'DISMISS')} />
          </View>
        </Card>
      );
    }} />
  );
}

function Reported({ report, content }: { report: Report; content: NonNullable<Report['content']> }) {
  const t = useTheme();
  const isParty = report.targetType === 'PARTY';
  return (
    <View style={{ borderLeftWidth: 3, borderColor: t.line, paddingLeft: space.md, gap: space.xs }}>
      {!content.visible && <Txt v="label" color="warn">{isParty ? 'Fora do ar' : 'Oculto até a decisão'}</Txt>}
      <Txt v="small" color="muted">{content.author ? `@${content.author.username}` : 'Sem organizador'}{isParty ? '' : `, em ${content.partyTitle}`}</Txt>
      {content.score !== null && <Stars value={content.score} />}
      {content.text && <Txt selectable>{content.text}</Txt>}
      {content.imageUrls.length > 0 && (
        <View style={styles.wrap}>
          {content.imageUrls.map((url) => <Image key={url} source={reachableUrl(url)} style={{ width: 96, height: 96, borderRadius: radius.sm }} contentFit="cover" accessibilityLabel="Imagem denunciada" />)}
        </View>
      )}
    </View>
  );
}

function Users() {
  const overlay = useOverlay();
  const { me } = useSession();
  const [q, setQ] = useState('');
  const [submitted, setSubmitted] = useState('');
  const list = usePages(['admin', 'users', submitted], (p) => api.admin.users(submitted, p));
  const setEnabled = useAction((u: AdminUser) => api.admin.setEnabled(u.internalId, !u.enabled), { invalidate: [['admin', 'users']], done: 'Conta atualizada' });
  const setRole = useAction((d: { user: AdminUser; role: AdminUser['role'] }) => api.admin.setRole(d.user.internalId, d.role), { invalidate: [['admin', 'users']], done: 'Papel alterado' });
  const ban = async (u: AdminUser) => {
    const ok = await overlay.confirm(u.enabled ? {
      title: `Banir @${u.username}?`, message: 'O conteúdo some para os outros e as festas futuras ficam suspensas. Dá para reverter.', action: 'Banir', danger: true,
    } : { title: `Reativar @${u.username}?`, message: 'O conteúdo volta a aparecer e as festas suspensas são retomadas.', action: 'Reativar' });
    if (ok !== null) setEnabled.mutate(u);
  };
  const role = async (user: AdminUser, next: AdminUser['role']) => {
    const ok = await overlay.confirm({ title: `Mudar @${user.username} para ${ROLE_LABEL[next].toLowerCase()}?`, message: 'A pessoa precisa entrar de novo.', action: 'Mudar papel' });
    if (ok !== null) setRole.mutate({ user, role: next });
  };
  const menu = (u: AdminUser) => overlay.menu([
    ...(['USER', 'ORGANIZER', 'ADMIN'] as const).filter((r) => r !== u.role).map((r) => ({
      title: `Mudar para ${ROLE_LABEL[r].toLowerCase()}`, icon: 'swap-horizontal' as const, onPress: () => role(u, r),
    })),
    { title: u.enabled ? 'Banir' : 'Reativar', icon: u.enabled ? 'ban-outline' : 'refresh', danger: u.enabled, onPress: () => ban(u) },
  ]);
  return (
    <PagedList
      query={list} padded gap={space.md} empty={{ title: 'Nenhuma conta encontrada', icon: 'search' }}
      header={<Field label="Nome, usuário ou e-mail" value={q} onChangeText={setQ} onSubmitEditing={() => setSubmitted(q.trim())} returnKeyType="search" autoCapitalize="none" autoCorrect={false} />}
      render={(u) => (
        <Card>
          <View style={styles.inline}>
            <View style={styles.flex}>
              <Txt v="strong">{u.name} (@{u.username})</Txt>
              <Txt v="small" color="muted">{u.email}</Txt>
              <Txt v="small" color={u.enabled ? 'muted' : 'bad'}>{ROLE_LABEL[u.role]}{u.enabled ? '' : ', banida'}</Txt>
            </View>
            {u.username !== me?.username && <IconButton name="ellipsis-horizontal" label={`Opções de ${u.username}`} onPress={() => menu(u)} />}
          </View>
        </Card>
      )}
    />
  );
}
