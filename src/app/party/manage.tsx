import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { api } from '@/api';
import type { Party, RepeatFrequency } from '@/api/types';
import { useSession } from '@/auth/session';
import { DateField } from '@/components/date-field';
import { useOverlay } from '@/components/overlay';
import { StatusTag } from '@/components/party-card';
import { Button, Card, Choice, ErrorView, IconButton, Loading, Notice, Screen, styles, Toggle, Txt } from '@/components/ui';
import { deviceTimeZone, fromWallClock, periodText, toWallClock } from '@/lib/dates';
import { useSubmit } from '@/lib/form';
import { useAction } from '@/lib/queries';
import { plural } from '@/lib/text';

export default function ManagePartyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const party = useQuery({ queryKey: ['party', id], queryFn: () => api.parties.get(id) });
  if (party.isLoading) return <Loading />;
  if (!party.data) return <Screen><ErrorView error={party.error} onRetry={party.refetch} /></Screen>;
  return <Manage party={party.data} />;
}

function Manage({ party }: { party: Party }) {
  const { me } = useSession();
  const overlay = useOverlay();
  const queryClient = useQueryClient();
  const [now] = useState(() => Date.now());
  const refresh = [['parties'], ['party', party.id], ['me-list']];
  const saved = (p: Party) => queryClient.setQueryData(['party', party.id], p);
  const publish = useAction(() => api.parties.publish(party.id), { invalidate: refresh, done: 'Festa publicada', onDone: saved });
  const postpone = useAction((reason: string) => api.parties.postpone(party.id, reason || undefined), { invalidate: refresh, done: 'Festa adiada', onDone: saved });
  const cancel = useAction((reason: string) => api.parties.cancel(party.id, reason || undefined), { invalidate: refresh, done: 'Festa cancelada', onDone: saved });
  const removeDraft = useAction(() => api.parties.removeDraft(party.id), {
    invalidate: [['parties']], done: 'Rascunho excluído',
    onDone: () => {
      queryClient.removeQueries({ queryKey: ['party', party.id] });
      router.dismissTo('/profile');
    },
  });

  const { status } = party;
  const draft = status === 'RASCUNHO';
  const upcoming = new Date(party.endsAt).getTime() > now;
  // As mesmas transições do backend; o que não vale para o estado atual nem aparece.
  const canEdit = me?.role === 'ADMIN' || draft || status === 'PUBLICADA' || status === 'ADIADA';
  const canCancel = status === 'PUBLICADA' || status === 'ADIADA' || status === 'SUSPENSA';
  const canRepeat = (draft || status === 'PUBLICADA') && party.organizer !== null;

  const askPostpone = async () => {
    const reason = await overlay.confirm({
      title: 'Adiar a festa?', message: 'Ela sai das buscas até você escolher uma nova data. Quem ia ou favoritou recebe um aviso.', action: 'Adiar festa',
      input: { label: 'Motivo (opcional, fica público)', max: 300 },
    });
    if (reason !== null) postpone.mutate(reason);
  };
  const askCancel = async () => {
    const reason = await overlay.confirm({
      title: 'Cancelar a festa?', message: 'Não dá para desfazer. Quem ia ou favoritou recebe um aviso.', action: 'Cancelar festa', danger: true,
      input: { label: 'Motivo (opcional, fica público)', max: 300 },
    });
    if (reason !== null) cancel.mutate(reason);
  };
  const askRemove = async () => {
    const ok = await overlay.confirm({ title: 'Excluir este rascunho?', action: 'Excluir rascunho', danger: true });
    if (ok !== null) removeDraft.mutate();
  };

  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <StatusTag status={status} />
        <Txt v="title">{party.title}</Txt>
        <Txt color="muted">{periodText(party.startsAt, party.endsAt, party.timezone)}</Txt>
      </View>
      {status === 'SUSPENSA' && <Notice kind="bad">A festa está suspensa. Você ainda pode cancelá-la.</Notice>}
      {draft && <Button icon="megaphone-outline" title="Publicar" disabled={!upcoming} loading={publish.isPending} onPress={() => publish.mutate()} />}
      {draft && !upcoming && <Notice>A data já passou. Edite a festa para poder publicar.</Notice>}
      {canEdit && <Button kind="secondary" icon="create-outline" title="Editar" onPress={() => router.push(`/party/form?id=${party.id}`)} />}
      {status === 'ADIADA' && <Reschedule party={party} />}
      {status === 'PUBLICADA' && upcoming && <Button kind="secondary" icon="time-outline" title="Adiar" loading={postpone.isPending} onPress={askPostpone} />}
      {canRepeat && <Repeat party={party} />}
      {canCancel && <Button kind="danger" icon="close-circle-outline" title="Cancelar festa" loading={cancel.isPending} onPress={askCancel} />}
      {draft && <Button kind="danger" icon="trash-outline" title="Excluir rascunho" loading={removeDraft.isPending} onPress={askRemove} />}
      {(status === 'ENCERRADA' || status === 'CANCELADA') && me?.role !== 'ADMIN' && <Txt color="muted">Esta festa não pode mais ser alterada. Você ainda pode responder às avaliações na página dela.</Txt>}
    </Screen>
  );
}

