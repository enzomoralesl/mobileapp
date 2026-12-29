import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { api, ApiError } from '@/api';
import { Button, ErrorView, Field, Loading, Notice, Screen, Txt } from '@/components/ui';
import { useSubmit } from '@/lib/form';
import { DECISION_LABEL } from '@/lib/text';

export default function OrganizerRequestScreen() {
  const queryClient = useQueryClient();
  const { busy, errors, submit } = useSubmit();
  const [message, setMessage] = useState('');
  const last = useQuery({
    queryKey: ['organizer-request'],
    queryFn: () => api.me.organizerRequest().catch((e) => {
      if (e instanceof ApiError && e.status === 404) return null; // nunca pediu
      throw e;
    }),
  });
  if (last.isLoading) return <Loading />;
  if (last.isError) return <Screen><ErrorView error={last.error} onRetry={last.refetch} /></Screen>;
  const request = last.data;
  const pending = request?.status === 'PENDING';
  return (
    <Screen onRefresh={() => {
      void last.refetch();
      void queryClient.invalidateQueries({ queryKey: ['me'] });
    }} refreshing={last.isRefetching}>
      <Txt v="display">PUBLIQUE SUAS FESTAS</Txt>
      <Txt>Organizadores cadastram festas e locais, avisam quem vai quando algo muda e respondem às avaliações. Um administrador analisa cada pedido.</Txt>
      <Txt v="small" color="muted">Quem organiza festas não bloqueia nem pode ser bloqueado. Se o pedido for aprovado, seus bloqueios são desfeitos.</Txt>
      {request && (
        <Notice kind={request.status === 'REJECTED' ? 'bad' : request.status === 'APPROVED' ? 'good' : 'warn'}>
          Seu último pedido: {DECISION_LABEL[request.status].toLowerCase()}.{request.decisionNote ? ` ${request.decisionNote}` : ''}
          {request.status === 'REJECTED' ? ' Você pode pedir de novo 7 dias depois da resposta.' : ''}
        </Notice>
      )}
      {!pending && request?.status !== 'APPROVED' && (
        <>
          <Field label="Conte o que você organiza" value={message} onChangeText={setMessage} multiline maxLength={1000} error={errors.message} hint="De 20 a 1000 caracteres. Links e redes sociais ajudam." />
          <Button title="Enviar pedido" loading={busy} disabled={message.trim().length < 20} onPress={() => submit(async () => {
            queryClient.setQueryData(['organizer-request'], await api.me.requestOrganizer(message.trim()));
          })} />
        </>
      )}
    </Screen>
  );
}
