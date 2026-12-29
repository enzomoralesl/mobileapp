import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import type { Comment } from '@/api/types';
import { useSession } from '@/auth/session';
import { useAction } from '@/lib/queries';

import { radius, space, useTheme } from './theme';
import { Button, IconButton, styles, Txt } from './ui';

/** Caixa de comentário fixa no rodapé, usada na festa, no post e na conversa. */
export function CommentComposer({ send, replyTo, onCancelReply }: {
  send: (text: string, parentId?: string) => Promise<unknown>; replyTo?: Comment | null; onCancelReply?: () => void;
}) {
  const t = useTheme();
  const { signedIn, requireLogin } = useSession();
  const queryClient = useQueryClient();
  const [text, setText] = useState('');
  const submit = useAction(() => send(text.trim(), replyTo?.id), {
    onDone: () => {
      setText('');
      onCancelReply?.();
      void queryClient.invalidateQueries({ queryKey: ['comments'] });
      void queryClient.invalidateQueries({ queryKey: ['post'] });
    },
  });
  if (!signedIn) return <Button title="Entre para comentar" kind="secondary" onPress={() => requireLogin(() => {})} />;
  return (
    <View style={{ gap: 4 }}>
      {replyTo && (
        <View style={styles.between}>
          <Txt v="small" color="muted">Respondendo a {replyTo.author?.name}</Txt>
          <IconButton name="close" label="Cancelar resposta" size={18} onPress={() => onCancelReply?.()} />
        </View>
      )}
      <View style={styles.inline}>
        <TextInput
          accessibilityLabel="Comentário" placeholder="Escreva um comentário" placeholderTextColor={t.muted}
          value={text} onChangeText={setText} maxLength={1000} multiline
          style={[local.input, { color: t.ink, backgroundColor: t.sunken }]}
        />
        <Button small title="Enviar" disabled={!text.trim()} loading={submit.isPending} onPress={() => submit.mutate()} />
      </View>
    </View>
  );
}

const local = StyleSheet.create({
  input: { flex: 1, minHeight: 44, maxHeight: 120, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: 11, fontSize: 16 },
});
