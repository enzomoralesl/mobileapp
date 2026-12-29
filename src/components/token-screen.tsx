import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useSubmit } from '@/lib/form';

import { useOverlay } from './overlay';
import { Button, Field, Screen, Txt } from './ui';

/** Aceita o código solto ou o link inteiro do e-mail colado no campo. */
export function extractToken(text: string): string {
  const match = /[?&]token=([^&\s]+)/.exec(text);
  return match ? decodeURIComponent(match[1]) : text.trim();
}

/**
 * Telas abertas pelos links dos e-mails (`?token=`). Quem abriu o link em outro lugar pode colar o link ou o código.
 */
export function TokenScreen({ text, action, done, newPassword, run }: {
  text: string; action: string; done: string; newPassword?: boolean; run: (token: string, password: string) => Promise<unknown>;
}) {
  const params = useLocalSearchParams<{ token?: string }>();
  const overlay = useOverlay();
  const queryClient = useQueryClient();
  const { busy, errors, submit } = useSubmit();
  const [token, setToken] = useState(params.token ?? '');
  const [password, setPassword] = useState('');
  return (
    <Screen>
      <Txt>{text}</Txt>
      {!params.token && <Field label="Link ou código do e-mail" value={token} onChangeText={setToken} autoCapitalize="none" autoCorrect={false} error={errors.token} />}
      {newPassword && <Field label="Nova senha" value={password} onChangeText={setPassword} secureTextEntry maxLength={72} autoComplete="new-password" hint="Pelo menos 8 caracteres" error={errors.newPassword} />}
      <Button title={action} loading={busy} disabled={!token.trim() || (newPassword && password.length < 8)} onPress={() => submit(async () => {
        await run(extractToken(token), password);
        overlay.toast(done);
        void queryClient.invalidateQueries({ queryKey: ['me'] });
        router.replace(newPassword ? '/login' : '/profile');
      })} />
    </Screen>
  );
}
