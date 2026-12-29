import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { api } from '@/api';
import type { Venue } from '@/api/types';

import { Field, Row, Txt } from './ui';

/** Busca entre os locais já cadastrados; quem segue o local é avisado da festa. */
export function VenuePicker({ onPick }: { onPick: (venue: Venue) => void }) {
  const [typed, setTyped] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setQ(typed.trim()), 350);
    return () => clearTimeout(timer);
  }, [typed]);
  const venues = useQuery({ queryKey: ['venues', q], queryFn: () => api.venues.search(q, '', { size: 5 }), enabled: q.length >= 2 });
  return (
    <View>
      <Field label="Buscar local cadastrado" value={typed} onChangeText={setTyped} autoCorrect={false} hint="Ou preencha os dados do local abaixo" />
      {q.length >= 2 && venues.data?.content.map((v) => <Row key={v.id} icon="business-outline" title={v.name} subtitle={v.city} onPress={() => onPick(v)} />)}
      {q.length >= 2 && venues.data?.content.length === 0 && <Txt v="small" color="muted">Nenhum local com esse nome.</Txt>}
    </View>
  );
}
