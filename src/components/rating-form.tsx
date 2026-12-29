import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { api } from '@/api';
import type { Rating } from '@/api/types';
import { useAction } from '@/lib/queries';

import { Button, Card, Field, Icon, styles, Txt } from './ui';

export function RatingForm({ partyId, current, currentScore }: { partyId: string; current?: Rating; currentScore: number | null }) {
  const [score, setScore] = useState(current?.score ?? currentScore ?? 0);
  const [text, setText] = useState(current?.text ?? '');
  const invalidate = [['ratings'], ['party', partyId]];
  const save = useAction(() => api.parties.rate(partyId, score, text.trim() || undefined), { invalidate, done: 'Avaliação publicada' });
  const remove = useAction(() => api.parties.removeRating(partyId), { invalidate, done: 'Avaliação removida' });
  return (
    <Card>
      <Txt v="heading">{currentScore ? 'Sua avaliação' : 'Como foi?'}</Txt>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row' }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n} accessibilityRole="radio" accessibilityState={{ checked: n === score }} accessibilityLabel={`Nota ${n}`}
            onPress={() => setScore(n)} style={{ width: 46, height: 46, justifyContent: 'center' }}>
            <Icon name={n <= score ? 'star' : 'star-outline'} size={32} />
          </Pressable>
        ))}
      </View>
      <Field label="Comentário (opcional)" value={text} onChangeText={setText} multiline maxLength={2000} />
      <View style={styles.wrap}>
        <Button small title={currentScore ? 'Salvar' : 'Avaliar'} disabled={score === 0} loading={save.isPending} onPress={() => save.mutate()} />
        {currentScore !== null && <Button small kind="danger" title="Remover" loading={remove.isPending} onPress={() => remove.mutate()} />}
      </View>
    </Card>
  );
}