function Reschedule({ party }: { party: Party }) {
  const overlay = useOverlay();
  const queryClient = useQueryClient();
  const { busy, errors, submit } = useSubmit();
  // No relógio do lugar da festa, como no formulário.
  const [startsWall, setStartsWall] = useState(() => toWallClock(new Date(party.startsAt), party.timezone));
  const [endsWall, setEndsWall] = useState(() => toWallClock(new Date(party.endsAt), party.timezone));
  const startsAt = fromWallClock(startsWall, party.timezone);
  const endsAt = fromWallClock(endsWall, party.timezone);
  return (
    <Card>
      <Txt v="heading">Remarcar</Txt>
      <DateField label="Começa" value={startsWall} error={errors.startsAt} onChange={(d) => {
        setEndsWall(new Date(d.getTime() + endsWall.getTime() - startsWall.getTime()));
        setStartsWall(d);
      }} />
      <DateField label="Termina" value={endsWall} error={errors.endsAt} onChange={setEndsWall} />
      {party.timezone !== deviceTimeZone() && <Txt v="small" color="muted">No horário do lugar da festa ({party.timezone.split('/').pop()!.replace(/_/g, ' ')}).</Txt>}
      <Button title="Confirmar nova data" loading={busy} onPress={() => submit(async () => {
        queryClient.setQueryData(['party', party.id], await api.parties.reschedule(party.id, startsAt.toISOString(), endsAt.toISOString()));
        void queryClient.invalidateQueries({ queryKey: ['parties'] });
        overlay.toast('Festa remarcada. Quem ia já foi avisado.');
      }, {
        startsAt: startsAt.getTime() <= Date.now() && 'Escolha uma data no futuro',
        endsAt: endsAt <= startsAt && 'O fim precisa ser depois do começo',
      })} />
    </Card>
  );
}

function Repeat({ party }: { party: Party }) {
  const [frequency, setFrequency] = useState<RepeatFrequency>('WEEKLY');
  const [times, setTimes] = useState(4);
  const [publish, setPublish] = useState(false);
  const canPublish = party.status === 'PUBLICADA';
  const repeat = useAction(() => api.parties.repeat(party.id, { frequency, occurrences: times, publish: canPublish && publish }), {
    invalidate: [['parties'], ['party', party.id]], done: canPublish && publish ? 'Novas datas publicadas' : 'Novas datas salvas como rascunho', onDone: () => router.push('/me/parties'),
  });
  return (
    <Card>
      <Txt v="heading">Repetir em outras datas</Txt>
      <Choice label="Frequência" value={frequency} onChange={setFrequency} options={[{ key: 'WEEKLY', label: 'Toda semana' }, { key: 'BIWEEKLY', label: 'A cada 2 semanas' }, { key: 'MONTHLY', label: 'Todo mês' }]} />
      <View style={styles.between}>
        <Txt v="strong">{plural(times, 'nova data', 'novas datas')}</Txt>
        <View style={{ flexDirection: 'row' }}>
          <IconButton name="remove-circle-outline" label="Menos datas" size={28} onPress={() => setTimes(Math.max(1, times - 1))} />
          <IconButton name="add-circle-outline" label="Mais datas" size={28} onPress={() => setTimes(Math.min(12, times + 1))} />
        </View>
      </View>
      {canPublish && <Toggle label="Já publicar" hint="Se não, elas ficam como rascunho" value={publish} onChange={setPublish} />}
      <Button kind="secondary" title="Criar datas" loading={repeat.isPending} onPress={() => repeat.mutate()} />
    </Card>
  );
}
