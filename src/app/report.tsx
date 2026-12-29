import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { api } from '@/api';
import type { ReportReason, ReportTargetType } from '@/api/types';
import { useOverlay } from '@/components/overlay';
import { Button, Choice, Field, Screen, Txt } from '@/components/ui';
import { useSubmit } from '@/lib/form';
import { REASON_LABEL } from '@/lib/text';
import { goBack } from '@/lib/links';

export default function ReportScreen() {
  const { type, id } = useLocalSearchParams<{ type: ReportTargetType; id: string }>();
  const overlay = useOverlay();
  const { busy, submit } = useSubmit();
  const [reason, setReason] = useState<ReportReason>();
  const [details, setDetails] = useState('');
  return (
    <Screen footer={<Button title="Enviar denúncia" disabled={!reason} loading={busy} onPress={() => submit(async () => {
      await api.report(type, id, reason!, details.trim() || undefined);
      overlay.toast('Denúncia enviada. A moderação vai analisar.');
      goBack();
    })} />}>
      <Txt color="muted">A pessoa denunciada não fica sabendo quem denunciou.</Txt>
      <Choice label="Qual é o problema?" value={reason} onChange={setReason} options={(Object.keys(REASON_LABEL) as ReportReason[]).map((key) => ({ key, label: REASON_LABEL[key] }))} />
      <Field label="Detalhes (opcional)" value={details} onChangeText={setDetails} multiline maxLength={1000} />
    </Screen>
  );
}
